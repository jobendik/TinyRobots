import { SIM } from '../core/constants';
import { GADGETS } from '../config/theme';
import { canAssignArmed, type GameState } from '../game/state';
import { worldToScreenX, worldToScreenY, type Camera } from './camera';
import { roundRect } from './util';

export interface MouseState {
  x: number;
  y: number;
  inside: boolean;
}

/** Draw the cursor: a targeting ring + gadget label over a hovered robot, or a
 *  crosshair over empty space. */
export function drawReticle(
  ctx: CanvasRenderingContext2D,
  g: GameState,
  cam: Camera,
  mouse: MouseState,
  t: number,
): void {
  if (!mouse.inside) return;
  const hovered = g.robots.find((r) => r.id === g.hoverId && !r.removed);
  ctx.save();

  if (hovered) {
    const sx = worldToScreenX(cam, hovered.x);
    const sy = worldToScreenY(cam, hovered.y - SIM.ROBOT_H / 2);
    const ok = canAssignArmed(g, hovered);
    ctx.strokeStyle = ok ? '#5eead4' : '#ff6b6b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(sx, sy, 16, 0, Math.PI * 2);
    ctx.stroke();
    for (let a = 0; a < 4; a++) {
      const ang = (a * Math.PI) / 2 + t;
      ctx.beginPath();
      ctx.moveTo(sx + Math.cos(ang) * 12, sy + Math.sin(ang) * 12);
      ctx.lineTo(sx + Math.cos(ang) * 20, sy + Math.sin(ang) * 20);
      ctx.stroke();
    }
    const label = GADGETS[g.armed].name.toUpperCase();
    ctx.font = 'bold 11px ui-sans-serif, system-ui';
    ctx.textAlign = 'center';
    const tw = ctx.measureText(label).width + 14;
    ctx.fillStyle = 'rgba(8,12,20,.88)';
    roundRect(ctx, sx - tw / 2, sy - 38, tw, 17, 4);
    ctx.fill();
    ctx.fillStyle = ok ? '#5eead4' : '#ff6b6b';
    ctx.fillText(label, sx, sy - 26);
  } else {
    ctx.strokeStyle = 'rgba(120,200,210,.6)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(mouse.x, mouse.y, 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(mouse.x - 14, mouse.y);
    ctx.lineTo(mouse.x - 5, mouse.y);
    ctx.moveTo(mouse.x + 5, mouse.y);
    ctx.lineTo(mouse.x + 14, mouse.y);
    ctx.moveTo(mouse.x, mouse.y - 14);
    ctx.lineTo(mouse.x, mouse.y - 5);
    ctx.moveTo(mouse.x, mouse.y + 5);
    ctx.lineTo(mouse.x, mouse.y + 14);
    ctx.stroke();
  }
  ctx.restore();
}
