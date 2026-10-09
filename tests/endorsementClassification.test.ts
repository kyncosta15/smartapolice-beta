import { describe, expect, test } from 'bun:test';
import { endorsementClassification, emptyDraft, validateDraft } from '../src/types/endorsements';

describe('document classification', () => {
  test('proposta goes to Endossos without issuance', () => {
    expect(endorsementClassification({ document_kind: 'proposta', status: 'em_emissao' })).toBe('endossos');
    const draft = { ...emptyDraft(), document_kind: 'proposta' as const, status: 'emitido' as const };
    expect(validateDraft(draft, null)).toContain('Somente um endosso oficial pode confirmar emissão.');
  });
  test('endosso goes to Endossos', () => {
    expect(endorsementClassification({ document_kind: 'endosso', status: 'emitido' })).toBe('endossos');
  });
  test('cálculo goes to Em emissão', () => {
    expect(endorsementClassification({ document_kind: 'calculo', status: 'em_emissao' })).toBe('em_emissao');
  });
  test('older proposal filenames classify as Endossos', () => {
    expect(endorsementClassification({ status: 'em_emissao', policy_documents: { nome_arquivo: 'Proposta 123.pdf' } })).toBe('endossos');
  });
});