import React, { useEffect, useMemo, useRef, useState } from 'react';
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
import html2canvas from 'html2canvas';
import logoSmartControl from '@/assets/smartcontrol-logo-shield.png';
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RTooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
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
  HeartHandshake,
  BarChart3,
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

  const matchesFilters = (item: { data_evento?: string; created_at?: string; status: string; status_indenizacao?: string }) => {
    const ref = (item.data_evento || item.created_at || '').slice(0, 10);
    if (dataInicio && ref && ref < dataInicio) return false;
    if (dataFim && ref && ref > dataFim) return false;
    if (status !== 'todos' && classify(item as Claim).key !== status) return false;
    return true;
  };

  const filteredClaims = useMemo(
    () => claims.filter((c) => matchesFilters(c)),
    [claims, dataInicio, dataFim, status]
  );

  const funeralAssistances = useMemo(
    () => assistances.filter((a) => (a.subtipo || '').toLowerCase() === 'funeral'),
    [assistances]
  );

  const filteredFuneral = useMemo(
    () => funeralAssistances.filter((a) => matchesFilters(a as any)),
    [funeralAssistances, dataInicio, dataFim, status]
  );

  const stats = useClaimsStats(filteredClaims, assistances);

  const rows = useMemo(
    () => [
      ...filteredClaims.map((c) => ({
        origem: 'Sinistro',
        ticket: c.numero_sinistro || c.ticket || '-',
        beneficiario: c.beneficiario_nome || c.segurado_nome || '-',
        tipo: c.subtipo || 'Sinistro',
        data: formatDate(c.data_evento || c.created_at),
        descricao: (c.descricao || '').trim() || '-',
        statusLabel: classify(c).label,
        avisado: Number(c.valor_estimado) || 0,
        pago: Number(c.valor_pago) || 0,
      })),
      ...filteredFuneral.map((a) => ({
        origem: 'Assistência Funeral',
        ticket: a.numero_sinistro || '-',
        beneficiario: a.beneficiario_nome || a.segurado_nome || '-',
        tipo: 'Assistência Funeral',
        data: formatDate(a.data_evento || a.created_at),
        descricao: (a.descricao || '').trim() || '-',
        statusLabel: classify(a as unknown as Claim).label,
        avisado: Number(a.valor_estimado) || 0,
        pago: Number(a.valor_pago) || 0,
      })),
    ],
    [filteredClaims, filteredFuneral]
  );


  const totals = useMemo(() => {
    const avisado = rows.reduce((s, r) => s + r.avisado, 0);
    const pago = rows.reduce((s, r) => s + r.pago, 0);
    return { avisado, pago, pendente: Math.max(avisado - pago, 0) };
  }, [rows]);

  const funeralStats = useMemo(() => {
    const total = filteredFuneral.length;
    const pendentes = filteredFuneral.filter((a) => isPendente(a.status, a.status_indenizacao)).length;
    const indenizados = filteredFuneral.filter((a) => isIndenizado(a.status, a.status_indenizacao)).length;
    const negados = filteredFuneral.filter((a) => isNegado(a.status, a.status_indenizacao)).length;
    const avisado = filteredFuneral.reduce((s, a) => s + (Number(a.valor_estimado) || 0), 0);
    const pago = filteredFuneral.reduce((s, a) => s + (Number(a.valor_pago) || 0), 0);
    return { total, pendentes, indenizados, negados, avisado, pago };
  }, [filteredFuneral]);

  // ---- Dados dos gráficos ----
  const statusChartData = useMemo(
    () => [
      { name: 'Pendentes', value: stats.sinistros.abertos + funeralStats.pendentes, color: '#f59e0b' },
      { name: 'Indenizados', value: stats.sinistros.indenizados + funeralStats.indenizados, color: '#10b981' },
      { name: 'Negados', value: stats.sinistros.negados + funeralStats.negados, color: '#ef4444' },
    ].filter((d) => d.value > 0),
    [stats, funeralStats]
  );

  const origemChartData = useMemo(
    () => [
      { name: 'Sinistros', value: filteredClaims.length, color: '#0C1539' },
      { name: 'Assist. Funeral', value: funeralStats.total, color: '#938F6F' },
    ].filter((d) => d.value > 0),
    [filteredClaims.length, funeralStats.total]
  );

  const monthlyChartData = useMemo(() => {
    const map = new Map<string, { mes: string; sinistros: number; funeral: number }>();
    const add = (dateStr: string | undefined, key: 'sinistros' | 'funeral') => {
      const raw = (dateStr || '').slice(0, 7);
      if (!raw || raw.length !== 7) return;
      const [y, m] = raw.split('-');
      const label = `${m}/${y.slice(2)}`;
      const entry = map.get(raw) || { mes: label, sinistros: 0, funeral: 0 };
      entry[key] += 1;
      map.set(raw, entry);
    };
    filteredClaims.forEach((c) => add(c.data_evento || c.created_at, 'sinistros'));
    filteredFuneral.forEach((a) => add(a.data_evento || a.created_at, 'funeral'));
    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-12)
      .map(([, v]) => v);
  }, [filteredClaims, filteredFuneral]);

  const valoresChartData = useMemo(
    () => [
      { name: 'Sinistros', Avisado: filteredClaims.reduce((s, c) => s + (Number(c.valor_estimado) || 0), 0), Pago: filteredClaims.reduce((s, c) => s + (Number(c.valor_pago) || 0), 0) },
      { name: 'Assist. Funeral', Avisado: funeralStats.avisado, Pago: funeralStats.pago },
    ],
    [filteredClaims, funeralStats]
  );

  const chartsRef = useRef<HTMLDivElement>(null);

  const captureCharts = async (): Promise<string | null> => {
    const el = chartsRef.current;
    if (!el) return null;
    try {
      const canvas = await html2canvas(el, { backgroundColor: '#ffffff', scale: 2, logging: false, useCORS: true });
      return canvas.toDataURL('image/png', 1.0);
    } catch {
      return null;
    }
  };

  const periodoLabel = `${dataInicio ? formatDate(dataInicio) : 'início'} a ${dataFim ? formatDate(dataFim) : 'hoje'}`;


  const loadLogo = (): Promise<string | null> =>
    new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = img.naturalWidth;
          canvas.height = img.naturalHeight;
          const ctx = canvas.getContext('2d');
          if (!ctx) return resolve(null);
          ctx.drawImage(img, 0, 0);
          resolve(canvas.toDataURL('image/png'));
        } catch {
          resolve(null);
        }
      };
      img.onerror = () => resolve(null);
      img.src = logoSmartControl;
    });

  const exportPDF = async (orientation: 'portrait' | 'landscape' = 'portrait') => {
    const doc = new jsPDF({ orientation, unit: 'pt', format: 'a4' });

    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const M = 48; // margem
    const ink = 26;
    const muted = 130;

    // Cabeçalho: logo à esquerda, identificação à direita
    const logo = await loadLogo();
    if (logo) {
      doc.addImage(logo, 'PNG', M, 44, 34, 34);
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(ink);
    doc.text('SmartControl', M + (logo ? 44 : 0), 60);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(muted);
    doc.text('Sinistros', M + (logo ? 44 : 0), 74);

    doc.setTextColor(ink);
    doc.setFontSize(9);
    doc.text('Relatório de Sinistros', pageWidth - M, 58, { align: 'right' });
    doc.setTextColor(muted);
    doc.text(`Gerado em ${new Date().toLocaleDateString('pt-BR')}`, pageWidth - M, 72, { align: 'right' });

    // Faixa de período
    let y = 122;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(ink);
    doc.text(periodoLabel.toUpperCase(), M, y);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(muted);
    doc.text('VALORES EM R$', pageWidth - M, y, { align: 'right' });
    doc.setDrawColor(225);
    doc.line(M, y + 10, pageWidth - M, y + 10);

    // Bloco destaque + resumo (estilo extrato)
    y += 40;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(ink);
    doc.text('Total de tickets no período', M, y);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(22);
    doc.text(String(rows.length), M, y + 26);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(muted);
    doc.text(`${filteredClaims.length} sinistros · ${funeralStats.total} assistência funeral`, M, y + 42);
    doc.setTextColor(ink);

    const summaryX = pageWidth / 2 - 20;
    const summary: Array<[string, string, boolean?]> = [
      ['Pendentes', String(stats.sinistros.abertos)],
      ['Indenizados', String(stats.sinistros.indenizados)],
      ['Negados', String(stats.sinistros.negados)],
      ['Assistência funeral', String(funeralStats.total)],
      ['Funeral indenizadas', String(funeralStats.indenizados)],
      ['Valor avisado', formatCurrency(totals.avisado)],
      ['Valor indenizado', formatCurrency(totals.pago)],
      ['Pendente de pagamento', formatCurrency(totals.pendente), true],
    ];
    let sy = y - 14;
    summary.forEach(([label, value, strong]) => {
      doc.setFont('helvetica', strong ? 'bold' : 'normal');
      doc.setFontSize(9);
      doc.setTextColor(ink);
      doc.text(label, summaryX, sy);
      doc.text(value, pageWidth - M, sy, { align: 'right' });
      sy += 20;
    });

    // Indicadores visuais (gráficos) — logo após o resumo
    let cursorY = Math.max(sy + 18, y + 60);
    const chartsImg = await captureCharts();
    if (chartsImg) {
      doc.setDrawColor(225);
      doc.line(M, cursorY - 16, pageWidth - M, cursorY - 16);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(ink);
      doc.text('Indicadores visuais', M, cursorY);

      const props = doc.getImageProperties(chartsImg);
      const maxW = pageWidth - M * 2;
      const maxH = pageHeight - cursorY - 120;
      const ratio = Math.min(maxW / props.width, maxH / props.height);
      const imgW = props.width * ratio;
      const imgH = props.height * ratio;
      doc.addImage(chartsImg, 'PNG', M, cursorY + 12, imgW, imgH);
      cursorY = cursorY + 12 + imgH + 40;
    }

    if (cursorY > pageHeight - 200) {
      doc.addPage();
      cursorY = 80;
    }

    const tableStart = cursorY;
    doc.setDrawColor(225);
    doc.line(M, tableStart - 16, pageWidth - M, tableStart - 16);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(ink);
    doc.text('Movimentações', M, tableStart);


    const isLandscape = orientation === 'landscape';
    autoTable(doc, {
      startY: tableStart + 12,
      margin: { left: M, right: M, bottom: 70 },
      head: [['Data', 'Nº / Ticket', 'Beneficiário', 'Tipo', 'Descrição', 'Status', 'Avisado', 'Pago']],
      body: rows.map((r) => [r.data, r.ticket, r.beneficiario, r.tipo, r.descricao, r.statusLabel, formatCurrency(r.avisado), formatCurrency(r.pago)]),
      foot: [['', `Total (${rows.length})`, '', '', '', '', formatCurrency(totals.avisado), formatCurrency(totals.pago)]],
      theme: 'plain',
      styles: { fontSize: isLandscape ? 8 : 7, cellPadding: { top: 6, bottom: 6, left: 2, right: 2 }, textColor: [60, 60, 60], overflow: 'linebreak' },
      headStyles: { fontStyle: 'bold', textColor: [26, 26, 26], fontSize: isLandscape ? 8 : 7, lineWidth: { bottom: 0.5 }, lineColor: [225, 225, 225] },
      footStyles: { fontStyle: 'bold', textColor: [26, 26, 26], lineWidth: { top: 0.5 }, lineColor: [225, 225, 225] },
      bodyStyles: { lineWidth: { bottom: 0.3 }, lineColor: [240, 240, 240] },
      columnStyles: {
        0: { cellWidth: 56 },
        1: { cellWidth: 70 },
        3: { cellWidth: isLandscape ? 78 : 62 },
        4: { cellWidth: isLandscape ? 200 : 110 },
        5: { cellWidth: 58 },
        6: { cellWidth: 58, halign: 'right' },
        7: { cellWidth: 58, halign: 'right' },
      },
    });





    // Rodapé em todas as páginas
    const pages = doc.getNumberOfPages();
    for (let p = 1; p <= pages; p++) {
      doc.setPage(p);
      doc.setDrawColor(235);
      doc.line(M, pageHeight - 56, pageWidth - M, pageHeight - 56);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(muted);
      doc.text('SmartControl · Sinistros — relatório gerado automaticamente pela plataforma.', M, pageHeight - 40);
      doc.text(
        `Gerado em ${new Date().toLocaleDateString('pt-BR')} às ${new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`,
        M,
        pageHeight - 28
      );
      doc.text(`${p} de ${pages}`, pageWidth - M, pageHeight - 28, { align: 'right' });
    }

    doc.save(`relatorio-sinistros-${new Date().toISOString().slice(0, 10)}.pdf`);
    toast({ title: 'Relatório gerado', description: 'O download do PDF foi iniciado.' });
  };


  const exportExcel = () => {
    const sheet = XLSX.utils.json_to_sheet(
      rows.map((r) => ({
        Origem: r.origem,
        'Nº / Ticket': r.ticket,
        Beneficiário: r.beneficiario,
        Tipo: r.tipo,
        Data: r.data,
        'Descrição do sinistro': r.descricao,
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
    { label: 'Assistência Funeral', value: funeralStats.total, icon: HeartHandshake, color: 'text-purple-600' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold mb-1">Relatório de Sinistros</h2>
          <p className="text-muted-foreground text-sm">
            Sinistros e assistência funeral, classificação (pendentes, indenizados, negados) e valores avisados/pagos.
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
          <Button variant="outline" onClick={() => exportPDF('portrait')} disabled={!rows.length}>
            <Download className="h-4 w-4 mr-2" />
            PDF retrato
          </Button>
          <Button onClick={() => exportPDF('landscape')} disabled={!rows.length}>
            <Download className="h-4 w-4 mr-2" />
            PDF paisagem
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
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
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

      {/* Gráficos */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <BarChart3 className="h-5 w-5" />
            Gráficos do período
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div
            ref={chartsRef}
            className="grid grid-cols-1 lg:grid-cols-2 gap-6 rounded-md p-4"
            style={{ backgroundColor: '#ffffff', color: '#1a1a1a' }}
          >
            {/* Classificação */}
            <div className="h-64">
              <p className="text-sm font-medium mb-2" style={{ color: '#1a1a1a' }}>Classificação dos tickets</p>
              {statusChartData.length ? (
                <ResponsiveContainer width="100%" height="90%">
                  <PieChart>
                    <Pie data={statusChartData} dataKey="value" nameKey="name" innerRadius={45} outerRadius={80} paddingAngle={2} label={{ fill: '#1a1a1a', fontSize: 11 }}>
                      {statusChartData.map((d) => (
                        <Cell key={d.name} fill={d.color} stroke="#ffffff" />
                      ))}
                    </Pie>
                    <RTooltip />
                    <Legend wrapperStyle={{ color: '#4b5563', fontSize: 11 }} />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-sm" style={{ color: '#6b7280' }}>Sem dados no período.</p>
              )}
            </div>

            {/* Origem */}
            <div className="h-64">
              <p className="text-sm font-medium mb-2" style={{ color: '#1a1a1a' }}>Sinistros x Assistência funeral</p>
              {origemChartData.length ? (
                <ResponsiveContainer width="100%" height="90%">
                  <PieChart>
                    <Pie data={origemChartData} dataKey="value" nameKey="name" outerRadius={80} label={{ fill: '#1a1a1a', fontSize: 11 }}>
                      {origemChartData.map((d) => (
                        <Cell key={d.name} fill={d.color} stroke="#ffffff" />
                      ))}
                    </Pie>
                    <RTooltip />
                    <Legend wrapperStyle={{ color: '#4b5563', fontSize: 11 }} />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-sm" style={{ color: '#6b7280' }}>Sem dados no período.</p>
              )}
            </div>

            {/* Evolução mensal */}
            <div className="h-64">
              <p className="text-sm font-medium mb-2" style={{ color: '#1a1a1a' }}>Evolução mensal (quantidade)</p>
              {monthlyChartData.length ? (
                <ResponsiveContainer width="100%" height="90%">
                  <BarChart data={monthlyChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis dataKey="mes" fontSize={11} tick={{ fill: '#4b5563' }} stroke="#d1d5db" />
                    <YAxis allowDecimals={false} fontSize={11} tick={{ fill: '#4b5563' }} stroke="#d1d5db" />
                    <RTooltip />
                    <Legend wrapperStyle={{ color: '#4b5563', fontSize: 11 }} />
                    <Bar dataKey="sinistros" name="Sinistros" fill="#0C1539" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="funeral" name="Assist. Funeral" fill="#938F6F" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-sm" style={{ color: '#6b7280' }}>Sem dados no período.</p>
              )}
            </div>

            {/* Valores */}
            <div className="h-64">
              <p className="text-sm font-medium mb-2" style={{ color: '#1a1a1a' }}>Valores avisados x pagos</p>
              <ResponsiveContainer width="100%" height="90%">
                <BarChart data={valoresChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="name" fontSize={11} tick={{ fill: '#4b5563' }} stroke="#d1d5db" />
                  <YAxis fontSize={11} tick={{ fill: '#4b5563' }} stroke="#d1d5db" tickFormatter={(v) => `${Math.round(Number(v) / 1000)}k`} />
                  <RTooltip formatter={(v) => formatCurrency(Number(v))} />
                  <Legend wrapperStyle={{ color: '#4b5563', fontSize: 11 }} />
                  <Bar dataKey="Avisado" fill="#0C1539" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Pago" fill="#938F6F" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

        </CardContent>
      </Card>


      {/* Lista */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <FileText className="h-5 w-5" />
            Lista de sinistros e assistência funeral ({rows.length})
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
                  <th className="px-4 py-2 font-medium min-w-[220px]">Descrição do sinistro</th>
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
                      Nenhum registro no período/classificação selecionados.
                    </td>
                  </tr>
                )}
                {rows.map((r, i) => (
                  <tr key={`${r.ticket}-${i}`} className="border-t">
                    <td className="px-4 py-2 font-medium">{r.ticket}</td>
                    <td className="px-4 py-2">{r.beneficiario}</td>
                    <td className="px-4 py-2">
                      {r.origem === 'Assistência Funeral' ? (
                        <Badge variant="outline" className="border-purple-500/40 bg-purple-500/10 text-purple-700 dark:text-purple-300">
                          Assistência Funeral
                        </Badge>
                      ) : (
                        <Badge variant="outline">{r.tipo}</Badge>
                      )}
                    </td>
                    <td className="px-4 py-2 whitespace-nowrap">{r.data}</td>
                    <td className="px-4 py-2 text-muted-foreground max-w-[320px]">
                      <span className="line-clamp-2" title={r.descricao}>{r.descricao}</span>
                    </td>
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
