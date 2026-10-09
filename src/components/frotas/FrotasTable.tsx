import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { 
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { 
  Eye, 
  Edit, 
  FileText, 
  MoreVertical,
  Car,
  User,
  Shield,
  Calendar,
  DollarSign,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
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
import { VehicleListMobile } from './VehicleListMobile';
import { VehicleThumbnail } from './VehicleThumbnail';
import { VehicleReviewIndicator } from './VehicleReviewIndicator';
import { VehicleAssignmentIndicator } from './VehicleAssignmentIndicator';
import { VehicleTachographIndicator } from './VehicleTachographIndicator';
import { VehicleDetailsModalNew } from './VehicleDetailsModalNew';
import { FrotasBulkActions } from './FrotasBulkActions';
import { useIsMobile } from '@/hooks/use-mobile';
import { VehicleStatusBadge } from './VehicleStatusBadge';
import { useVehicleTickets } from '@/hooks/useVehicleTickets';
import { FleetIndicatorsProvider } from '@/contexts/FleetIndicatorsContext';
import { VehicleOriginProvider, VehicleOriginBadge } from './VehicleOriginBadge';

interface FrotasTableProps {
  veiculos: FrotaVeiculo[];
  loading: boolean;
  onRefetch: () => void;
  /** Altura máxima da área da tabela. Ex: '60vh' ou 'calc(100vh - 220px)' */
  maxHeight?: string;
  /** Ocultar o header do card (quando usado dentro de outro card) */
  hideHeader?: boolean;
}

interface VehicleActionsProps {
  veiculo: FrotaVeiculo;
  onView: (id: string) => void;
  onEdit: (id: string) => void;
  onDocs: (id: string) => void;
  onViewSinistros?: (id: string) => void;
  ticketCount?: number;
}

function VehicleActions({ veiculo, onView, onEdit, onDocs, onViewSinistros, ticketCount = 0 }: VehicleActionsProps) {
  return (
    <div className="flex items-center justify-end gap-1">
      <Button
        size="sm"
        variant="outline"
        onClick={() => onView(veiculo.id)}
        className="h-8 px-3"
      >
        <Eye className="h-3 w-3" />
        <span className="sr-only">Ver detalhes</span>
      </Button>
      
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            size="sm"
            variant="ghost"
            className="h-8 w-8 p-0"
          >
            <MoreVertical className="h-3 w-3" />
            <span className="sr-only">Mais ações</span>
          </Button>
        </DropdownMenuTrigger>

        <DropdownMenuContent align="end" className="min-w-44">
          <DropdownMenuItem onClick={() => onEdit(veiculo.id)}>
            <Edit className="mr-2 h-4 w-4" /> Editar
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

export function FrotasTable({ veiculos, loading, onRefetch, maxHeight = '60vh', hideHeader = false }: FrotasTableProps) {
  const [selectedVeiculo, setSelectedVeiculo] = useState<FrotaVeiculo | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'view' | 'edit'>('view');
  const [defaultTab, setDefaultTab] = useState('veiculo');
  
  const vehicleIds = veiculos.map(v => v.id);
  const { getTicketCount } = useVehicleTickets(vehicleIds);
  
  // Multiple selection state
  const [selectedVehicles, setSelectedVehicles] = useState<FrotaVeiculo[]>([]);
  
  // Sorting state
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc' | null>(null);
  
  // Preserve scroll position
  const lastEditedVehicleId = useRef<string | null>(null);
  const vehicleRefs = useRef<{ [key: string]: HTMLTableRowElement | null }>({});
  
  // Clear selection when vehicles list changes (e.g., after filter)
  useEffect(() => {
    setSelectedVehicles([]);
  }, [veiculos]);

  // Add event listener for edit mode switching
  useEffect(() => {
    const handleEditEvent = (event: any) => {
      if (event.detail && veiculos.length > 0) {
        const currentVeiculo = veiculos.find(v => v.id === event.detail);
        if (currentVeiculo) {
          handleEdit(event.detail);
        }
      }
    };

    window.addEventListener('editVehicle', handleEditEvent);
    return () => window.removeEventListener('editVehicle', handleEditEvent);
  }, [veiculos]);

  const isMobile = useIsMobile();

  const handleView = (id: string, tab?: string) => {
    const veiculo = veiculos.find(v => v.id === id);
    if (veiculo) {
      setSelectedVeiculo(veiculo);
      setModalMode('view');
      setDefaultTab(tab || 'veiculo');
      setModalOpen(true);
    }
  };

  const handleViewSinistros = (id: string) => {
    handleView(id, 'sinistros');
  };

  const handleEdit = (id: string) => {
    const veiculo = veiculos.find(v => v.id === id);
    if (veiculo) {
      lastEditedVehicleId.current = id;
      setSelectedVeiculo(veiculo);
      setModalMode('edit');
      setModalOpen(true);
    }
  };

  const handleDocs = (id: string) => {
    const veiculo = veiculos.find(v => v.id === id);
    if (veiculo) {
      // TODO: Abrir documentos
      console.log('Ver documentos do veículo:', veiculo);
    }
  };

  // Multiple selection handlers
  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedVehicles([...veiculos]);
    } else {
      setSelectedVehicles([]);
    }
  };

  const handleSelectVehicle = (veiculo: FrotaVeiculo, checked: boolean) => {
    if (checked) {
      setSelectedVehicles(prev => [...prev, veiculo]);
    } else {
      setSelectedVehicles(prev => prev.filter(v => v.id !== veiculo.id));
    }
  };

  const isVehicleSelected = (vehicleId: string) => {
    return selectedVehicles.some(v => v.id === vehicleId);
  };

  const isAllSelected = selectedVehicles.length === veiculos.length && veiculos.length > 0;
  const isPartialSelected = selectedVehicles.length > 0 && selectedVehicles.length < veiculos.length;

  const clearSelection = () => {
    setSelectedVehicles([]);
  };

  const handleBulkUpdateComplete = () => {
    onRefetch();
  };

  const toggleSort = () => {
    if (sortOrder === null) {
      setSortOrder('asc');
    } else if (sortOrder === 'asc') {
      setSortOrder('desc');
    } else {
      setSortOrder(null);
    }
  };

  const sortedVeiculos = React.useMemo(() => {
    if (!sortOrder) return veiculos;
    
    return [...veiculos].sort((a, b) => {
      const placaA = a.placa?.toLowerCase() || '';
      const placaB = b.placa?.toLowerCase() || '';
      
      if (sortOrder === 'asc') {
        return placaA.localeCompare(placaB);
      } else {
        return placaB.localeCompare(placaA);
      }
    });
  }, [veiculos, sortOrder]);

  // Scroll to last edited vehicle after data refresh
  useEffect(() => {
    if (lastEditedVehicleId.current && !modalOpen) {
      const timer = setTimeout(() => {
        const element = vehicleRefs.current[lastEditedVehicleId.current!];
        if (element) {
          element.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        lastEditedVehicleId.current = null;
      }, 300);
      
      return () => clearTimeout(timer);
    }
  }, [veiculos, modalOpen]);

  // Removido - agora usando VehicleStatusBadge component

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
      <Badge className={colors[categoria as keyof typeof colors] || colors.outros}>
        {labels[categoria as keyof typeof labels] || categoria}
      </Badge>
    );
  };

  const getModalidadeBadge = (modalidade?: string) => {
    if (!modalidade) return null;
    
    const colors = {
      financiado: 'bg-blue-100 text-blue-800 border-blue-200',
      avista: 'bg-green-100 text-green-800 border-green-200',
      consorcio: 'bg-orange-100 text-orange-800 border-orange-200',
    };

    const labels = {
      financiado: 'Financiado',
      avista: 'À Vista',
      consorcio: 'Consórcio',
    };

    return (
      <Badge className={colors[modalidade as keyof typeof colors] || 'bg-gray-100 text-gray-800 border-gray-200'}>
        {labels[modalidade as keyof typeof labels] || modalidade}
      </Badge>
    );
  };

  if (loading) {
    if (hideHeader) {
      return (
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="animate-pulse flex space-x-3 p-3 border dark:border-border rounded-lg">
              <div className="rounded-full bg-gray-200 dark:bg-muted h-10 w-10 flex-shrink-0"></div>
              <div className="flex-1 space-y-2">
                <div className="h-4 bg-gray-200 dark:bg-muted rounded w-3/4"></div>
                <div className="h-3 bg-gray-200 dark:bg-muted rounded w-1/2"></div>
              </div>
            </div>
          ))}
        </div>
      );
    }
    
    return (
      <Card className="border-0 dark:border shadow-sm dark:bg-card rounded-xl">
        <CardHeader className="p-3 md:p-4">
          <CardTitle className="flex items-center gap-2 text-base md:text-lg dark:text-foreground">
            <Car className="h-5 w-5" />
            Lista de Veículos
          </CardTitle>
        </CardHeader>
        <CardContent className="p-3 md:p-4">
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="animate-pulse flex space-x-3 p-3 border dark:border-border rounded-lg">
                <div className="rounded-full bg-gray-200 dark:bg-muted h-10 w-10 flex-shrink-0"></div>
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-gray-200 dark:bg-muted rounded w-3/4"></div>
                  <div className="h-3 bg-gray-200 dark:bg-muted rounded w-1/2"></div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (veiculos.length === 0 && !loading) {
    const emptyContent = (
      <div className="text-center py-8 sm:py-12">
        <Car className="mx-auto h-12 w-12 text-gray-400 dark:text-muted-foreground mb-4" />
        <h3 className="text-lg font-semibold text-gray-900 dark:text-foreground mb-2">
          Nenhum veículo encontrado
        </h3>
        <p className="text-gray-500 dark:text-muted-foreground mb-4 text-sm sm:text-base break-words">
          Não há veículos cadastrados ou que correspondam aos filtros aplicados.
        </p>
        <Button onClick={onRefetch} variant="outline" size="sm">
          Recarregar dados
        </Button>
      </div>
    );

    if (hideHeader) {
      return emptyContent;
    }
    
    return (
      <Card className="border-0 dark:border shadow-sm dark:bg-card rounded-xl">
        <CardHeader className="p-3 md:p-4">
          <CardTitle className="flex items-center gap-2 text-base md:text-lg dark:text-foreground">
            <Car className="h-5 w-5" />
            Lista de Veículos
          </CardTitle>
        </CardHeader>
        <CardContent className="p-3 md:p-4">
          {emptyContent}
        </CardContent>
      </Card>
    );
  }

  const tableContent = (
    <VehicleOriginProvider>
    <FleetIndicatorsProvider vehicles={sortedVeiculos.map(v => ({ id: v.id, categoria: v.categoria }))}>
    <div className="space-y-3 md:space-y-4">
        <FrotasBulkActions
          selectedVehicles={selectedVehicles}
          onClearSelection={clearSelection}
          onUpdateComplete={handleBulkUpdateComplete}
          allVehicles={veiculos}
          onSelectVehicles={setSelectedVehicles}
        />
      
      <div
        className="w-full overflow-x-auto max-h-[50vh] md:max-h-[60vh] overflow-y-auto overscroll-contain pr-1 -mr-1"
        tabIndex={0}
        aria-label="Lista de veículos rolável"
      >
        <div className="p-2 md:p-4">
          {isMobile ? (
            // Versão mobile: cards
            <VehicleListMobile
              veiculos={sortedVeiculos}
              onView={handleView}
              onEdit={handleEdit}
              onDocs={handleDocs}
              onViewSinistros={handleViewSinistros}
              getTicketCount={getTicketCount}
              selectedVehicles={selectedVehicles}
              onSelectVehicle={handleSelectVehicle}
            />
          ) : (
            // Versão desktop: tabela
            <div className="w-full overflow-x-auto">
              <Table className="min-w-[800px] w-full">
                <TableHeader className="sticky top-0 bg-background z-10 shadow-sm">
                  <TableRow>
                    <TableHead className="w-12 bg-background" scope="col">
                      <Checkbox
                        checked={isAllSelected}
                        onCheckedChange={handleSelectAll}
                        aria-label="Selecionar todos os veículos"
                        {...(isPartialSelected && { 'data-state': 'indeterminate' })}
                      />
                    </TableHead>
                    <TableHead className="min-w-[200px] bg-background" scope="col">Veículo</TableHead>
                    <TableHead className="min-w-[120px] bg-background" scope="col">
                      <Button
                        variant="ghost"
                        onClick={toggleSort}
                        className="h-8 px-2 -ml-2 hover:bg-muted"
                      >
                        <span>Placa</span>
                        {sortOrder === null && <ArrowUpDown className="ml-2 h-4 w-4" />}
                        {sortOrder === 'asc' && <ArrowUp className="ml-2 h-4 w-4" />}
                        {sortOrder === 'desc' && <ArrowDown className="ml-2 h-4 w-4" />}
                      </Button>
                    </TableHead>
                    <TableHead className="min-w-[100px] bg-background" scope="col">Origem</TableHead>
                    <TableHead className="min-w-[150px] bg-background" scope="col">Proprietário</TableHead>
                    <TableHead className="min-w-[120px] bg-background" scope="col">Status Seguro</TableHead>
                     <TableHead className="w-[120px] min-w-[120px] bg-background text-right sticky right-0 bg-background border-l shadow-sm" scope="col">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody className="[&_tr:hover]:bg-muted/50">
                  {sortedVeiculos.map((veiculo) => {
                    const responsavel = veiculo.responsaveis?.[0];
                    const isSelected = isVehicleSelected(veiculo.id);

                    return (
                      <TableRow 
                        key={veiculo.id} 
                        className={`hover:bg-muted/50 ${isSelected ? 'bg-blue-50' : ''}`}
                        ref={(el) => { vehicleRefs.current[veiculo.id] = el; }}
                      >
                        <TableCell className="bg-background">
                          <Checkbox
                            checked={isSelected}
                            onCheckedChange={(checked) => handleSelectVehicle(veiculo, checked as boolean)}
                            aria-label={`Selecionar ${veiculo.placa}`}
                          />
                        </TableCell>
                        <TableCell className="bg-background">
                          <div className="flex items-center gap-3">
                            <VehicleThumbnail categoria={veiculo.categoria} />
                            <div className="min-w-0 space-y-1">
                            <div className="font-medium text-foreground">
                              {veiculo.marca} {veiculo.modelo}
                            </div>
                            {veiculo.ano_modelo && (
                              <div className="text-sm text-muted-foreground">
                                {veiculo.ano_modelo}
                              </div>
                            )}
                            <div className="flex items-center gap-1.5">
                              {getCategoriaBadge(veiculo.categoria)}
                              <VehicleReviewIndicator vehicleId={veiculo.id} />
                              <VehicleTachographIndicator vehicleId={veiculo.id} categoria={veiculo.categoria} />
                              <VehicleAssignmentIndicator
                                hasAssignmentInfo={veiculo.has_assignment_info}
                                responsibleName={veiculo.current_responsible_name}
                                worksiteName={veiculo.current_worksite_name}
                                worksiteStartDate={veiculo.current_worksite_start_date}
                              />
                            </div>
                            </div>
                          </div>
                        </TableCell>
                        
                        <TableCell className="bg-background">
                          <div className="font-mono font-medium">
                            {veiculo.placa}
                          </div>
                          {veiculo.uf_emplacamento && (
                            <div className="text-sm text-muted-foreground">
                              {veiculo.uf_emplacamento}
                            </div>
                          )}
                        </TableCell>

                        <TableCell className="bg-background">
                          <VehicleOriginBadge vehicleId={veiculo.id} />
                        </TableCell>

                        <TableCell className="bg-background">
                          <div className="space-y-1">
                            {veiculo.proprietario_nome && (
                              <div className="font-medium text-foreground">
                                {veiculo.proprietario_nome}
                              </div>
                            )}
                            {veiculo.proprietario_doc && (
                              <div className="text-sm text-muted-foreground font-mono">
                                {veiculo.proprietario_doc}
                              </div>
                            )}
                            {veiculo.proprietario_tipo && (
                              <Badge variant="outline" className="text-xs">
                                {veiculo.proprietario_tipo === 'pj' ? 'PJ' : 'PF'}
                              </Badge>
                            )}
                          </div>
                        </TableCell>

                        <TableCell className="bg-background">
                          <VehicleStatusBadge 
                            status={veiculo.status_seguro} 
                            vehicleId={veiculo.id}
                          />
                        </TableCell>

                        <TableCell className="w-[120px] min-w-[120px] text-right sticky right-0 bg-background border-l">
                          <VehicleActions
                            veiculo={veiculo}
                            onView={handleView}
                            onEdit={handleEdit}
                            onDocs={handleDocs}
                            onViewSinistros={handleViewSinistros}
                            ticketCount={getTicketCount(veiculo.id)}
                          />
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </div>
      </div>
    </div>
    </FleetIndicatorsProvider>
    </VehicleOriginProvider>
  );

  if (hideHeader) {
    return (
      <>
        {tableContent}
        <VehicleDetailsModalNew 
          veiculo={selectedVeiculo}
          open={modalOpen}
          onOpenChange={setModalOpen}
          mode={modalMode}
          defaultTab={defaultTab}
          onSave={(updatedVeiculo) => {
            // Update the selected vehicle data to reflect changes immediately
            setSelectedVeiculo(updatedVeiculo);
          }}
        />
      </>
    );
  }

  return (
    <>
      <Card className="border-0 shadow-sm rounded-xl">
        <CardHeader className="p-3 md:p-4 border-b">
          <CardTitle className="flex items-center gap-2 text-base md:text-lg">
            <Car className="h-4 w-4 md:h-5 md:w-5" />
            Lista de Veículos ({veiculos.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {tableContent}
        </CardContent>
      </Card>

      {/* Modal de detalhes */}
      <VehicleDetailsModalNew 
        veiculo={selectedVeiculo}
        open={modalOpen}
        onOpenChange={setModalOpen}
        mode={modalMode}
        defaultTab={defaultTab}
        onSave={(updatedVeiculo) => {
          // Update the selected vehicle data to reflect changes immediately
          setSelectedVeiculo(updatedVeiculo);
        }}
      />
    </>
  );
}