import { describe, expect, test } from 'bun:test';
import { getVehicleIllustrationKind } from '../src/utils/vehicleIllustration';

describe('vehicle category selection', () => {
  test('caminhão selects truck', () => {
    expect(getVehicleIllustrationKind('Caminhão')).toBe('truck');
    expect(getVehicleIllustrationKind('CAMINHAO')).toBe('truck');
  });
  test('carro and passeio select car', () => {
    expect(getVehicleIllustrationKind('carro')).toBe('car');
    expect(getVehicleIllustrationKind('Carros')).toBe('car');
    expect(getVehicleIllustrationKind('Caminhões')).toBe('truck');
    expect(getVehicleIllustrationKind('passeio')).toBe('car');
  });
  test('moto selects motorcycle', () => {
    expect(getVehicleIllustrationKind('Moto')).toBe('motorcycle');
  });
  test('other categories are not misrepresented as cars', () => {
    expect(getVehicleIllustrationKind('Lanchas')).toBeNull();
    expect(getVehicleIllustrationKind(undefined)).toBeNull();
  });
});