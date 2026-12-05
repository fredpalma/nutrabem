/** Utilitários numéricos puros. Arredondamento só deve ocorrer na apresentação. */

export function isFiniteNonNegative(n: number): boolean {
  return Number.isFinite(n) && n >= 0;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Interpolação linear de y entre (x0,y0) e (x1,y1), limitada ao intervalo. */
export function lerp(x: number, x0: number, y0: number, x1: number, y1: number): number {
  if (x0 === x1) return y0;
  const t = clamp((x - x0) / (x1 - x0), 0, 1);
  return y0 + t * (y1 - y0);
}

/** Arredonda "half away from zero" com casas decimais fixas (apresentação). */
export function roundTo(value: number, decimals: number): number {
  // Deslocamento decimal via notação exponencial evita erros de ponto flutuante (ex.: 1.005).
  const shifted = Math.round(Number(`${Math.abs(value)}e${decimals}`));
  return Math.sign(value) * Number(`${shifted}e-${decimals}`);
}
