
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { FileText, User, Car, Heart, Activity, Home, Building2, ShieldAlert, Ship, Shield, Anchor } from 'lucide-react';
import { DocumentValidator } from '@/utils/documentValidator';
import { ParsedPolicyData } from '@/utils/policyDataParser';
import { useIsMobile } from '@/hooks/use-mobile';
import { extractFieldValue } from '@/utils/extractFieldValue';

interface PolicyInfoCardProps {
  policy: ParsedPolicyData;
}

export function PolicyInfoCard({ policy }: PolicyInfoCardProps) {
  const isMobile = useIsMobile();

  // Função para extrair nome da seguradora de forma segura
  const getInsurerName = (insurerData: any): string => {
    console.log('🏢 Extraindo nome da seguradora:', insurerData);
    
    if (!insurerData) return 'Não informado';
    
    if (typeof insurerData === 'string') {
      try {
        // Tentar fazer parse se for uma string JSON
        const parsed = JSON.parse(insurerData);
        return parsed.empresa || parsed.name || 'Seguradora não informada';
      } catch {
        // Se não for JSON válido, retornar a string mesmo
        return insurerData;
      }
    }
    
    if (typeof insurerData === 'object') {
      return insurerData.empresa || insurerData.name || 'Seguradora não informada';
    }
    
    return String(insurerData);
  };

  // Usar dados de documento do N8N se disponíveis, caso contrário detectar
  const getDocumentInfo = () => {
    const documento = extractFieldValue(policy.documento);
    const documentoTipo = extractFieldValue(policy.documento_tipo);
    
    // Priorizar dados vindos do N8N
    if (documento && documentoTipo) {
      const documentType = documentoTipo === 'CPF' ? 'PF' : 'PJ';
      
      // Formatar o número do documento
      let formatted = documento;
      if (documentoTipo === 'CPF' && documento.length >= 11) {
        const cleanDoc = documento.replace(/\D/g, '');
        if (cleanDoc.length === 11) {
          formatted = cleanDoc.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
        }
      } else if (documentoTipo === 'CNPJ' && documento.length >= 14) {
        const cleanDoc = documento.replace(/\D/g, '');
        if (cleanDoc.length === 14) {
          formatted = cleanDoc.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5');
        }
      }
      
      return {
        type: documentoTipo,
        personType: documentType,
        formatted: formatted,
        rawValue: documento,
        nomeCompleto: extractFieldValue(policy.insuredName)
      };
    }
    
    // Fallback para detecção automática no número da apólice ou outros campos de texto
    const textToAnalyze = `${policy.policyNumber} ${policy.name} ${getInsurerName(policy.insurer)}`;
    const docInfo = DocumentValidator.detectDocument(textToAnalyze);
    return docInfo;
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active':
      case 'vigente':
        return <Badge className="bg-ok-bg text-ok border-ok/30 hover:bg-ok-bg font-sans">Ativa</Badge>;
      case 'expiring':
      case 'vencendo':
        return <Badge className="bg-warn-bg text-warn border-warn/30 hover:bg-warn-bg font-sans">Vencendo</Badge>;
      case 'expired':
      case 'vencida':
        return <Badge className="bg-bad-bg text-bad border-bad/30 hover:bg-bad-bg font-sans">Vencida</Badge>;
      default:
        return <Badge variant="secondary" className="font-sans">Ativa</Badge>;
    }
  };

  const getTypeLabel = (type: string) => {
    const types = {
      auto: 'Seguro Auto',
      automovel: 'Seguro Auto',
      vida: 'Seguro de Vida',
      saude: 'Seguro Saúde',
      patrimonial: 'Seguro Patrimonial',
      residencial: 'Seguro Residencial',
      empresarial: 'Seguro Empresarial',
      acidentes_pessoais: 'Acidentes Pessoais',
      nautico: 'Seguro Náutico'
    };
    return types[type.toLowerCase()] || type;
  };

  const getTypeIcon = (type: string) => {
    const iconClass = isMobile ? 'h-5 w-5' : 'h-6 w-6';
    const normalizedType = type.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    
    switch (normalizedType) {
      case 'auto':
      case 'automovel':
        return <Car className={`${iconClass} text-primary`} />;
      case 'vida':
        return <Heart className={`${iconClass} text-bad`} />;
      case 'saude':
        return <Activity className={`${iconClass} text-ok`} />;
      case 'residencial':
      case 'patrimonial':
        return <Home className={`${iconClass} text-warn`} />;
      case 'empresarial':
        return <Building2 className={`${iconClass} text-primary`} />;
      case 'acidentes_pessoais':
        return <ShieldAlert className={`${iconClass} text-warn`} />;
      case 'nautico':
        return <Anchor className={`${iconClass} text-primary`} />;
      default:
        return <Shield className={`${iconClass} text-muted-foreground`} />;
    }
  };

  const getPersonTypeBadge = () => {
    if (!documentInfo) return null;
    
    const isPersonaFisica = documentInfo.personType === 'PF';
    return (
      <Badge 
        className={`${
          isPersonaFisica 
            ? 'bg-soft text-primary border-primary/30 hover:bg-soft' 
            : 'bg-soft text-primary border-primary/30 hover:bg-soft'
        } ${isMobile ? 'text-xs' : 'text-sm'} font-sans`}
      >
        <User className={`${isMobile ? 'h-3 w-3' : 'h-4 w-4'} mr-1`} />
        {isPersonaFisica ? 'Pessoa Física' : 'Pessoa Jurídica'}
      </Badge>
    );
  };

  const documentInfo = getDocumentInfo();
  const insurerName = getInsurerName(policy.insurer);
  const insuredNameValue = extractFieldValue(policy.insuredName);

  return (
    <Card className="h-full shadow-md border-border hover:shadow-lg transition-all duration-200 font-sans">
      <CardHeader className={`${isMobile ? 'pb-3' : 'pb-4'}`}>
        <CardTitle className={`flex items-center gap-2 ${isMobile ? 'text-base' : 'text-lg'} font-sans`}>
          <FileText className={`${isMobile ? 'h-4 w-4' : 'h-5 w-5'} text-primary`} />
          Informações Gerais
        </CardTitle>
      </CardHeader>
      <CardContent className={`space-y-${isMobile ? '3' : '4'}`}>
        <div>
          <p className={`${isMobile ? 'text-xs' : 'text-sm'} text-muted-foreground mb-1 font-medium font-sans`}>Nome da Apólice</p>
          <p className={`${isMobile ? 'text-sm' : 'text-base'} font-semibold text-foreground break-words font-sans`}>{policy.name}</p>
        </div>

        <div className={`grid ${isMobile ? 'grid-cols-1 gap-3' : 'grid-cols-2 gap-4'}`}>
          <div>
            <p className={`${isMobile ? 'text-xs' : 'text-sm'} text-muted-foreground mb-1 font-medium font-sans`}>Tipo</p>
            <div className="flex items-center gap-2">
              {getTypeIcon(policy.type)}
              <p className={`${isMobile ? 'text-sm' : 'text-base'} text-foreground font-sans`}>{getTypeLabel(policy.type)}</p>
            </div>
          </div>

          <div>
            <p className={`${isMobile ? 'text-xs' : 'text-sm'} text-muted-foreground mb-1 font-medium font-sans`}>Status</p>
            {getStatusBadge(policy.status)}
          </div>
        </div>

        <div>
          <p className={`${isMobile ? 'text-xs' : 'text-sm'} text-muted-foreground mb-1 font-medium font-sans`}>Número da Apólice</p>
          <p className={`${isMobile ? 'text-sm' : 'text-base'} font-mono text-foreground break-all font-sans`}>{policy.policyNumber}</p>
        </div>

        {/* Nome do Segurado */}
        {insuredNameValue && (
          <div>
            <p className={`${isMobile ? 'text-xs' : 'text-sm'} text-muted-foreground mb-1 font-medium font-sans`}>Nome do Segurado</p>
            <p className={`${isMobile ? 'text-sm' : 'text-base'} text-foreground break-words font-sans`}>{insuredNameValue}</p>
          </div>
        )}

        {/* Documento (CPF/CNPJ) */}
        {documentInfo && (
          <div>
            <p className={`${isMobile ? 'text-xs' : 'text-sm'} text-muted-foreground mb-2 font-medium font-sans`}>Documento</p>
            <div className="flex flex-col gap-2">
              {getPersonTypeBadge()}
              <div className={`${isMobile ? 'text-xs' : 'text-sm'} text-muted-foreground font-sans`}>
                <span className="font-medium">{documentInfo.type}:</span> {documentInfo.formatted}
              </div>
            </div>
          </div>
        )}

        <div>
          <p className={`${isMobile ? 'text-xs' : 'text-sm'} text-muted-foreground mb-1 font-medium font-sans`}>Seguradora</p>
          <p className={`${isMobile ? 'text-sm' : 'text-base'} text-foreground break-words font-sans`}>{insurerName}</p>
        </div>

        {/* Nome do Plano de Saúde - apenas para tipo saúde */}
        {policy.type?.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '') === 'saude' && (policy as any).nome_plano_saude && (
          <div>
            <p className={`${isMobile ? 'text-xs' : 'text-sm'} text-muted-foreground mb-1 font-medium font-sans`}>Plano de Saúde</p>
            <p className={`${isMobile ? 'text-sm' : 'text-base'} text-foreground break-words font-sans`}>{(policy as any).nome_plano_saude}</p>
          </div>
        )}

        <div>
          <p className={`${isMobile ? 'text-xs' : 'text-sm'} text-muted-foreground mb-1 font-medium font-sans`}>Valor Mensal</p>
          <p className={`${isMobile ? 'text-sm' : 'text-base'} font-semibold text-ok font-sans`}>
            R$ {policy.monthlyAmount?.toLocaleString('pt-BR', { minimumFractionDigits: 2 }) || '0,00'}
          </p>
        </div>

        <div>
          <p className={`${isMobile ? 'text-xs' : 'text-sm'} text-muted-foreground mb-1 font-medium font-sans`}>Cobertura</p>
          <p className={`${isMobile ? 'text-sm' : 'text-base'} text-foreground font-sans`}>
            {policy.coberturas && policy.coberturas.length > 0 
              ? policy.coberturas.map(c => {
                  // Usar renderização segura para evitar objetos React
                  if (typeof c === 'string') return c;
                  if (typeof c === 'object' && c.descricao) {
                    return typeof c.descricao === 'string' ? c.descricao : extractFieldValue(c.descricao);
                  }
                  return extractFieldValue(c);
                }).filter(desc => desc && desc !== 'Não informado').join(', ') || 'Cobertura Básica'
              : 'Cobertura Básica'
            }
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
