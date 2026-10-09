import { describe, expect, test } from 'bun:test';
import { emptyDraft, normalizeIdentifier, validateDraft } from '../src/types/endorsements';

describe('endorsement confirmation rules', () => {
  test('accepts the selected policy despite a different document policy number', () => {
    const d = emptyDraft(); d.numero='001'; d.numero_apolice='123'; d.document_kind='endosso';
    expect(validateDraft(d,'456')).toEqual([]);
  });
  test('accepts a missing document policy number when the policy is selected', () => {
    const d = emptyDraft(); d.numero='001'; d.document_kind='endosso';
    expect(validateDraft(d,'456')).toEqual([]);
  });
  test('normalizes plate spaces and hyphens', () => { expect(normalizeIdentifier('abc-1d23')).toBe('ABC1D23'); });
  test('rejects duplicate chassis even on distinct plates', () => {
    const d=emptyDraft(); d.numero='001';
    d.veiculos=[{acao:'inclusao',placa:'ABC1D23',chassi:'123',marca:null,modelo:null,ano_fabricacao:null,ano_modelo:null},{acao:'exclusao',placa:'DEF4G56',chassi:'123',marca:null,modelo:null,ano_fabricacao:null,ano_modelo:null}];
    expect(validateDraft(d,null)).toContain('Veículo 2: placa ou chassi repetido.');
  });
  test('missing values stay null and quotes stay pending', () => {
    expect(emptyDraft().valor).toBeNull(); expect(emptyDraft().status).toBe('em_emissao');
  });
  test('invalid calendar date is rejected', () => {
    const d=emptyDraft(); d.numero='001';d.emissao='2026-02-30';
    expect(validateDraft(d,null)).toContain('Data inválida: use AAAA-MM-DD.');
  });
});