import type { CollisionMask } from './types';

/**
 * Collision mask helpers. The mask is the single source of truth for what is
 * solid; the renderer paints terrain whose opaque pixels are rasterised into
 * this grid, then mirrors every edit the simulation makes.
 */

export function createMask(w: number, h: number): CollisionMask {
  return { w, h, data: new Uint8Array(w * h) };
}

export function isSolid(m: CollisionMask, x: number, y: number): boolean {
  x |= 0;
  y |= 0;
  if (x < 0 || x >= m.w) return false; // level sides are open — robots turn
  if (y < 0 || y >= m.h) return false; // above the ceiling / below the floor is empty
  return m.data[y * m.w + x] !== 0;
}

export function setSolid(m: CollisionMask, x: number, y: number): void {
  x |= 0;
  y |= 0;
  if (x < 0 || x >= m.w || y < 0 || y >= m.h) return;
  m.data[y * m.w + x] = 1;
}

export function clearSolid(m: CollisionMask, x: number, y: number): void {
  x |= 0;
  y |= 0;
  if (x < 0 || x >= m.w || y < 0 || y >= m.h) return;
  m.data[y * m.w + x] = 0;
}

export function clearCircle(
  m: CollisionMask,
  cx: number,
  cy: number,
  r: number,
): void {
  const r2 = r * r;
  for (let y = -r; y <= r; y++) {
    for (let x = -r; x <= r; x++) {
      if (x * x + y * y <= r2) clearSolid(m, cx + x, cy + y);
    }
  }
}

export function clearRect(
  m: CollisionMask,
  x: number,
  y: number,
  w: number,
  h: number,
): void {
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) clearSolid(m, x + i, y + j);
  }
}

export function fillRect(
  m: CollisionMask,
  x: number,
  y: number,
  w: number,
  h: number,
): void {
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) setSolid(m, x + i, y + j);
  }
}
