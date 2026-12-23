
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { FileText, Calendar, DollarSign, Clock } from 'lucide-react';
import { PolicyData } from './chartData';
import { Badge } from '@/components/ui/badge';
import { useIsMobile } from '@/hooks/use-mobile';
import { renderValueAsString } from '@/utils/renderValue';

interface RecentPoliciesChartProps {
  policies: PolicyData[];
}

export const RecentPoliciesChart = ({ policies }: RecentPoliciesChartProps) => {
  const isMobile = useIsMobile();

  // Filtrar apólices dos últimos 30 dias
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const recentPolicies = policies
    .filter(policy => {
      if (!policy.extractedAt) return false;
      const extractedDate = new Date(policy.extractedAt);
      return extractedDate >= thirtyDaysAgo;
    })
    .sort((a, b) => new Date(b.extractedAt).getTime() - new Date(a.extractedAt).getTime())
    .slice(0, 15); // Mostrar mais apólices para o PDF

  const formatCurrency = (value: number) => {
    // SEMPRE mostrar valor completo com casas decimais no mobile e desktop
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(value);
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return '';
    // Se vier como YYYY-MM-DD (data de calendário), não usar Date() pra evitar shift de timezone
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
      const [y, m, d] = dateString.split('-');
      return `${d}/${m}/${y}`;
    }
    return new Date(dateString).toLocaleDateString('pt-BR');
  };

  const parseCalendarDateLocal = (value: string) => {
    if (!value) return new Date('');
    const clean = String(value).split('T')[0];
    const [y, m, d] = clean.split('-').map(Number);
    if (y && m && d) return new Date(y, m - 1, d);
    return new Date(value);
  };

  const getDaysUntilExpiration = (endDate: string) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const expiration = parseCalendarDateLocal(endDate);
    expiration.setHours(0, 0, 0, 0);
    const diffTime = expiration.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  const getExpirationBadge = (endDate: string) => {
    const days = getDaysUntilExpiration(endDate);
    
    if (days < 0) {
      return <Badge variant="destructive">Vencida</Badge>;
    } else if (days <= 30) {
      return <Badge variant="secondary" className="bg-warn-bg text-warn">Vencendo</Badge>;
    } else {
      return <Badge variant="default" className="bg-ok-bg text-ok">Vigente</Badge>;
    }
  };

  return (
    <div className="w-full">
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center gap-2 text-lg font-semibold text-foreground">
          <FileText className="h-5 w-5 text-primary" />
          Novas Apólices (Últimos 30 dias)
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          {recentPolicies.length} apólices inseridas recentemente
        </p>
      </CardHeader>

      <CardContent className="pt-0">
        {recentPolicies.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-muted-foreground bg-background rounded-lg">
            <FileText className="h-8 w-8 mb-2 opacity-50" />
            <p className="text-center text-sm">
              Nenhuma apólice foi inserida nos últimos 30 dias
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {recentPolicies.map((policy, index) => (
              <Card key={policy.id || index} className="border border-border shadow-sm hover:shadow-md transition-shadow">
                <CardContent className="p-4">
                  <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                    {/* Nome da Apólice */}
                    <div className="flex-1">
                      <h4 className="font-medium text-foreground mb-1">
                        {policy.name || `Apólice ${policy.policyNumber || 'S/N'}`}
                      </h4>
                      <p className="text-sm text-muted-foreground">
                        {renderValueAsString(policy.insurer) || 'Seguradora não informada'}
                      </p>
                    </div>

                    {/* Informações principais */}
                    <div className={`grid ${isMobile ? 'grid-cols-2 gap-3' : 'grid-cols-2 md:grid-cols-4 gap-4 md:gap-6'}`}>
                      {/* Data de Inserção - ÍCONE ALTERADO */}
                      <div className="text-center">
                        <div className="flex items-center justify-center gap-1 mb-1">
                          <Calendar className="h-4 w-4 text-muted-foreground" />
                          <span className="text-xs text-muted-foreground">Inserida</span>
                        </div>
                        <p className="text-sm font-medium text-foreground">
                          {formatDate(policy.extractedAt)}
                        </p>
                      </div>

                      {/* Valor - ÍCONE ALTERADO */}
                      <div className="text-center">
                        <div className="flex items-center justify-center gap-1 mb-1">
                          <DollarSign className="h-4 w-4 text-muted-foreground" />
                          <span className="text-xs text-muted-foreground">Valor</span>
                        </div>
                        <p className={`text-sm font-medium text-ok ${isMobile ? 'break-words' : ''}`}>
                          {formatCurrency(policy.monthlyAmount || policy.premium || 0)}
                        </p>
                      </div>

                      {/* Data de Vencimento - ÍCONE ALTERADO */}
                      <div className="text-center">
                        <div className="flex items-center justify-center gap-1 mb-1">
                          <Clock className="h-4 w-4 text-muted-foreground" />
                          <span className="text-xs text-muted-foreground">Vencimento</span>
                        </div>
                        <p className="text-sm font-medium text-foreground">
                          {policy.endDate ? formatDate(policy.endDate) : 'N/A'}
                        </p>
                      </div>

                      {/* Status */}
                      <div className="text-center">
                        <div className="flex items-center justify-center gap-1 mb-1">
                          <span className="text-xs text-muted-foreground">Status</span>
                        </div>
                        {policy.endDate ? getExpirationBadge(policy.endDate) : (
                          <Badge variant="secondary">Sem data</Badge>
                        )}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </CardContent>
    </div>
  );
};
