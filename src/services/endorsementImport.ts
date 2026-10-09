import { supabase } from '@/integrations/supabase/client';
import { endorsementSchema, emptyDraft, type EndorsementDraft } from '@/types/endorsements';
import * as XLSX from 'xlsx';

const key = (v: string) => v.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim().replace(/[\s/-]+/g, '_');
const number = (v: unknown) => {
  if (v === undefined || v === null || String(v).trim() === '') return null;
  const s = String(v).replace(/R\$|\s/g, '');
  const n = Number(s.includes(',') ? s.replace(/\./g, '').replace(',', '.') : s);
  if (!Number.isFinite(n)) throw new Error(`Valor numérico inválido: ${String(v)}`);
  return n;
};
const text = (v: unknown) => v === undefined || v === null || String(v).trim() === '' ? null : String(v).trim();
const date = (v: unknown) => { const s = text(v); if (!s) return null; const parts = s.split('/'); return parts.length === 3 ? `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}` : s; };

export async function readEndorsementCsv(file: File): Promise<EndorsementDraft> {
  const book = XLSX.read(await file.text(), { type: 'string', raw: true });
  const sheet = book.Sheets[book.SheetNames[0]];
  if (!sheet) throw new Error('CSV vazio.');
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' }).map(row => Object.fromEntries(Object.entries(row).map(([k, v]) => [key(k), v])));
  if (!rows.length) throw new Error('CSV sem registros.');
  const first = rows[0];
  const draft = emptyDraft();
  draft.numero = text(first.numero_endosso ?? first.endosso);
  draft.numero_apolice = text(first.numero_apolice ?? first.apolice);
  draft.seguradora = text(first.seguradora);
  draft.tipo = text(first.tipo ?? first.motivo);
  draft.emissao = date(first.emissao ?? first.data_emissao);
  draft.inicio_vigencia = date(first.inicio_vigencia);
  draft.valor = number(first.valor_total ?? first.valor_endosso);
  draft.observacoes = text(first.observacoes);
  draft.status = key(String(first.status || '')) === 'emitido' ? 'emitido' : 'em_emissao';
  const documentKind = key(String(first.tipo_documento ?? first.document_kind ?? ''));
  draft.document_kind = ['proposta', 'endosso', 'calculo'].includes(documentKind) ? documentKind as 'proposta' | 'endosso' | 'calculo' : null;
  if (draft.document_kind === 'proposta' || draft.document_kind === 'calculo') draft.status = 'em_emissao';
  for (const row of rows) {
    if (text(row.numero_endosso ?? row.endosso) && text(row.numero_endosso ?? row.endosso) !== draft.numero) throw new Error('Importe apenas um endosso por arquivo.');
    if (text(row.numero_apolice ?? row.apolice) && text(row.numero_apolice ?? row.apolice) !== draft.numero_apolice) throw new Error('O CSV contém apólices diferentes.');
    if (text(row.placa) || text(row.chassi)) {
      const action = key(String(row.acao ?? row.movimento ?? ''));
      if (!['inclusao', 'exclusao'].includes(action)) throw new Error('Cada veículo precisa da coluna ação: inclusão ou exclusão.');
      draft.veiculos.push({ acao: action as 'inclusao' | 'exclusao', placa: text(row.placa), chassi: text(row.chassi), marca: text(row.marca), modelo: text(row.modelo), ano_fabricacao: number(row.ano_fabricacao), ano_modelo: number(row.ano_modelo) });
    }
    if (text(row.numero_parcela)) draft.parcelas.push({ numero: number(row.numero_parcela), valor: number(row.valor_parcela), vencimento: date(row.vencimento), paga: text(row.paga) ? ['sim', 'true', 'pago', 'quitada'].includes(key(String(row.paga))) : null });
  }
  return draft;
}

