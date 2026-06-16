import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface InsuranceApprovalRequest {
  id: string;
  empresa_id: string;
  veiculo_id: string;
  requested_by: string;
  current_status: string;
  requested_status: string;
  motivo?: string;
  status: 'pending' | 'approved' | 'rejected';
  decided_by?: string;
  decision_note?: string;
  created_at: string;
  decided_at?: string;
  frota_veiculos?: {
    placa: string;
    marca: string;
    modelo: string;
  };
  empresas?: {
    nome: string;
  };
  profiles?: {
    display_name: string;
  };
}

const QUERY_KEY = ['insurance-approval-requests'] as const;

async function fetchApprovalRequests(): Promise<InsuranceApprovalRequest[]> {
  const { data, error } = await supabase
    .from('insurance_approval_requests')
    .select(`
      *,
      frota_veiculos(placa, marca, modelo),
      empresas(nome)
    `)
    .order('created_at', { ascending: false })
    .limit(500);

  if (error) {
    console.warn('Solicitações query:', error.message);
    return [];
  }
  return (data || []) as InsuranceApprovalRequest[];
}

// Module-level flag so we only subscribe to realtime once across the whole app,
// no matter how many components consume this hook (e.g. one badge per row).
let realtimeSubscribed = false;

export function useInsuranceApprovals() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: requests = [], isLoading: loading, refetch } = useQuery({
    queryKey: QUERY_KEY,
    queryFn: fetchApprovalRequests,
    staleTime: 60_000,
    gcTime: 5 * 60_000,
    refetchOnWindowFocus: false,
  });

  useEffect(() => {
    if (realtimeSubscribed) return;
    realtimeSubscribed = true;

    const channel = supabase
      .channel('insurance-approvals')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'insurance_approval_requests' },
        () => {
          queryClient.invalidateQueries({ queryKey: QUERY_KEY });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
      realtimeSubscribed = false;
    };
  }, [queryClient]);

  const loadRequests = async () => {
    await refetch();
  };

  const createRequest = async (params: {
    veiculo_id: string;
    empresa_id: string;
    current_status: string;
    requested_status: string;
    motivo?: string;
    silent?: boolean;
  }) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Usuário não autenticado');

      const { error } = await supabase
        .from('insurance_approval_requests')
        .insert({
          veiculo_id: params.veiculo_id,
          empresa_id: params.empresa_id,
          current_status: params.current_status,
          requested_status: params.requested_status,
          motivo: params.motivo,
          requested_by: user.id,
        });

      if (error) throw error;

      if (!params.silent) {
        toast({
          title: 'Solicitação enviada',
          description: 'Sua solicitação foi enviada para aprovação do administrador.',
        });
      }

      await queryClient.invalidateQueries({ queryKey: QUERY_KEY });
      return true;
    } catch (error) {
      console.error('Erro ao criar solicitação:', error);
      if (!params.silent) {
        toast({
          title: 'Erro',
          description: 'Não foi possível criar a solicitação.',
          variant: 'destructive',
        });
      }
      return false;
    }
  };

  const approveRequest = async (requestId: string, decisionNote?: string) => {
    try {
      const { error } = await supabase.rpc('approve_insurance_request', {
        p_request_id: requestId,
        p_decision_note: decisionNote,
      });

      if (error) throw error;

      toast({
        title: 'Solicitação aprovada',
        description: 'O status do veículo foi atualizado com sucesso.',
      });

      await queryClient.invalidateQueries({ queryKey: QUERY_KEY });
      return true;
    } catch (error) {
      console.error('Erro ao aprovar solicitação:', error);
      toast({
        title: 'Erro',
        description: error instanceof Error ? error.message : 'Não foi possível aprovar a solicitação.',
        variant: 'destructive',
      });
      return false;
    }
  };

  const rejectRequest = async (requestId: string, decisionNote?: string) => {
    try {
      const { error } = await supabase.rpc('reject_insurance_request', {
        p_request_id: requestId,
        p_decision_note: decisionNote,
      });

      if (error) throw error;

      toast({
        title: 'Solicitação rejeitada',
        description: 'A solicitação foi rejeitada.',
      });

      await queryClient.invalidateQueries({ queryKey: QUERY_KEY });
      return true;
    } catch (error) {
      console.error('Erro ao rejeitar solicitação:', error);
      toast({
        title: 'Erro',
        description: error instanceof Error ? error.message : 'Não foi possível rejeitar a solicitação.',
        variant: 'destructive',
      });
      return false;
    }
  };

  return {
    requests,
    loading,
    createRequest,
    approveRequest,
    rejectRequest,
    refreshRequests: loadRequests,
  };
}
