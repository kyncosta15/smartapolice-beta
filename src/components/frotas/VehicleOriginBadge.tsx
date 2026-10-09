import React, { createContext, useContext } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTenant } from '@/contexts/TenantContext';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { formatCurrency } from '@/utils/currencyFormatter';

export interface VehicleEndorsementInfo {
  vehicle_id: string;
  acao: string;
  placa: string | null;
  chassi: string | null;
  marca: string | null;
  modelo: string | null;
  ano_fabricacao: number | null;
  ano_modelo: number | null;
  created_at: string;
  endorsement: {
    numero: string;
    status: string;
    document_kind: string | null;
    tipo: string | null;
    seguradora: string | null;
    emissao: string | null;
    inicio_vigencia: string | null;
    valor: number | null;
  } | null;
}

type OriginMap = Map<string, VehicleEndorsementInfo[]>;
const OriginContext = createContext<OriginMap>(new Map());

export function VehicleOriginProvider({ children }: { children: React.ReactNode }) {
  const { activeEmpresaId } = useTenant();
  const { data } = useQuery({
    queryKey: ['vehicle-endorsement-origins', activeEmpresaId],
    enabled: !!activeEmpresaId,
    staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from('fleet_endorsement_vehicles')
        .select('vehicle_id,acao,placa,chassi,marca,modelo,ano_fabricacao,ano_modelo,created_at,endorsement:fleet_endorsements(numero,status,document_kind,tipo,seguradora,emissao,inicio_vigencia,valor)')
        .eq('empresa_id', activeEmpresaId)
        .not('vehicle_id', 'is', null)
        .order('created_at', { ascending: false });
      if (error) throw error;
      const map: OriginMap = new Map();
      for (const row of (data || []) as VehicleEndorsementInfo[]) {
        const list = map.get(row.vehicle_id) || [];
        list.push(row);
        map.set(row.vehicle_id, list);
      }
      return map;
    },
  });
  return <OriginContext.Provider value={data || new Map()}>{children}</OriginContext.Provider>;
}

const fmtDate = (d: string | null) => {
  if (!d) return '—';
  const [y, m, day] = d.slice(0, 10).split('-');
  return `${day}/${m}/${y}`;
};

const kindLabel: Record<string, string> = { proposta: 'Proposta', endosso: 'Endosso', calculo: 'Cálculo' };

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-3 text-xs">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-right font-medium text-foreground">{value ?? '—'}</span>
    </div>
  );
}

export function VehicleOriginBadge({ vehicleId }: { vehicleId: string }) {
  const map = useContext(OriginContext);
  const entries = map.get(vehicleId);

  if (!entries?.length) {
    return (
      <span className="inline-flex items-center rounded-md border border-border px-2 py-0.5 text-xs font-medium text-muted-foreground">
        Apólice
      </span>
    );
  }

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="inline-flex items-center rounded-md bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary hover:bg-primary/15"
          aria-label="Ver informações do endosso"
        >
          Endosso{entries.length > 1 ? ` (${entries.length})` : ''}
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-80 space-y-3" align="start">
        {entries.map((e, i) => (
          <div key={i} className={i > 0 ? 'border-t border-border pt-3 space-y-1.5' : 'space-y-1.5'}>
            <div className="text-sm font-semibold text-foreground">
              Endosso nº {e.endorsement?.numero ?? '—'}
            </div>
            <Row label="Documento" value={e.endorsement?.document_kind ? kindLabel[e.endorsement.document_kind] : null} />
            <Row label="Situação" value={e.endorsement?.status === 'emitido' ? 'Emitido' : 'Em emissão'} />
            <Row label="Movimento" value={e.acao === 'inclusao' ? 'Inclusão' : 'Exclusão'} />
            <Row label="Tipo" value={e.endorsement?.tipo} />
            <Row label="Seguradora" value={e.endorsement?.seguradora} />
            <Row label="Emissão" value={fmtDate(e.endorsement?.emissao ?? null)} />
            <Row label="Início vigência" value={fmtDate(e.endorsement?.inicio_vigencia ?? null)} />
            <Row label="Valor" value={e.endorsement?.valor != null ? formatCurrency(e.endorsement.valor) : null} />
            <Row label="Placa extraída" value={e.placa} />
            <Row label="Chassi extraído" value={e.chassi} />
            <Row label="Veículo extraído" value={[e.marca, e.modelo].filter(Boolean).join(' ') || null} />
            <Row label="Ano fab./modelo" value={e.ano_fabricacao || e.ano_modelo ? `${e.ano_fabricacao ?? '—'}/${e.ano_modelo ?? '—'}` : null} />
          </div>
        ))}
      </PopoverContent>
    </Popover>
  );
}
