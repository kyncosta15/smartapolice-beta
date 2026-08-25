import React, { useEffect, useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ParsedPolicyData } from '@/utils/policyDataParser';
import { ClaimsService } from '@/services/claims';
import { Claim, Assistance } from '@/types/claims';
import { useClaimsStats, isPendente, isIndenizado, isNegado } from '@/hooks/useClaimsStats';
import { formatCurrency } from '@/utils/currencyFormatter';
import { useToast } from '@/hooks/use-toast';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import {
  FileText,
  Download,
  FileSpreadsheet,
  Activity,
  Clock,
  CheckCircle,
  XCircle,
  DollarSign,
  RefreshCw,
} from 'lucide-react';

interface SinistrosRelatoriosProps {
  sinistros?: any[];
  vehicles?: any[];
  policies?: ParsedPolicyData[];
}

type StatusFilter = 'todos' | 'pendentes' | 'indenizados' | 'negados';

const formatDate = (value?: string | null) => {
  if (!value) return '-';
  const raw = String(value).slice(0, 10);
  const [y, m, d] = raw.split('-');
  return y && m && d ? `${d}/${m}/${y}` : raw;
};

const classify = (claim: Claim): { key: StatusFilter; label: string } => {
  if (isIndenizado(claim.status, claim.status_indenizacao)) return { key: 'indenizados', label: 'Indenizado' };
  if (isNegado(claim.status, claim.status_indenizacao)) return { key: 'negados', label: 'Negado' };
  if (isPendente(claim.status, claim.status_indenizacao)) return { key: 'pendentes', label: 'Pendente' };
  return { key: 'todos', label: claim.status_indenizacao || claim.status || '-' };
};

