import { useMemo } from 'react';
import { Claim, Assistance } from '@/types/claims';

export interface ClaimsStats {
  totais: { 
    tickets: number; 
    ultimos60d: number; 
  };
  sinistros: { 
    total: number; 
    abertos: number; 
    finalizados: number; 
    indenizados: number; 
    negados: number; 
  };
  assistencias: { 
    total: number; 
    abertos: number; 
    finalizados: number; 
  };
  funeral: {
    total: number;
    abertos: number;
    finalizados: number;
  };
  financeiro: {
    avisado: number;
    pago: number;
    pendente: number;
    taxaPagamento: number;
    ticketMedio: number;
  };
}


const OPEN_STATUSES = ['aberto', 'em_analise', 'em_andamento', 'open'];
const CLOSED_STATUSES = ['finalizado', 'encerrado', 'pago', 'closed', 'indenizado', 'negado'];

export function isOpen(status: string, statusIndenizacao?: string): boolean {
  const si = (statusIndenizacao || '').toLowerCase();
  if (si && CLOSED_STATUSES.includes(si)) return false;
  if (si === 'pendente' || si === 'em_analise' || si === 'aberto') return true;
  return OPEN_STATUSES.includes(status?.toLowerCase());
}

// Pendente = ainda sem desfecho (nem indenizado, nem negado)
export function isPendente(status: string, statusIndenizacao?: string): boolean {
  return isOpen(status, statusIndenizacao);
}

export function isClosed(status: string, statusIndenizacao?: string): boolean {
  const si = (statusIndenizacao || '').toLowerCase();
  if (si === 'pendente') return false;
  if (si && CLOSED_STATUSES.includes(si)) return true;
  return CLOSED_STATUSES.includes(status?.toLowerCase());
}

export function isIndenizado(status: string, statusIndenizacao?: string): boolean {
  return (statusIndenizacao || status || '').toLowerCase() === 'indenizado';
}

export function isNegado(status: string, statusIndenizacao?: string): boolean {
  return (statusIndenizacao || status || '').toLowerCase() === 'negado';
}

function isLast60Days(dateStr: string): boolean {
  const date = new Date(dateStr);
  const now = new Date();
  const cutoff = new Date(now);
  cutoff.setDate(cutoff.getDate() - 60);
  return date >= cutoff;
}

export function useClaimsStats(
  claims: Claim[] = [], 
  assistances: Assistance[] = []
): ClaimsStats {
  return useMemo(() => {
    // Calcular estatísticas dos sinistros
    const sinistrosTotal = claims.length;
    const sinistrosAbertos = claims.filter(claim => isOpen(claim.status, claim.status_indenizacao)).length;
    const sinistrosFinalizados = claims.filter(claim => isClosed(claim.status, claim.status_indenizacao)).length;

    const sinistrosIndenizados = claims.filter(claim => isIndenizado(claim.status, claim.status_indenizacao)).length;
    const sinistrosNegados = claims.filter(claim => isNegado(claim.status, claim.status_indenizacao)).length;

    // Assistência funeral (subtipo específico)
    const funerais = assistances.filter(a => ((a as any).subtipo || '').toLowerCase() === 'funeral');
    const funeralTotal = funerais.length;
    const funeralAbertos = funerais.filter(a => isOpen(a.status, (a as any).status_indenizacao)).length;
    const funeralFinalizados = funerais.filter(a => isClosed(a.status, (a as any).status_indenizacao)).length;

    // Assistências gerais (excluindo funeral, que tem quadro próprio)
    const assistenciasGerais = assistances.filter(a => ((a as any).subtipo || '').toLowerCase() !== 'funeral');
    const assistenciasTotal = assistenciasGerais.length;
    const assistenciasAbertas = assistenciasGerais.filter(assistance => isOpen(assistance.status, (assistance as any).status_indenizacao)).length;
    const assistenciasFinalizadas = assistenciasGerais.filter(assistance => isClosed(assistance.status, (assistance as any).status_indenizacao)).length;


    // Calcular totais gerais
    const totalTickets = sinistrosTotal + assistenciasTotal;
    const totalUltimos60d = [
      ...claims.filter(claim => isLast60Days(claim.created_at)),
      ...assistances.filter(assistance => isLast60Days(assistance.created_at))
    ].length;

    // Financeiro
    const avisado = claims.reduce((sum, c) => sum + (Number(c.valor_estimado) || 0), 0);
    const pago = claims.reduce((sum, c) => sum + (Number(c.valor_pago) || 0), 0);
    const pendente = Math.max(avisado - pago, 0);
    const taxaPagamento = avisado > 0 ? (pago / avisado) * 100 : 0;
    const ticketMedio = sinistrosIndenizados > 0 ? pago / sinistrosIndenizados : 0;

    return {
      totais: {
        tickets: totalTickets,
        ultimos60d: totalUltimos60d
      },
      sinistros: {
        total: sinistrosTotal,
        abertos: sinistrosAbertos,
        finalizados: sinistrosFinalizados,
        indenizados: sinistrosIndenizados,
        negados: sinistrosNegados
      },
      assistencias: {
        total: assistenciasTotal,
        abertos: assistenciasAbertas,
        finalizados: assistenciasFinalizadas
      },
      funeral: {
        total: funeralTotal,
        abertos: funeralAbertos,
        finalizados: funeralFinalizados
      },
      financeiro: {
        avisado,
        pago,
        pendente,
        taxaPagamento,
        ticketMedio
      }
    };

  }, [claims, assistances]);
}