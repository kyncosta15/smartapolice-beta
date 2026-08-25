import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Não autorizado" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // Validate user
    const userClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } }
    );
    const { data: { user }, error: userError } = await userClient.auth.getUser();
    if (userError || !user) {
      return new Response(JSON.stringify({ error: "Usuário não autenticado" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = await req.json();
    const { config_id, sheet_url, empresa_id } = body;

    if (!sheet_url || !empresa_id) {
      return new Response(JSON.stringify({ error: "sheet_url e empresa_id são obrigatórios" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Extract Google Sheets ID from URL
    const sheetIdMatch = sheet_url.match(/\/spreadsheets\/d\/([a-zA-Z0-9_-]+)/);
    if (!sheetIdMatch) {
      return new Response(JSON.stringify({ error: "URL do Google Sheets inválida" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const sheetId = sheetIdMatch[1];

    // Fetch CSV from Google Sheets
    const csvUrl = `https://docs.google.com/spreadsheets/d/${sheetId}/gviz/tq?tqx=out:csv`;
    const csvResponse = await fetch(csvUrl);
    if (!csvResponse.ok) {
      return new Response(JSON.stringify({ error: "Erro ao acessar a planilha. Verifique se ela está pública." }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const csvText = await csvResponse.text();
    const rows = parseCSV(csvText);

    if (rows.length < 2) {
      return new Response(JSON.stringify({ error: "Planilha vazia ou sem dados" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Parse header row (first row)
    const headers = rows[0].map((h: string) => h.toLowerCase().trim());
    const dataRows = rows.slice(1).filter((row: string[]) => row.some((cell: string) => cell.trim()));

    // Map columns
    const colMap = {
      nome: findCol(headers, ["controle de sinistros", "nome", "beneficiario", "beneficiário", "segurado"]),
      numero_sinistro: findCol(headers, ["num_sinistro", "nª do sinistro", "n do sinistro", "numero sinistro", "nº sinistro", "numero_sinistro"]),
      subsidiaria: findCol(headers, ["sub", "subsidiaria", "subsidiária", "filial"]),
      data_abertura: findCol(headers, ["data_ocorrencia", "data ocorrencia", "data de abertura", "data abertura", "data_abertura", "abertura"]),
      data_aviso: findCol(headers, ["data_aviso", "data aviso"]),
      tipo: findCol(headers, ["cobertura", "tipo"]),
      cid: findCol(headers, ["cid"]),
      status: findCol(headers, ["staus", "status"]),
      prazo: findCol(headers, ["prazo"]),
      valor_avisado: findCol(headers, ["valor_avisado", "valor avisado", "v. avisado"]),
      valor_pago: findCol(headers, ["valor_pago", "v. pago", "valor pago", "v.pago"]),
    };

    // Get existing sinistros for this empresa to match & update
    const { data: existingTickets } = await supabase
      .from("tickets")
      .select("id, numero_sinistro, beneficiario_nome, payload")
      .eq("empresa_id", empresa_id)
      .eq("tipo", "sinistro");

    const byNum = new Map<string, any>();
    const byName = new Map<string, any>();
    for (const t of existingTickets || []) {
      if (t.numero_sinistro) byNum.set(normalizeNumSinistro(t.numero_sinistro), t);
      if (t.beneficiario_nome) {
        const key = normalizeName(t.beneficiario_nome);
        if (!byName.has(key)) byName.set(key, t);
      }
    }

    let registros_novos = 0;
    let registros_atualizados = 0;
    let registros_existentes = 0;
    let erros = 0;
    const detalhes: any[] = [];

    for (const row of dataRows) {
      try {
        const nome = getCell(row, colMap.nome);
        const numSinistro = getCell(row, colMap.numero_sinistro);
        const subsidiaria = getCell(row, colMap.subsidiaria);
        const dataAbertura = getCell(row, colMap.data_abertura);
        const dataAviso = getCell(row, colMap.data_aviso);
        const tipo = getCell(row, colMap.tipo);
        const cid = getCell(row, colMap.cid);
        const statusText = getCell(row, colMap.status);
        const prazo = getCell(row, colMap.prazo);
        const valorAvisadoText = getCell(row, colMap.valor_avisado);
        const valorPagoText = getCell(row, colMap.valor_pago);

        if (!nome) continue;

        const normalizedNum = numSinistro ? normalizeNumSinistro(numSinistro) : null;
        const existing =
          (normalizedNum && byNum.get(normalizedNum)) || byName.get(normalizeName(nome)) || null;

        const parsedDate = parseDate(dataAbertura);
        const valorPago = parseValor(valorPagoText);
        const valorAvisado = parseValor(valorAvisadoText);
        const { ticketStatus, statusIndenizacao } = mapStatus(statusText, valorPagoText);

        const record: Record<string, any> = {
          tipo: "sinistro",
          status: ticketStatus,
          empresa_id: empresa_id,
          origem: "importacao",
          beneficiario_nome: nome,
          numero_sinistro: numSinistro || null,
          subsidiaria: subsidiaria || null,
          data_evento: parsedDate,
          prazo: prazo ? parseDate(prazo) : null,
          valor_pago: valorPago,
          valor_estimado: valorAvisado,
          status_indenizacao: statusIndenizacao,
        };

        const payload = {
          ...(existing?.payload && typeof existing.payload === "object" ? existing.payload : {}),
          tipo_evento: tipo || null,
          cid: cid || null,
          data_aviso: dataAviso ? parseDate(dataAviso) : null,
          status_original: statusText || null,
          importado_de: "google_sheets",
          sheet_url: sheet_url,
        };

        if (existing) {
          // Atualiza somente o que mudou / veio preenchido
          const updates: Record<string, any> = { payload };
          for (const [k, v] of Object.entries(record)) {
            if (v === null || v === undefined || v === "") continue;
            updates[k] = v;
          }

          const { error: updateError } = await supabase
            .from("tickets")
            .update(updates)
            .eq("id", existing.id);

          if (updateError) {
            erros++;
            detalhes.push({ nome, error: updateError.message });
          } else {
            registros_atualizados++;
            registros_existentes++;
            detalhes.push({ nome, numero_sinistro: numSinistro, status: "atualizado" });
          }
          continue;
        }

        const { data: inserted, error: insertError } = await supabase
          .from("tickets")
          .insert({ ...record, payload })
          .select("id, numero_sinistro, beneficiario_nome, payload")
          .single();

        if (insertError) {
          erros++;
          detalhes.push({ nome, error: insertError.message });
        } else {
          registros_novos++;
          if (normalizedNum) byNum.set(normalizedNum, inserted);
          byName.set(normalizeName(nome), inserted);
          detalhes.push({ nome, numero_sinistro: numSinistro, status: "importado" });
        }
      } catch (rowError) {
        erros++;
        detalhes.push({ error: String(rowError) });
      }
    }


    // Log sync
    if (config_id) {
      await supabase.from("sinistro_sheet_sync_logs").insert({
        config_id,
        registros_encontrados: dataRows.length,
        registros_novos,
        registros_existentes,
        erros,
        detalhes,
        status: erros > 0 ? "parcial" : "sucesso",
      });

      // Update config
      await supabase
        .from("sinistro_sheet_configs")
        .update({
          last_synced_at: new Date().toISOString(),
          sync_count: registros_novos,
        })
        .eq("id", config_id);
    }

    return new Response(
      JSON.stringify({
        success: true,
        registros_encontrados: dataRows.length,
        registros_novos,
        registros_atualizados,
        registros_existentes,

        erros,
        detalhes,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Erro na sincronização:", error);
    return new Response(
      JSON.stringify({ error: String(error) }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

// --- Utilities ---

function parseCSV(text: string): string[][] {
  const rows: string[][] = [];
  let current = "";
  let inQuotes = false;
  let row: string[] = [];

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"' && text[i + 1] === '"') {
        current += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        current += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ",") {
        row.push(current);
        current = "";
      } else if (ch === "\n" || (ch === "\r" && text[i + 1] === "\n")) {
        row.push(current);
        current = "";
        rows.push(row);
        row = [];
        if (ch === "\r") i++;
      } else {
        current += ch;
      }
    }
  }
  if (current || row.length > 0) {
    row.push(current);
    rows.push(row);
  }
  return rows;
}

function findCol(headers: string[], candidates: string[]): number {
  for (const c of candidates) {
    const idx = headers.findIndex((h) => h.includes(c));
    if (idx >= 0) return idx;
  }
  return -1;
}

function getCell(row: string[], idx: number): string {
  if (idx < 0 || idx >= row.length) return "";
  return (row[idx] || "").trim();
}

function normalizeNumSinistro(num: string): string {
  return num.replace(/[\s.]/g, "").toUpperCase();
}

function normalizeName(name: string): string {
  return (name || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toUpperCase();
}

function parseDate(dateStr: string): string | null {
  if (!dateStr) return null;
  // DD/MM/YYYY
  const match = dateStr.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (match) {
    return `${match[3]}-${match[2].padStart(2, "0")}-${match[1].padStart(2, "0")}`;
  }
  return null;
}

function parseValor(text: string): number | null {
  if (!text) return null;
  const upper = text.toUpperCase();
  if (upper === "NEGADO" || upper.includes("R$ -") || upper.trim() === "-") return null;
  const cleaned = text.replace(/[R$\s]/g, "").replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", ".");
  const num = parseFloat(cleaned);
  return isNaN(num) ? null : num;
}

function mapStatus(
  statusText: string,
  valorPagoText: string
): { ticketStatus: string; statusIndenizacao: string | null } {
  const upper = (statusText || "").toUpperCase();
  const valorUpper = (valorPagoText || "").toUpperCase();

  if (upper.includes("INDENIZADO") || upper.includes("QUITADO") || upper.includes("PAGO")) {
    return { ticketStatus: "finalizado", statusIndenizacao: "Indenizado" };
  }
  if (upper.includes("RECUSADO") || upper.includes("NEGADO") || upper.includes("ENCERRADO SEM") || valorUpper === "NEGADO") {
    return { ticketStatus: "finalizado", statusIndenizacao: "Negado" };
  }
  if (upper.includes("PENDENCIA") || upper.includes("PENDÊNCIA") || upper.includes("PENDENTE")) {
    return { ticketStatus: "em_analise", statusIndenizacao: "Pendente" };
  }
  if (upper.includes("ABERTURA")) {
    return { ticketStatus: "aberto", statusIndenizacao: null };
  }
  return { ticketStatus: "aberto", statusIndenizacao: null };

}