export async function readEndorsementPdf(file: File, password: string, empresaId: string, policyId: string, progress: (label: string) => void): Promise<EndorsementDraft> {
  const pdfjs = await import('pdfjs-dist');
  const worker = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  const task = pdfjs.getDocument({ data: await file.arrayBuffer(), password });
  let pdf;
  try { pdf = await task.promise; } catch (e) { if (e instanceof Error && e.name === 'PasswordException') throw new Error('PDF protegido: informe a senha e analise novamente.'); throw e; }
  const { data: session } = await supabase.auth.getSession();
  if (!session.session) throw new Error('Entre novamente para analisar o documento.');
  const parts: EndorsementDraft[] = [];
  let runId: string | null = null;
  const analyze = async (textContent: string, images: string[]) => {
    const headers: Record<string, string> = { 'Content-Type': 'application/json', Authorization: `Bearer ${session.session?.access_token}`, apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY };
    // Custom headers trigger a CORS preflight the function does not allow; keep requests simple.
    void runId;
    const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/extract-fleet-endorsement`, { method: 'POST', headers, body: JSON.stringify({ empresaId, policyId, text: textContent, images }) });
    runId = response.headers.get('X-Lovable-AIG-Run-ID') || runId;
    if (!response.ok) { const body = await response.json().catch(() => ({})); throw new Error(body.error || body.message || `Falha na análise (${response.status}).`); }
    const result = await response.text();
    let parsed; try { parsed = JSON.parse(result); } catch { throw new Error('A análise não foi concluída. Nenhum dado foi salvo.'); }
    if (parsed && typeof parsed.error === 'string') throw new Error(parsed.error);
    parts.push(endorsementSchema.parse(parsed));
  };
  try {
    let batch = '';
    for (let i = 1; i <= pdf.numPages; i++) {
      progress(`Lendo página ${i} de ${pdf.numPages}`);
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      const pageText = content.items.map(item => 'str' in item ? item.str + ('hasEOL' in item && item.hasEOL ? '\n' : ' ') : '').join('');
      if (pageText.trim().length < 60) {
        if (batch) { await analyze(batch, []); batch = ''; }
        const viewport = page.getViewport({ scale: 1.3 });
        const canvas = document.createElement('canvas'); canvas.width = viewport.width; canvas.height = viewport.height;
        const ctx = canvas.getContext('2d'); if (!ctx) throw new Error('Não foi possível ler a página digitalizada.');
        await page.render({ canvasContext: ctx, viewport }).promise;
        progress(`Analisando página digitalizada ${i} de ${pdf.numPages}`);
        await analyze(`Página ${i}`, [canvas.toDataURL('image/jpeg', 0.85)]);
      } else {
        if (batch.length + pageText.length > 24000 && batch) { progress('Analisando dados encontrados'); await analyze(batch, []); batch = ''; }
        batch += `\n--- Página ${i} ---\n${pageText}`;
      }
      page.cleanup();
    }
    if (batch) { progress('Analisando dados encontrados'); await analyze(batch, []); }
  } finally { await pdf.destroy(); }
  if (!parts.length) throw new Error('Documento sem conteúdo legível.');
  const merged = emptyDraft();
  const fields = ['numero', 'numero_apolice', 'seguradora', 'tipo', 'emissao', 'inicio_vigencia', 'valor', 'observacoes'] as const;
  for (const field of fields) {
    const values = parts.map(p => p[field]).filter(v => v !== null && v !== '');
    if (values.length) Object.assign(merged, { [field]: values[0] });
    if (new Set(values).size > 1 && field !== 'observacoes') merged.alertas.push(`Dados divergentes em ${field}: confira todas as páginas.`);
  }
  merged.status = parts.some(p => p.status === 'em_emissao') ? 'em_emissao' : 'emitido';
  const kinds = parts.map(p => p.document_kind).filter(k => k !== null);
  merged.document_kind = kinds.includes('calculo') ? 'calculo' : kinds.includes('proposta') ? 'proposta' : kinds.includes('endosso') ? 'endosso' : null;
  if (merged.document_kind !== 'endosso') merged.status = 'em_emissao';
  if (new Set(kinds).size > 1) merged.alertas.push('Tipos de documento divergentes entre páginas: confira a classificação.');
  merged.veiculos = parts.flatMap(p => p.veiculos);
  merged.parcelas = parts.flatMap(p => p.parcelas);
  merged.alertas.push(...parts.flatMap(p => p.alertas));
  return merged;
}