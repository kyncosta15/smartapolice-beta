import { z } from 'zod';

export const vehicleSchema = z.object({
  acao: z.enum(['inclusao', 'exclusao']), placa: z.string().nullable(), chassi: z.string().nullable(),
  marca: z.string().nullable(), modelo: z.string().nullable(), ano_fabricacao: z.number().nullable(), ano_modelo: z.number().nullable(),
});
export const installmentSchema = z.object({ numero: z.number().nullable(), valor: z.number().nullable(), vencimento: z.string().nullable(), paga: z.boolean().nullable() });
export const endorsementSchema = z.object({
  numero: z.string().nullable(), numero_apolice: z.string().nullable(), seguradora: z.string().nullable(),
  status: z.enum(['em_emissao', 'emitido']), tipo: z.string().nullable(), emissao: z.string().nullable(),
  document_kind: z.enum(['proposta', 'endosso', 'calculo']).nullable().default(null),
  inicio_vigencia: z.string().nullable(), valor: z.number().nullable(), observacoes: z.string().nullable(),
  veiculos: z.array(vehicleSchema), parcelas: z.array(installmentSchema), alertas: z.array(z.string()),
});
export type EndorsementDraft = z.infer<typeof endorsementSchema>;
export type EndorsementVehicle = z.infer<typeof vehicleSchema>;
export const emptyDraft = (): EndorsementDraft => ({ numero: null, numero_apolice: null, seguradora: null, status: 'em_emissao', document_kind: null, tipo: null, emissao: null, inicio_vigencia: null, valor: null, observacoes: null, veiculos: [], parcelas: [], alertas: [] });
export function endorsementClassification(record: { document_kind?: string | null; status?: string; tipo?: string | null; policy_documents?: { nome_arquivo: string } | null }): 'endossos' | 'em_emissao' {
  const kind = record.document_kind;
  if (kind === 'proposta' || kind === 'endosso') return 'endossos';
  if (kind === 'calculo') return 'em_emissao';
  const hint = [record.tipo, record.policy_documents?.nome_arquivo].join(' ').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  if (/\bcalculo\b/.test(hint)) return 'em_emissao';
  if (/\b(proposta|endosso)\b/.test(hint)) return 'endossos';
  return record.status === 'emitido' ? 'endossos' : 'em_emissao';
}
export const normalizeIdentifier = (value: string | null) => (value || '').replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
export function validateDraft(draft: EndorsementDraft, policyNumber: string | null): string[] {
  const errors: string[] = [];
  if (draft.document_kind === null) errors.push('Informe o tipo de documento.');
  if (draft.document_kind !== 'endosso' && draft.status === 'emitido') errors.push('Somente um endosso oficial pode confirmar emissão.');
  if (!draft.numero?.trim()) errors.push('Informe o número do endosso.');
  if (draft.numero_apolice && normalizeIdentifier(draft.numero_apolice) !== normalizeIdentifier(policyNumber)) errors.push('O número da apólice diverge da apólice selecionada.');
  const plates = new Set<string>(), chassis = new Set<string>();
  draft.veiculos.forEach((v, index) => {
    const plate = normalizeIdentifier(v.placa), chassi = normalizeIdentifier(v.chassi);
    if (!plate && !chassi) errors.push(`Veículo ${index + 1}: informe placa ou chassi.`);
    if (plate && !/^[A-Z]{3}[0-9][A-Z0-9][0-9]{2}$/.test(plate)) errors.push(`Veículo ${index + 1}: placa inválida.`);
    if ((plate && plates.has(plate)) || (chassi && chassis.has(chassi))) errors.push(`Veículo ${index + 1}: placa ou chassi repetido.`);
    if (plate) plates.add(plate); if (chassi) chassis.add(chassi);
    for (const year of [v.ano_fabricacao, v.ano_modelo]) if (year !== null && (!Number.isInteger(year) || year < 1900 || year > 2200)) errors.push(`Veículo ${index + 1}: ano inválido.`);
  });
  const dateValid = (s: string) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
    const [y, m, d] = s.split('-').map(Number);
    const days = [31, y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    return m >= 1 && m <= 12 && d >= 1 && d <= days[m - 1];
  };
  for (const date of [draft.emissao, draft.inicio_vigencia, ...draft.parcelas.map(p => p.vencimento)]) if (date && !dateValid(date)) errors.push('Data inválida: use AAAA-MM-DD.');
  return errors;
}