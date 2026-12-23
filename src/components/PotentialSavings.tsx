
import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { 
  TrendingDown, 
  DollarSign, 
  AlertTriangle, 
  CheckCircle, 
  Target,
  PieChart,
  BarChart3,
  FileText
} from 'lucide-react';
import { SavingsCalculator, SavingsBreakdown, SavingsRecommendation } from '@/utils/savingsCalculator';
import { PieChart as RechartsPieChart, Pie, Cell, ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';

interface PotentialSavingsProps {
  policies: any[];
}

export function PotentialSavings({ policies }: PotentialSavingsProps) {
  const [savingsData, setSavingsData] = useState<{
    breakdown: SavingsBreakdown;
    recommendations: SavingsRecommendation[];
  } | null>(null);

  const calculator = new SavingsCalculator();

  useEffect(() => {
    if (policies.length > 0) {
      const data = calculator.calculatePotentialSavings(policies);
      setSavingsData(data);
    }
  }, [policies]);

  if (!savingsData || policies.length === 0) {
    return (
      <Card className="bg-card border border-border">
        <CardContent className="flex flex-col items-center justify-center py-12">
          <div className="p-3 bg-soft rounded-full mb-4">
            <Target className="h-8 w-8 text-primary" />
          </div>
          <h3 className="text-lg font-semibold text-foreground mb-2">
            Análise de Economia Potencial
          </h3>
          <p className="text-center text-muted-foreground mb-4 max-w-md">
            Faça upload de apólices para calcular automaticamente oportunidades de economia
          </p>
        </CardContent>
      </Card>
    );
  }

  const { breakdown, recommendations } = savingsData;

  const pieData = [
    { name: 'Acima Referencial', value: breakdown.aboveReference, color: '#ef4444' },
    { name: 'Duplicadas', value: breakdown.duplicatedCoverage, color: '#f97316' },
    { name: 'Subutilizadas', value: breakdown.underutilized, color: '#eab308' },
    { name: 'Excesso Mensal', value: breakdown.monthlyExcess, color: '#06b6d4' }
  ].filter(item => item.value > 0);

  const barData = [
    { category: 'Acima Referencial', value: breakdown.aboveReference },
    { category: 'Duplicadas', value: breakdown.duplicatedCoverage },
    { category: 'Subutilizadas', value: breakdown.underutilized },
    { category: 'Excesso Mensal', value: breakdown.monthlyExcess }
  ];

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'bg-bad-bg text-bad border-bad/30';
      case 'medium': return 'bg-warn-bg text-warn border-warn/30';
      case 'low': return 'bg-warn-bg text-warn border-warn/30';
      default: return 'bg-background text-muted-foreground border-border';
    }
  };

  const getPriorityIcon = (priority: string) => {
    switch (priority) {
      case 'high': return <AlertTriangle className="h-4 w-4" />;
      case 'medium': return <Target className="h-4 w-4" />;
      case 'low': return <CheckCircle className="h-4 w-4" />;
      default: return <FileText className="h-4 w-4" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="bg-soft border-ok/30">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-ok">Economia Total</CardTitle>
            <TrendingDown className="h-4 w-4 text-ok" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-ok">
              R$ {breakdown.total.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </div>
            <p className="text-xs text-ok mt-1">Potencial anual</p>
          </CardContent>
        </Card>

        <Card className="bg-card border border-border">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Acima Referencial</CardTitle>
            <DollarSign className="h-4 w-4 text-bad" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">
              R$ {breakdown.aboveReference.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </div>
            <p className="text-xs text-muted-foreground mt-1">Valores elevados</p>
          </CardContent>
        </Card>

        <Card className="bg-card border border-border">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Duplicadas</CardTitle>
            <AlertTriangle className="h-4 w-4 text-warn" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">
              R$ {breakdown.duplicatedCoverage.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </div>
            <p className="text-xs text-muted-foreground mt-1">Coberturas repetidas</p>
          </CardContent>
        </Card>

        <Card className="bg-card border border-border">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Subutilizadas</CardTitle>
            <Target className="h-4 w-4 text-warn" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">
              R$ {breakdown.underutilized.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </div>
            <p className="text-xs text-muted-foreground mt-1">Baixo uso</p>
          </CardContent>
        </Card>
      </div>

      {/* Tabs com Análises */}
      <Tabs defaultValue="overview" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="overview">Visão Geral</TabsTrigger>
          <TabsTrigger value="recommendations">Recomendações</TabsTrigger>
          <TabsTrigger value="charts">Gráficos</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Target className="h-5 w-5 mr-2 text-primary" />
                Resumo da Análise
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-3">
                  <h4 className="font-semibold text-foreground">Distribuição da Economia</h4>
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-muted-foreground">Valores Acima Referencial</span>
                      <span className="font-semibold">
                        R$ {breakdown.aboveReference.toLocaleString('pt-BR')}
                      </span>
                    </div>
                    <Progress value={(breakdown.aboveReference / breakdown.total) * 100} className="h-2" />
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-muted-foreground">Coberturas Duplicadas</span>
                      <span className="font-semibold">
                        R$ {breakdown.duplicatedCoverage.toLocaleString('pt-BR')}
                      </span>
                    </div>
                    <Progress value={(breakdown.duplicatedCoverage / breakdown.total) * 100} className="h-2" />
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-muted-foreground">Apólices Subutilizadas</span>
                      <span className="font-semibold">
                        R$ {breakdown.underutilized.toLocaleString('pt-BR')}
                      </span>
                    </div>
                    <Progress value={(breakdown.underutilized / breakdown.total) * 100} className="h-2" />
                  </div>
                </div>

                <div className="bg-soft p-4 rounded-lg">
                  <h4 className="font-semibold text-primary mb-3">Insights Principais</h4>
                  <div className="space-y-2 text-sm text-primary">
                    <p>• {recommendations.filter(r => r.priority === 'high').length} recomendações de alta prioridade</p>
                    <p>• {recommendations.filter(r => r.priority === 'medium').length} oportunidades de otimização</p>
                    <p>• Economia média por apólice: R$ {(breakdown.total / policies.length).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                    <p>• Potencial de redução: {((breakdown.total / policies.reduce((sum, p) => sum + p.premium, 0)) * 100).toFixed(1)}%</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="recommendations" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <CheckCircle className="h-5 w-5 mr-2 text-ok" />
                Recomendações de Otimização ({recommendations.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {recommendations.map((rec, index) => (
                  <div key={index} className="border border-border rounded-lg p-4 hover:bg-background transition-colors">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-2 mb-2">
                          {getPriorityIcon(rec.priority)}
                          <h4 className="font-semibold text-foreground">{rec.policyName}</h4>
                          <Badge className={getPriorityColor(rec.priority)}>
                            {rec.priority === 'high' ? 'Alta' : rec.priority === 'medium' ? 'Média' : 'Baixa'}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground mb-3">{rec.reason}</p>
                        <div className="grid grid-cols-3 gap-4 text-sm">
                          <div>
                            <span className="text-muted-foreground">Valor Atual:</span>
                            <p className="font-semibold">R$ {rec.currentValue.toLocaleString('pt-BR')}</p>
                          </div>
                          <div>
                            <span className="text-muted-foreground">Recomendado:</span>
                            <p className="font-semibold text-primary">R$ {rec.recommendedValue.toLocaleString('pt-BR')}</p>
                          </div>
                          <div>
                            <span className="text-muted-foreground">Economia:</span>
                            <p className="font-semibold text-ok">R$ {rec.potentialSaving.toLocaleString('pt-BR')}</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="charts" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <PieChart className="h-5 w-5 mr-2 text-primary" />
                  Distribuição por Categoria
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <RechartsPieChart>
                      <Pie
                        data={pieData}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, percent }: { name: string; percent: number }) => `${name} ${(percent * 100).toFixed(0)}%`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {pieData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value) => [`R$ ${Number(value).toLocaleString('pt-BR')}`, 'Economia']} />
                    </RechartsPieChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <BarChart3 className="h-5 w-5 mr-2 text-ok" />
                  Economia por Categoria
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={barData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="category" tick={{ fontSize: 12 }} />
                      <YAxis tick={{ fontSize: 12 }} />
                      <Tooltip formatter={(value) => [`R$ ${Number(value).toLocaleString('pt-BR')}`, 'Economia']} />
                      <Bar dataKey="value" fill="#10b981" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
