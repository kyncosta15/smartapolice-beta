// Escala de tons do azul primário do tema, do mais forte ao mais suave.
const ALPHAS = [1, 0.72, 0.5, 0.34, 0.22, 0.14];
export const primaryTone = (index: number) => `hsl(var(--primary) / ${ALPHAS[Math.min(index, ALPHAS.length - 1)]})`;
export const neutralTone = 'hsl(var(--muted-foreground) / 0.3)';
export const alertTone = 'hsl(var(--destructive))';
export const pct = (value: number, total: number) => (total > 0 ? Math.round((value / total) * 100) : 0);
