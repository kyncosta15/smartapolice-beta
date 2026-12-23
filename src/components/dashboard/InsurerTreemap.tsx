import React, { useMemo, useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { IconAction } from '@/components/ui/icon-action';
import { pct } from '@/components/charts/tones';
import type { ParsedPolicyData } from '@/utils/policyDataParser';

interface InsurerTreemapProps {
  data: Array<{ name: string; value: number }>;
  /** Apólices já carregadas pelo painel; habilita o ícone que abre a lista por seguradora. */
  policies?: ParsedPolicyData[];
  formatValue: (value: number) => string;
}

interface Block {
  name: string;
  value: number;
  /** Seguradoras representadas pelo bloco (mais de uma apenas em "Outras"). */
  insurers: string[];
}

const MAX_BLOCKS = 5;
const BLOCK_BG = [0.2, 0.15, 0.11, 0.08, 0.05];

// Mesmo recorte e mesma grafia usados no agrupamento do gráfico, apenas para listar as apólices do bloco.
const insurerLabel = (policy: any) =>
  String(policy.insurer || policy.seguradora || policy.seguradoraEmpresa || 'Não informado')
    .replace(/CIA DE SEGUROS GERAIS/gi, '')
    .replace(/COMPANHIA DE SEGUROS/gi, '')
    .replace(/SEGUROS S\.?A\.?/gi, 'Seguros')
    .replace(/SEGURADORA/gi, '')
    .trim();
const countsInChart = (policy: any) => ['vigente', 'ativa', 'vencendo'].includes(String(policy.status || '').toLowerCase());

export function InsurerTreemap({ data, policies, formatValue }: InsurerTreemapProps) {
  const [open, setOpen] = useState<Block | null>(null);

  const { blocks, total } = useMemo(() => {
    const sorted = [...data].sort((a, b) => b.value - a.value);
    const top: Block[] = sorted.slice(0, MAX_BLOCKS).map((i) => ({ name: i.name, value: i.value, insurers: [i.name] }));
    const rest = sorted.slice(MAX_BLOCKS);
    if (rest.length > 0) {
      top.push({ name: 'Outras', value: rest.reduce((acc, i) => acc + i.value, 0), insurers: rest.map((i) => i.name) });
    }
    return { blocks: top, total: sorted.reduce((acc, i) => acc + (i.value || 0), 0) };
  }, [data]);

  const openPolicies = useMemo(() => {
    if (!open || !policies) return [];
    return policies.filter((p) => countsInChart(p) && open.insurers.includes(insurerLabel(p)));
  }, [open, policies]);

  const rows = [blocks.slice(0, 2), blocks.slice(2)].filter((r) => r.length > 0);
  // Peso do bloco em escala de 0 a 100 (soma acima de 1, para ocupar toda a largura), com mínimo para manter a leitura.
  const grow = (value: number) => Math.max(total > 0 ? (value / total) * 100 : 0, 12);

  return (
    <>
      <div className="flex flex-col gap-1.5 sm:min-h-[260px]">
        {rows.map((row, rowIndex) => (
          <div
            key={rowIndex}
            className="flex flex-col gap-1.5 sm:flex-row sm:flex-wrap"
            style={{ flexGrow: grow(row.reduce((acc, b) => acc + b.value, 0)) }}
          >
            {row.map((block) => {
              const index = blocks.indexOf(block);
              const share = pct(block.value, total);
              return (
                <div
                  key={block.name}
                  className="relative flex min-h-[76px] flex-col justify-between gap-2 overflow-hidden rounded-lg border border-border p-3 sm:min-w-[8.5rem] sm:basis-0"
                  style={{
                    flexGrow: grow(block.value),
                    backgroundColor: index < BLOCK_BG.length ? `hsl(var(--primary) / ${BLOCK_BG[index]})` : 'hsl(var(--muted))',
                  }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="line-clamp-2 break-words text-xs font-medium leading-snug text-foreground" title={block.name}>
                      {block.name}
                      {block.insurers.length > 1 && (
                        <span className="font-normal text-muted-foreground"> · {block.insurers.length} seguradoras</span>
                      )}
                    </span>
                    {policies && (
                      <IconAction
                        icon="show"
                        label={`Ver apólices de ${block.name}`}
                        className="-mr-1.5 -mt-1.5 text-foreground/70"
                        onClick={() => setOpen(block)}
                      />
                    )}
                  </div>
                  <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                    <span className="whitespace-nowrap text-sm font-semibold tabular-nums text-foreground">{formatValue(block.value)}</span>
                    <span className="text-[11px] tabular-nums text-muted-foreground">{share}%</span>
                  </div>
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 left-0 h-0.5 bg-primary sm:hidden"
                    style={{ width: `${share}%` }}
                  />
                </div>
              );
            })}
          </div>
        ))}
      </div>

      <Dialog open={open !== null} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent className="max-w-lg gap-0 p-0">
          <DialogHeader className="border-b border-border p-5 pr-12">
            <DialogTitle className="text-base">{open?.name}</DialogTitle>
            <DialogDescription>
              {openPolicies.length} {openPolicies.length === 1 ? 'apólice vigente' : 'apólices vigentes'}
              {open ? ` · ${formatValue(open.value)} por mês` : ''}
            </DialogDescription>
          </DialogHeader>
          <ScrollArea className="max-h-[60vh]">
            {openPolicies.length === 0 ? (
              <p className="p-6 text-center text-sm text-muted-foreground">Nenhuma apólice encontrada.</p>
            ) : (
              <ul className="divide-y divide-border">
                {openPolicies.map((p) => (
                  <li key={p.id} className="flex items-start justify-between gap-3 px-5 py-3">
                    <div className="min-w-0">
                      <p className="break-words text-sm font-medium text-foreground">{String(p.name || 'Apólice')}</p>
                      <p className="mt-0.5 break-words text-xs text-muted-foreground">
                        {[open && open.insurers.length > 1 ? insurerLabel(p) : null, p.type, p.policyNumber ? `Nº ${p.policyNumber}` : null]
                          .filter(Boolean)
                          .map(String)
                          .join(' · ')}
                      </p>
                    </div>
                    <span className="shrink-0 whitespace-nowrap text-sm font-semibold tabular-nums text-foreground">
                      {formatValue(Number(p.monthlyAmount) || 0)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </ScrollArea>
        </DialogContent>
      </Dialog>
    </>
  );
}
