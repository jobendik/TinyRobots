import { TERRAIN } from '../config/theme';
import type { LevelPainter, TerrainHue } from '../levels/types';

const clamp = (v: number): number => (v < 0 ? 0 : v > 255 ? 255 : v);
const rgb = (h: TerrainHue, d = 0): string =>
  `rgb(${clamp(h.r + d)},${clamp(h.g + d)},${clamp(h.b + d)})`;

/**
 * Build a {@link LevelPainter} bound to a 2D context. Shapes are drawn with a
 * top-lit vertical gradient so terrain reads as solid metal plating. Opacity is
 * always full, because these opaque pixels define the collision mask.
 */
export function createPainter(tc: CanvasRenderingContext2D): LevelPainter {
  return {
    plate: TERRAIN.plate,
    dark: TERRAIN.dark,
    mid: TERRAIN.mid,
    shelf: TERRAIN.shelf,

    rect(x, y, w, h, hue) {
      const base = hue ?? TERRAIN.plate;
      const g = tc.createLinearGradient(0, y, 0, y + h);
      g.addColorStop(0, rgb(base, 16));
      g.addColorStop(0.5, rgb(base, 0));
      g.addColorStop(1, rgb(base, -24));
      tc.fillStyle = g;
      tc.fillRect(x, y, w, h);
    },

    poly(points, hue) {
      const base = hue ?? TERRAIN.plate;
      const ys = points.map((p) => p[1]);
      const y0 = Math.min(...ys);
      const y1 = Math.max(...ys);
      const g = tc.createLinearGradient(0, y0, 0, y1 + 1);
      g.addColorStop(0, rgb(base, 16));
      g.addColorStop(1, rgb(base, -22));
      tc.fillStyle = g;
      tc.beginPath();
      tc.moveTo(points[0][0], points[0][1]);
      for (let i = 1; i < points.length; i++) tc.lineTo(points[i][0], points[i][1]);
      tc.closePath();
      tc.fill();
    },
  };
}
