import { Badge } from '@/components/ui/badge';
import { Clock } from 'lucide-react';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { useInsuranceApprovals } from '@/hooks/useInsuranceApprovals';
import { useMemo } from 'react';

interface VehicleStatusBadgeProps {
  status: string;
  vehicleId: string;
}

export function VehicleStatusBadge({ status, vehicleId }: VehicleStatusBadgeProps) {
  const { requests } = useInsuranceApprovals();
  
  // Verificar se há solicitação pendente para este veículo
  const pendingRequest = useMemo(() => {
    return requests.find(
      r => r.veiculo_id === vehicleId && r.status === 'pending'
    );
  }, [requests, vehicleId]);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'segurado':
        return <Badge className="bg-ok-bg text-ok border-ok/30">Segurado</Badge>;
      case 'sem_seguro':
        return <Badge className="bg-bad-bg text-bad border-bad/30">Sem Seguro</Badge>;
      case 'cotacao':
        return <Badge className="bg-warn-bg text-warn border-warn/30">Em Cotação</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  if (pendingRequest) {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="inline-flex items-center gap-1.5">
              {getStatusBadge(status)}
              <Badge className="bg-warn-bg text-warn border-warn/30 px-1.5">
                <Clock className="h-3 w-3" />
              </Badge>
            </div>
          </TooltipTrigger>
          <TooltipContent>
            <p>Pendente aprovação ADM</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }

  return getStatusBadge(status);
}
