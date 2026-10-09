import React from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { 
  Eye, 
  Edit, 
  FileText, 
  MoreVertical,
  Car,
  AlertTriangle
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
  DropdownMenuItem,
} from '@/components/ui/dropdown-menu';
import { FrotaVeiculo } from '@/hooks/useFrotasData';
import { formatCurrency } from '@/utils/currencyFormatter';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { VehicleStatusBadge } from './VehicleStatusBadge';
import { VehicleTachographIndicator } from './VehicleTachographIndicator';
import { VehicleThumbnail } from './VehicleThumbnail';

interface VehicleListMobileProps {
  veiculos: FrotaVeiculo[];
  onView: (id: string) => void;
  onEdit: (id: string) => void;
  onDocs: (id: string) => void;
  onViewSinistros?: (id: string) => void;
  getTicketCount?: (id: string) => number;
  selectedVehicles: FrotaVeiculo[];
  onSelectVehicle: (veiculo: FrotaVeiculo, checked: boolean) => void;
}

interface VehicleCardProps {
  veiculo: FrotaVeiculo;
  onView: (id: string) => void;
  onEdit: (id: string) => void;
  onDocs: (id: string) => void;
  onViewSinistros?: (id: string) => void;
  getTicketCount?: (id: string) => number;
  selectedVehicles: FrotaVeiculo[];
  onSelectVehicle: (veiculo: FrotaVeiculo, checked: boolean) => void;
}