export function SinistrosRelatorios(_props: SinistrosRelatoriosProps) {
  const { toast } = useToast();
  const [claims, setClaims] = useState<Claim[]>([]);
  const [assistances, setAssistances] = useState<Assistance[]>([]);
  const [loading, setLoading] = useState(true);
  const [dataInicio, setDataInicio] = useState('');
  const [dataFim, setDataFim] = useState('');
  const [status, setStatus] = useState<StatusFilter>('todos');

  const loadData = async () => {
    try {
      setLoading(true);
      const [c, a] = await Promise.all([
        ClaimsService.getClaims({}),
        ClaimsService.getAssistances({}),
      ]);
      setClaims(c.data || []);
      setAssistances(a.data || []);
    } catch (e) {
      toast({ title: 'Erro ao carregar dados', description: 'Tente novamente.', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredClaims = useMemo(() => {
    return claims.filter((c) => {
      const ref = (c.data_evento || c.created_at || '').slice(0, 10);
      if (dataInicio && ref && ref < dataInicio) return false;
      if (dataFim && ref && ref > dataFim) return false;
      if (status !== 'todos' && classify(c).key !== status) return false;
      return true;
    });
  }, [claims, dataInicio, dataFim, status]);

  const stats = useClaimsStats(filteredClaims, assistances);

  const totals = useMemo(() => {
    const avisado = filteredClaims.reduce((s, c) => s + (Number(c.valor_estimado) || 0), 0);
    const pago = filteredClaims.reduce((s, c) => s + (Number(c.valor_pago) || 0), 0);
    return { avisado, pago, pendente: Math.max(avisado - pago, 0) };
  }, [filteredClaims]);

  const rows = useMemo(
    () =>
      filteredClaims.map((c) => ({
        ticket: c.numero_sinistro || c.ticket || '-',
        beneficiario: c.beneficiario_nome || c.segurado_nome || '-',
        tipo: c.subtipo || '-',
        data: formatDate(c.data_evento || c.created_at),
        statusLabel: classify(c).label,
        avisado: Number(c.valor_estimado) || 0,
        pago: Number(c.valor_pago) || 0,
      })),
    [filteredClaims]
  );

  const periodoLabel = `${dataInicio ? formatDate(dataInicio) : 'início'} a ${dataFim ? formatDate(dataFim) : 'hoje'}`;

  const exportPDF = () => {
    const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
    doc.setFontSize(16);
    doc.text('Relatório de Sinistros', 40, 40);
    doc.setFontSize(10);
    doc.text(`Período: ${periodoLabel}`, 40, 58);
    doc.text(`Gerado em: ${new Date().toLocaleString('pt-BR')}`, 40, 72);

    autoTable(doc, {
      startY: 90,
      head: [['Total de tickets', 'Pendentes', 'Indenizados', 'Negados', 'Valor avisado', 'Valor pago', 'Em aberto (R$)']],
      body: [[
        String(filteredClaims.length),
        String(stats.sinistros.abertos),
        String(stats.sinistros.indenizados),
        String(stats.sinistros.negados),
        formatCurrency(totals.avisado),
        formatCurrency(totals.pago),
        formatCurrency(totals.pendente),
      ]],
      styles: { fontSize: 9 },
      headStyles: { fillColor: [12, 21, 57] },
    });

    autoTable(doc, {
      startY: (doc as any).lastAutoTable.finalY + 20,
      head: [['Nº / Ticket', 'Beneficiário', 'Tipo', 'Data', 'Status', 'Valor avisado', 'Valor pago']],
      body: rows.map((r) => [
        r.ticket,
        r.beneficiario,
        r.tipo,
        r.data,
        r.statusLabel,
        formatCurrency(r.avisado),
        formatCurrency(r.pago),
      ]),
      styles: { fontSize: 8, cellPadding: 4 },
      headStyles: { fillColor: [12, 21, 57] },
      foot: [[
        'TOTAL',
        `${rows.length} sinistro(s)`,
        '',
        '',
        '',
        formatCurrency(totals.avisado),
        formatCurrency(totals.pago),
      ]],
      footStyles: { fillColor: [147, 143, 111] },
    });

    doc.save(`relatorio-sinistros-${new Date().toISOString().slice(0, 10)}.pdf`);
    toast({ title: 'Relatório gerado', description: 'O download do PDF foi iniciado.' });
  };

  const exportExcel = () => {
    const sheet = XLSX.utils.json_to_sheet(
      rows.map((r) => ({
        'Nº / Ticket': r.ticket,
        Beneficiário: r.beneficiario,
        Tipo: r.tipo,
        Data: r.data,
        Status: r.statusLabel,
        'Valor avisado': r.avisado,
        'Valor pago': r.pago,
      }))
    );
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, sheet, 'Sinistros');
    XLSX.writeFile(wb, `relatorio-sinistros-${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  const summaryCards = [
    { label: 'Total de Tickets', value: filteredClaims.length, icon: Activity, color: 'text-blue-600' },
    { label: 'Pendentes', value: stats.sinistros.abertos, icon: Clock, color: 'text-orange-500' },
    { label: 'Indenizados', value: stats.sinistros.indenizados, icon: CheckCircle, color: 'text-emerald-600' },
    { label: 'Negados', value: stats.sinistros.negados, icon: XCircle, color: 'text-red-600' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold mb-1">Relatório de Sinistros</h2>
          <p className="text-muted-foreground text-sm">
            Total de tickets, classificação (pendentes, indenizados, negados) e valores avisados/pagos.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={loadData} disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Atualizar
          </Button>
          <Button variant="outline" onClick={exportExcel} disabled={!rows.length}>
            <FileSpreadsheet className="h-4 w-4 mr-2" />
            Excel
          </Button>
          <Button onClick={exportPDF} disabled={!rows.length}>
            <Download className="h-4 w-4 mr-2" />
            Exportar PDF
          </Button>
        </div>
      </div>

      {/* Filtros */}
      <Card>
        <CardContent className="grid grid-cols-1 md:grid-cols-4 gap-4 pt-6">
          <div className="space-y-1">
            <Label>Data início</Label>
            <Input type="date" value={dataInicio} onChange={(e) => setDataInicio(e.target.value)} />
          </div>
          <div className="space-y-1">
            <Label>Data fim</Label>
            <Input type="date" value={dataFim} onChange={(e) => setDataFim(e.target.value)} />
          </div>
          <div className="space-y-1">
            <Label>Classificação</Label>
            <Select value={status} onValueChange={(v) => setStatus(v as StatusFilter)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos</SelectItem>
                <SelectItem value="pendentes">Pendentes</SelectItem>
                <SelectItem value="indenizados">Indenizados</SelectItem>
                <SelectItem value="negados">Negados</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label>Período</Label>
            <p className="text-sm text-muted-foreground pt-2">{periodoLabel}</p>
          </div>
        </CardContent>
      </Card>

      {/* Resumo */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {summaryCards.map(({ label, value, icon: Icon, color }) => (
          <Card key={label}>
            <CardContent className="p-4">
              <div className="flex items-center gap-2">
                <Icon className={`h-4 w-4 ${color}`} />
                <span className="text-sm font-medium text-muted-foreground">{label}</span>
              </div>
              <p className="text-2xl font-bold mt-2">{loading ? '...' : value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Valores */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          { label: 'Valor avisado', value: totals.avisado, color: 'text-blue-600' },
          { label: 'Valor indenizado (pago)', value: totals.pago, color: 'text-emerald-600' },
          { label: 'Pendente de pagamento', value: totals.pendente, color: 'text-amber-600' },
        ].map((item) => (
          <Card key={item.label}>
            <CardContent className="p-4">
              <div className="flex items-center gap-2">
                <DollarSign className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-medium text-muted-foreground">{item.label}</span>
              </div>
              <p className={`text-2xl font-bold mt-2 ${item.color}`}>{formatCurrency(item.value)}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Lista */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <FileText className="h-5 w-5" />
            Lista de sinistros ({rows.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/50">
                <tr className="text-left">
                  <th className="px-4 py-2 font-medium">Nº / Ticket</th>
                  <th className="px-4 py-2 font-medium">Beneficiário</th>
                  <th className="px-4 py-2 font-medium">Tipo</th>
                  <th className="px-4 py-2 font-medium">Data</th>
                  <th className="px-4 py-2 font-medium">Status</th>
                  <th className="px-4 py-2 font-medium text-right">Avisado</th>
                  <th className="px-4 py-2 font-medium text-right">Pago</th>
                </tr>
              </thead>
              <tbody>
                {loading && (
                  <tr>
                    <td colSpan={7} className="px-4 py-6 text-center text-muted-foreground">Carregando...</td>
                  </tr>
                )}
                {!loading && !rows.length && (
                  <tr>
                    <td colSpan={7} className="px-4 py-6 text-center text-muted-foreground">
                      Nenhum sinistro no período/classificação selecionados.
                    </td>
                  </tr>
                )}
                {rows.map((r, i) => (
                  <tr key={`${r.ticket}-${i}`} className="border-t">
                    <td className="px-4 py-2 font-medium">{r.ticket}</td>
                    <td className="px-4 py-2">{r.beneficiario}</td>
                    <td className="px-4 py-2">{r.tipo}</td>
                    <td className="px-4 py-2 whitespace-nowrap">{r.data}</td>
                    <td className="px-4 py-2">
                      <Badge variant="outline">{r.statusLabel}</Badge>
                    </td>
                    <td className="px-4 py-2 text-right whitespace-nowrap">{formatCurrency(r.avisado)}</td>
                    <td className="px-4 py-2 text-right whitespace-nowrap">{formatCurrency(r.pago)}</td>
                  </tr>
                ))}
              </tbody>
              {!!rows.length && (
                <tfoot className="bg-muted/40 font-semibold">
                  <tr>
                    <td className="px-4 py-2" colSpan={5}>Total ({rows.length})</td>
                    <td className="px-4 py-2 text-right">{formatCurrency(totals.avisado)}</td>
                    <td className="px-4 py-2 text-right">{formatCurrency(totals.pago)}</td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
