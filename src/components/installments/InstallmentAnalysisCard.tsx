
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Calendar, Clock, AlertTriangle } from 'lucide-react';
import { formatCurrency } from '@/utils/currencyFormatter';

interface InstallmentAnalysisCardProps {
  policyName: string;
  overdueCount: number;
  upcomingCount: number;
  nextDueDate: string | null;
  monthlyAmount: number;
}

export function InstallmentAnalysisCard({ 
  policyName, 
  overdueCount, 
  upcomingCount, 
  nextDueDate, 
  monthlyAmount 
}: InstallmentAnalysisCardProps) {
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('pt-BR');
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span className="text-base">{policyName}</span>
          <Badge variant="outline" className="text-xs">
            {formatCurrency(monthlyAmount)}/mês
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Parcelas Vencidas */}
          <div className="flex items-center space-x-3 p-3 bg-bad-bg rounded-lg">
            <AlertTriangle className="h-5 w-5 text-bad" />
            <div>
              <p className="text-sm font-medium text-bad">Vencidas</p>
              <p className="text-lg font-bold text-bad">{overdueCount}</p>
            </div>
          </div>

          {/* Parcelas a Vencer */}
          <div className="flex items-center space-x-3 p-3 bg-soft rounded-lg">
            <Clock className="h-5 w-5 text-primary" />
            <div>
              <p className="text-sm font-medium text-primary">A Vencer</p>
              <p className="text-lg font-bold text-primary">{upcomingCount}</p>
            </div>
          </div>

          {/* Próximo Vencimento */}
          <div className="flex items-center space-x-3 p-3 bg-ok-bg rounded-lg">
            <Calendar className="h-5 w-5 text-ok" />
            <div>
              <p className="text-sm font-medium text-ok">Próximo</p>
              <p className="text-sm font-bold text-ok">
                {nextDueDate ? formatDate(nextDueDate) : 'N/A'}
              </p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