function VehicleCard({ veiculo, onView, onEdit, onDocs, onViewSinistros, getTicketCount, selectedVehicles, onSelectVehicle }: VehicleCardProps) {
  const ticketCount = getTicketCount ? getTicketCount(veiculo.id) : 0;

  const getCategoriaBadge = (categoria?: string) => {
    if (!categoria) return null;
    
    const colors = {
      passeio: 'bg-blue-100 text-blue-800 border-blue-200',
      utilitario: 'bg-purple-100 text-purple-800 border-purple-200',
      caminhao: 'bg-orange-100 text-orange-800 border-orange-200',
      moto: 'bg-green-100 text-green-800 border-green-200',
      Lanchas: 'bg-cyan-100 text-cyan-800 border-cyan-200',
      outros: 'bg-gray-100 text-gray-800 border-gray-200',
    };

    const labels = {
      passeio: 'Passeio',
      utilitario: 'Utilitário',
      caminhao: 'Caminhão',
      moto: 'Moto',
      Lanchas: 'Lanchas',
      outros: 'Outros',
    };

    return (
      <Badge className={`${colors[categoria as keyof typeof colors] || colors.outros} text-xs`}>
        {labels[categoria as keyof typeof labels] || categoria}
      </Badge>
    );
  };

  const getEmplacamentoStatus = (dataVencimento?: string) => {
    if (!dataVencimento) return { text: 'Não definido', color: 'text-gray-500' };
    
    const vencimento = new Date(dataVencimento);
    const hoje = new Date();
    const diffDays = Math.ceil((vencimento.getTime() - hoje.getTime()) / (1000 * 3600 * 24));
    
    if (diffDays < 0) {
      return { text: 'Vencido', color: 'text-red-600' };
    } else if (diffDays <= 30) {
      return { text: `${diffDays}d`, color: 'text-yellow-600' };
    } else {
      return { text: format(vencimento, 'dd/MM/yyyy', { locale: ptBR }), color: 'text-green-600' };
    }
  };

  const emplacamentoStatus = getEmplacamentoStatus(veiculo.data_venc_emplacamento);
  const responsavel = veiculo.responsaveis?.[0];
  const isSelected = selectedVehicles.some(v => v.id === veiculo.id);

  return (
    <Card className={`p-3 border border-gray-200 rounded-lg ${isSelected ? 'bg-blue-50 border-blue-200' : ''}`}>
      <div className="grid grid-cols-[auto_1fr_auto] gap-3 items-start">
        {/* Checkbox */}
        <div className="pt-1">
          <Checkbox
            checked={isSelected}
            onCheckedChange={(checked) => onSelectVehicle(veiculo, checked as boolean)}
            aria-label={`Selecionar ${veiculo.placa}`}
          />
        </div>

        {/* Conteúdo principal */}
        <div className="min-w-0 space-y-2">
          {/* Título e marca */}
          <div className="flex items-center gap-3">
            <VehicleThumbnail categoria={veiculo.categoria} />
            <div className="min-w-0">
            <h3 className="font-medium text-foreground text-sm truncate">
              {veiculo.marca} {veiculo.modelo}
            </h3>
            {veiculo.ano_modelo && (
              <p className="text-xs text-muted-foreground">
                {veiculo.ano_modelo}
              </p>
            )}
            </div>
          </div>

          {/* Badges e placa */}
          <div className="flex flex-wrap items-center gap-2">
            {getCategoriaBadge(veiculo.categoria)}
            <VehicleStatusBadge 
              status={veiculo.status_seguro} 
              vehicleId={veiculo.id}
            />
            <VehicleTachographIndicator vehicleId={veiculo.id} categoria={veiculo.categoria} />
            <span className="font-mono text-xs bg-gray-100 px-2 py-1 rounded tracking-wide">
              {veiculo.placa}
            </span>
          </div>

          {/* Informações do proprietário */}
          {veiculo.proprietario_nome && (
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground">
                <span className="font-medium">Proprietário:</span> {veiculo.proprietario_nome}
              </p>
              {veiculo.proprietario_doc && (
                <p className="text-xs text-muted-foreground font-mono">
                  {veiculo.proprietario_doc}
                </p>
              )}
            </div>
          )}

          {/* Status do emplacamento */}
          <div className="space-y-1">
            <p className="text-xs">
              <span className={`font-medium ${emplacamentoStatus.color}`}>{emplacamentoStatus.text}</span>
              {veiculo.uf_emplacamento && (
                <span className="text-muted-foreground ml-2">({veiculo.uf_emplacamento})</span>
              )}
            </p>
          </div>

          {/* Valores financeiros */}
          <div className="flex flex-wrap gap-4 text-xs">
            {veiculo.preco_fipe && (
              <div>
                <span className="text-muted-foreground">FIPE:</span>{' '}
                <span className="font-medium text-green-600">
                  {formatCurrency(veiculo.preco_fipe)}
                </span>
              </div>
            )}
            {veiculo.preco_nf && (
              <div>
                <span className="text-muted-foreground">NF:</span>{' '}
                <span className="font-medium">
                  {formatCurrency(veiculo.preco_nf)}
                </span>
              </div>
            )}
          </div>

          {/* Responsável */}
          {responsavel && (
            <div>
              <p className="text-xs text-muted-foreground">
                <span className="font-medium">Responsável:</span> {responsavel.nome}
              </p>
              {responsavel.telefone && (
                <p className="text-xs text-muted-foreground">
                  {responsavel.telefone}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Ações */}
        <div className="flex flex-col gap-1 pt-1">
          <Button
            size="sm"
            variant="outline"
            className="h-8 w-8 p-0"
            onClick={() => onView(veiculo.id)}
            aria-label="Ver detalhes"
          >
            <Eye className="h-3 w-3" />
          </Button>

          {ticketCount > 0 && onViewSinistros && (
            <Button
              size="sm"
              variant="outline"
              className="h-8 w-8 p-0 relative bg-red-50 border-red-300 hover:bg-red-100"
              onClick={() => onViewSinistros(veiculo.id)}
              aria-label="Ver sinistros"
            >
              <AlertTriangle className="h-3 w-3 text-red-600" />
              <span className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-red-600 text-white text-[10px] flex items-center justify-center font-medium">
                {ticketCount}
              </span>
            </Button>
          )}
          
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                size="sm"
                variant="ghost"
                className="h-8 w-8 p-0"
                aria-label="Mais ações"
              >
                <MoreVertical className="h-3 w-3" />
              </Button>
            </DropdownMenuTrigger>

            <DropdownMenuContent align="end" className="min-w-44">
              <DropdownMenuItem onClick={() => onEdit(veiculo.id)}>
                <Edit className="mr-2 h-4 w-4" /> Editar
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onDocs(veiculo.id)}>
                <FileText className="mr-2 h-4 w-4" /> Documentos
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </Card>
  );
}

export function VehicleListMobile({ veiculos, onView, onEdit, onDocs, onViewSinistros, getTicketCount, selectedVehicles, onSelectVehicle }: VehicleListMobileProps) {
  if (veiculos.length === 0) {
    return (
      <div className="text-center py-8">
        <Car className="mx-auto h-12 w-12 text-gray-400 mb-4" />
        <h3 className="text-lg font-semibold text-gray-900 mb-2">
          Nenhum veículo encontrado
        </h3>
        <p className="text-gray-500">
          Não há veículos cadastrados ou que correspondam aos filtros aplicados.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {veiculos.map((veiculo) => (
        <VehicleCard
          key={veiculo.id}
          veiculo={veiculo}
          onView={onView}
          onEdit={onEdit}
          onDocs={onDocs}
          onViewSinistros={onViewSinistros}
          getTicketCount={getTicketCount}
          selectedVehicles={selectedVehicles}
          onSelectVehicle={onSelectVehicle}
        />
      ))}
    </div>
  );
}