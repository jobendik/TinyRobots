import type { GameState } from '../game/state';
import type { Camera } from './camera';

/** Draw the overview minimap: terrain thumbnail, portal, robots, viewport box. */
export function drawMinimap(
  mctx: CanvasRenderingContext2D,
  miniW: number,
  miniH: number,
  g: GameState,
  cam: Camera,
): void {
  mctx.clearRect(0, 0, miniW, miniH);
  const s = Math.min(miniW / g.W, miniH / g.H);
  const ox = (miniW - g.W * s) / 2;
  const oy = (miniH - g.H * s) / 2;

  mctx.drawImage(g.terrain, ox, oy, g.W * s, g.H * s);

  // Portal marker.
  const e = g.def.portal;
  mctx.fillStyle = '#5eead4';
  mctx.fillRect(ox + (e.x - 2) * s, oy + e.y * s, 4 * s + 1, e.h * s);

  // Robots.
  mctx.fillStyle = '#ffb347';
  for (const r of g.robots) {
    if (!r.removed) mctx.fillRect(ox + r.x * s - 0.5, oy + r.y * s - 1, 1.5, 2);
  }

  // Viewport rectangle.
  mctx.strokeStyle = '#5eead4';
  mctx.lineWidth = 1;
  const vx = ox + (cam.camX / cam.zoom) * s;
  const vy = oy + (cam.camY / cam.zoom) * s;
  mctx.strokeRect(vx, vy, (cam.vw / cam.zoom) * s, (cam.vh / cam.zoom) * s);
}
