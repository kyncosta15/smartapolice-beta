export type VehicleIllustrationKind = 'truck' | 'car' | 'motorcycle';

export function getVehicleIllustrationKind(category?: string): VehicleIllustrationKind | null {
  const normalized = (category ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  if (normalized.includes('caminh') || normalized === 'truck') return 'truck';
  if (normalized.includes('moto')) return 'motorcycle';
  if (['passeio', 'carro', 'auto', 'automovel', 'utilitario', 'car'].includes(normalized)) return 'car';
  return null;
}