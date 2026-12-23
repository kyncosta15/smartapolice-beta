
import React, { useRef, useState, useEffect } from 'react';
import { ParsedPolicyData } from '@/utils/policyDataParser';
import { KPICards } from './dashboard/KPICards';
import { ClassificationCharts } from './dashboard/ClassificationCharts';
import { Vinculo } from './Vinculo';  
import { StatusEvolutionCharts } from './dashboard/StatusEvolutionCharts';
import { EmptyState } from './dashboard/EmptyState';
import { useDashboardCalculations } from './dashboard/useDashboardCalculations';
import { useRealDashboardData } from '@/hooks/useRealDashboardData';
import { PDFReportGenerator } from './PDFReportGenerator';
import { useIsMobile } from '@/hooks/use-mobile';
import { calculateStatusChartData, calculateInsurerChartData } from '@/utils/dashboardChartCalculations';
import { fetchEndossosTotal } from '@/services/endossosService';

interface DynamicDashboardProps {
  policies: ParsedPolicyData[];
  viewMode?: 'client' | 'admin';
  onSectionChange?: (section: string) => void;
}

export function DynamicDashboard({ policies, viewMode = 'client', onSectionChange }: DynamicDashboardProps) {
  const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#8B5CF6', '#EF4444', '#06B6D4', '#84CC16'];
  const isMobile = useIsMobile();
  const [endossosTotal, setEndossosTotal] = useState(0);

  // Buscar total de endossos quando policies mudar
  useEffect(() => {
    const loadEndossosTotal = async () => {
      if (policies.length === 0) {
        setEndossosTotal(0);
        return;
      }
      
      const policyIds = policies.map(p => p.id).filter(Boolean);
      const total = await fetchEndossosTotal(policyIds);
      setEndossosTotal(total);
    };
    
    loadEndossosTotal();
  }, [policies]);

  const dashboardData = useDashboardCalculations(policies, endossosTotal);
  
  // Sempre usar dados calculados das apólices carregadas
  const displayMetrics = {
    totalPolicies: dashboardData.totalPolicies,
    totalMonthlyCost: dashboardData.totalMonthlyCost,
    totalInsuredValue: dashboardData.totalInsuredValue,
    expiringPolicies: dashboardData.expiringPolicies,
  };

  const handleTotalClick = () => {
    if (onSectionChange) {
      onSectionChange('policies');
    }
  };

  // Usar os novos cálculos com cores corretas
  const statusChartData = calculateStatusChartData(policies as any);
  const insurerChartData = calculateInsurerChartData(policies);

  // Add colors to distribution data
  const typeDistributionWithColors = dashboardData.typeDistribution.map((item, index) => ({
    ...item,
    color: COLORS[index % COLORS.length]
  }));

  // Transform insurer data to match expected format - ENSURE ALL STRINGS
  const insurerDistributionFormatted = insurerChartData.map(item => ({
    name: String(item.insurer || 'N/A'),
    value: item.count,
    color: item.color
  }));

  // Transform status data to match expected format - ENSURE ALL STRINGS
  const statusDistributionFormatted = statusChartData.map(item => ({
    name: String(item.name || 'N/A'),
    value: item.count
  }));

  // Transform recent policies to match expected format
  const recentPoliciesFormatted = (dashboardData.recentPolicies || []).map(policy => {
    // Find the original policy to get additional data
    const originalPolicy = policies.find(p => p.id === policy.id);
    
    // Garantir que sempre use o prêmio total (premium)
    const premiumValue = policy.premium || 0;
    
    return {
      name: String(policy.name || 'N/A'),
      insurer: String(policy.insurer || 'N/A'),
      value: premiumValue,
      dueDate: policy.endDate,
      insertDate: policy.extractedAt,
      type: String(originalPolicy?.type || 'Não informado'),
      status: String(originalPolicy?.status || 'Ativa')
    };
  });

  if (policies.length === 0) {
    return (
      <div className="space-y-2">
        <EmptyState />
      </div>
    );
  }

  return (
    <div className={`w-full ${isMobile ? 'space-y-4 px-0' : 'space-y-6'} overflow-hidden max-w-full`}>
      {/* Container principal do dashboard - sem cabeçalho duplicado */}
      <div id="dashboard-pdf-content" className={`w-full ${isMobile ? 'space-y-4' : 'space-y-6'} overflow-hidden max-w-full`}>
        {/* A. Classificação e identificação - Um embaixo do outro */}
        <div className="w-full overflow-hidden">
          <ClassificationCharts
            typeDistribution={typeDistributionWithColors}
            insurerDistribution={insurerDistributionFormatted}
            recentPolicies={recentPoliciesFormatted}
            colors={COLORS}
            policies={policies}
          />
        </div>

        {/* Vínculo - Pessoa Física/Jurídica */}
        <div className="w-full overflow-hidden">
          <Vinculo
            pessoaFisica={{ count: dashboardData.personTypeDistribution.pessoaFisica }}
            pessoaJuridica={{ count: dashboardData.personTypeDistribution.pessoaJuridica }}
            policies={policies}
          />
        </div>

        {/* D. Gestão e ciclo de vida da apólice */}
        <div className="print-status-section w-full overflow-hidden">
          <StatusEvolutionCharts
            statusDistribution={statusDistributionFormatted}
            monthlyEvolution={dashboardData.monthlyEvolution}
            colors={COLORS}
          />
        </div>
      </div>
    </div>
  );
}
