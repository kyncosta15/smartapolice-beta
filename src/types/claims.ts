// Tipos para o sistema de sinistros

export type Vehicle = {
  id: string;
  placa: string;
  chassi?: string;
  renavam?: string;
  marca?: string;
  modelo?: string;
  ano_modelo?: number;
  categoria?: string;
  combustivel?: string;
  codigo_fipe?: string;
  proprietario_nome?: string;
  proprietario_doc?: string;
  proprietario_tipo?: 'pf' | 'pj';
  status_seguro?: string;
  status_veiculo?: string;
  uf_emplacamento?: string;
  localizacao?: string;
};

export type Policy = {
  id: string;
  numero?: string;
  seguradora?: string;
  vigencia_inicio?: string;
  vigencia_fim?: string;
  veiculo_id?: string;
};

export type ClaimStatus = 'aberto' | 'em_regulacao' | 'finalizado';

export type Claim = {
  id: string;
  ticket: string;
  veiculo: Vehicle;
  apolice?: Policy | null;
  status: ClaimStatus;
  valor_estimado?: number;
  data_evento?: string;
  localizacao?: string;
  subtipo?: string;
  descricao?: string;
  gravidade?: string;
  segurado_nome?: string;
  segurado_id?: string;
  numero_sinistro?: string;
  subsidiaria?: string;
  beneficiario_nome?: string;
  prazo?: string;
  valor_pago?: number;
  status_indenizacao?: string;
  attachments?: Array<{ id: string; tipo: string; nome_arquivo: string; }>;
  created_at: string;
  updated_at: string;
  ultima_movimentacao?: string; // ISO date
};

export type ClaimEventType = 'abertura' | 'analise' | 'documentacao' | 'regulacao' | 'pagamento' | 'encerramento' | 'outro';

export type ClaimEvent = {
  id: string;
  claim_id: string;
  tipo: ClaimEventType;
  descricao?: string;
  responsavel?: string;
  data: string; // ISO
};

export type AssistanceType = 'guincho' | 'vidro' | 'residencia' | 'outro';

export type Assistance = {
  id: string;
  tipo: AssistanceType;
  subtipo?: string;
  veiculo: Vehicle;
  status: 'aberto' | 'finalizado';
  localizacao?: string;
  descricao?: string;
  segurado_nome?: string;
  numero_sinistro?: string;
  beneficiario_nome?: string;
  data_evento?: string;
  valor_estimado?: number;
  valor_pago?: number;
  status_indenizacao?: string;
  attachments?: Array<{ id: string; tipo: string; nome_arquivo: string; }>;
  created_at: string;
};

export type ClaimsView = 'sinistros' | 'assistencias';

export type CRLVStatus = 'pendente' | 'pago';

export type CRLVItem = {
  id: string;
  veiculo: Vehicle;
  status: CRLVStatus;
  valor?: number;
  vencimento?: string;
};