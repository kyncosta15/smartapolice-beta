
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Clock } from 'lucide-react';
import { formatCurrency } from '@/utils/currencyFormatter';

interface ExtendedInstallment {
  numero: number;
  valor: number;
  data: string;
  status: 'pendente'; // Removido 'paga'
  policyName: string;
  policyType: string;
  insurer: string;
}

interface UpcomingInstallmentsListProps {
  upcomingInstallments: ExtendedInstallment[];
}

export function UpcomingInstallmentsList({ upcomingInstallments }: UpcomingInstallmentsListProps) {
  if (upcomingInstallments.length === 0) {
    return null;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center">
          <Clock className="h-5 w-5 mr-2 text-primary" />
          Próximas Parcelas
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {upcomingInstallments
            .sort((a, b) => new Date(a.data).getTime() - new Date(b.data).getTime())
            .slice(0, 8)
            .map((installment, index) => (
            <div key={`upcoming-${index}`} 
                 className="flex items-center justify-between p-3 bg-soft rounded-lg">
              <div className="flex-1">
                <p className="font-medium text-sm">Parcela {installment.numero || 'N/A'}</p>
                <p className="text-xs text-muted-foreground">
                  {installment.policyName} • {installment.insurer}
                </p>
              </div>
              <div className="text-right">
                <p className="font-semibold text-primary">
                  {formatCurrency(installment.valor)}
                </p>
                <p className="text-xs text-muted-foreground">
                  {new Date(installment.data).toLocaleDateString('pt-BR')}
                </p>
              </div>
            </div>
          ))}
        </div>
        {upcomingInstallments.length > 8 && (
          <p className="text-sm text-muted-foreground mt-3 text-center">
            +{upcomingInstallments.length - 8} parcelas adicionais
          </p>
        )}
      </CardContent>
    </Card>
  );
}
