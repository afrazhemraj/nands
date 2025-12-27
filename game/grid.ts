export const GRID = 30;

export function snap(n: number, grid = GRID) {
  return Math.round(n / grid) * grid;
}

export function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}
