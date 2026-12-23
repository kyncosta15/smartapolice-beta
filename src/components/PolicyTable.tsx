
import { useState } from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Eye, Edit, Trash2 } from 'lucide-react';
import { PolicyEditModal } from './PolicyEditModal';
import { renderValueAsString } from '@/utils/renderValue';
import { toText } from '@/lib/policies';

interface PolicyTableProps {
  searchTerm: string;
  filterType: string;
  onPolicySelect: (policy: any) => void;
  extractedPolicies: any[];
  onPolicyUpdate: (updatedPolicy: any) => void;
  onPolicyDelete: (policyId: string) => void;
}

export const PolicyTable = ({ 
  searchTerm, 
  filterType, 
  onPolicySelect, 
  extractedPolicies,
  onPolicyUpdate,
  onPolicyDelete
}: PolicyTableProps) => {
  const [editingPolicy, setEditingPolicy] = useState(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  const mockPolicies = [
    {
      id: '1',
      name: 'Seguro Auto Civic',
      type: 'auto',
      insurer: 'Porto Seguro',
      premium: 14400,
      monthlyAmount: 1200,
      status: 'active',
      startDate: '2024-01-15',
      endDate: '2025-01-15',
      policyNumber: 'PS-2024-001234',
      category: 'Veicular',
      entity: 'Pessoa Física',
      coverage: ['Cobertura Compreensiva', 'Responsabilidade Civil'],
      paymentForm: 'Mensal',
      installments: 12,
      deductible: 2500,
      limits: 'R$ 150.000 por sinistro'
    },
    {
      id: '2',
      name: 'Seguro Residencial Plus',
      type: 'patrimonial',
      insurer: 'Mapfre',
      premium: 10206,
      monthlyAmount: 850.50,
      status: 'expiring',
      startDate: '2023-08-20',
      endDate: '2024-08-20',
      policyNumber: 'MF-2023-005678',
      category: 'Imóvel',
      entity: 'Pessoa Física',
      coverage: ['Incêndio', 'Roubo', 'Danos Elétricos'],
      paymentForm: 'Mensal',
      installments: 12,
      deductible: 1500,
      limits: 'R$ 200.000 por sinistro'
    }
  ];

  const allPolicies = [...mockPolicies, ...extractedPolicies];

  const filteredPolicies = allPolicies.filter(policy => {
    const matchesSearch = policy.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         policy.insurer.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = filterType === 'all' || policy.type === filterType;
    return matchesSearch && matchesFilter;
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active':
        return <Badge className="bg-ok-bg text-ok border-ok/30 hover:bg-ok-bg">Ativa</Badge>;
      case 'expiring':
        return <Badge className="bg-warn-bg text-warn border-warn/30 hover:bg-warn-bg">Vencendo</Badge>;
      case 'expired':
        return <Badge className="bg-bad-bg text-bad border-bad/30 hover:bg-bad-bg">Vencida</Badge>;
      case 'under_review':
        return <Badge className="bg-soft text-primary border-primary/30 hover:bg-soft">Em Análise</Badge>;
      default:
        return <Badge variant="secondary">Desconhecido</Badge>;
    }
  };

  const handleEdit = (policy: any) => {
    setEditingPolicy(policy);
    setIsEditModalOpen(true);
  };

  const handleSaveEdit = (updatedPolicy: any) => {
    onPolicyUpdate(updatedPolicy);
    setIsEditModalOpen(false);
    setEditingPolicy(null);
  };

  return (
    <>
      <div className="bg-card rounded-xl shadow-sm border border-border overflow-hidden">
        <div className="px-6 py-4 border-b border-border">
          <h3 className="text-lg font-semibold text-foreground">Apólices Cadastradas</h3>
          <p className="text-sm text-muted-foreground mt-1">Gerencie todas as suas apólices</p>
        </div>
        
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="border-border">
                <TableHead className="font-semibold text-foreground">Apólice</TableHead>
                <TableHead className="font-semibold text-foreground">Seguradora</TableHead>
                <TableHead className="font-semibold text-foreground">Tipo</TableHead>
                <TableHead className="font-semibold text-foreground">Valor Mensal</TableHead>
                <TableHead className="font-semibold text-foreground">Status</TableHead>
                <TableHead className="font-semibold text-foreground">Vigência</TableHead>
                <TableHead className="font-semibold text-foreground text-center">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredPolicies.map((policy) => (
                <TableRow key={policy.id} className="hover:bg-gray-50/50 transition-colors">
                  <TableCell>
                     <div>
                        <p className="font-medium text-foreground">{toText(policy.name)}</p>
                        <p className="text-sm text-muted-foreground">{toText(policy.policyNumber)}</p>
                     </div>
                   </TableCell>
                   <TableCell className="text-foreground">{toText(policy.insurer)}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className="bg-soft text-primary border-primary/30">
                      {policy.type === 'auto' ? 'Auto' : 
                       policy.type === 'vida' ? 'Vida' : 
                       policy.type === 'saude' ? 'Saúde' : 
                       policy.type === 'empresarial' ? 'Empresarial' :
                       policy.type === 'patrimonial' ? 'Patrimonial' : 'Outros'}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <span className="font-semibold text-foreground">
                      R$ {policy.monthlyAmount?.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </span>
                  </TableCell>
                  <TableCell>{getStatusBadge(policy.status)}</TableCell>
                  <TableCell>
                    <div className="text-sm">
                      <p className="text-foreground">{new Date(policy.startDate).toLocaleDateString('pt-BR')}</p>
                      <p className="text-muted-foreground">até {new Date(policy.endDate).toLocaleDateString('pt-BR')}</p>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center justify-center space-x-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onPolicySelect(policy)}
                        className="hover:bg-soft hover:text-primary h-8 w-8 p-0"
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEdit(policy)}
                        className="hover:bg-ok-bg hover:text-ok h-8 w-8 p-0"
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onPolicyDelete(policy.id)}
                        className="hover:bg-bad-bg hover:text-bad h-8 w-8 p-0"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>

      <PolicyEditModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        policy={editingPolicy}
        onSave={handleSaveEdit}
      />
    </>
  );
};
