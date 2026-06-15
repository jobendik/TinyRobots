import type { Hazard } from '../core/types';
import type { GameState } from '../game/state';
import { worldToScreenX, worldToScreenY, type Camera } from './camera';
import { roundRect } from './util';

/** Draw the damaged drop pod the robots emerge from. */
export function drawPod(ctx: CanvasRenderingContext2D, g: GameState, cam: Camera): void {
  const x = worldToScreenX(cam, g.def.pod.x);
  const y = worldToScreenY(cam, g.def.pod.y);
  const z = cam.zoom;
  const w = 26 * z;
  const hgt = 30 * z;
  ctx.save();

  // Hull.
  const body = ctx.createLinearGradient(x, y - hgt, x, y);
  body.addColorStop(0, '#5a6b82');
  body.addColorStop(0.5, '#3a4658');
  body.addColorStop(1, '#222a36');
  ctx.fillStyle = body;
  roundRect(ctx, x - w / 2, y - hgt, w, hgt, 6 * z);
  ctx.fill();
  ctx.strokeStyle = '#6c7c94';
  ctx.lineWidth = Math.max(1, 1.4 * z);
  roundRect(ctx, x - w / 2, y - hgt, w, hgt, 6 * z);
  ctx.stroke();

  // Hazard stripes around the rim.
  ctx.save();
  roundRect(ctx, x - w / 2, y - hgt, w, hgt, 6 * z);
  ctx.clip();
  ctx.fillStyle = 'rgba(255,179,71,.85)';
  for (let i = -2; i < 10; i++) {
    ctx.save();
    ctx.translate(x - w / 2 + i * 6 * z, y - hgt + 2 * z);
    ctx.rotate(-0.5);
    ctx.fillRect(0, 0, 2.4 * z, 6 * z);
    ctx.restore();
  }
  ctx.restore();

  // Cracked-glass viewport with a robot glow inside.
  const vg = ctx.createRadialGradient(x, y - hgt * 0.58, 0, x, y - hgt * 0.58, w * 0.36);
  vg.addColorStop(0, 'rgba(94,234,212,.8)');
  vg.addColorStop(1, 'rgba(20,40,46,.9)');
  ctx.fillStyle = vg;
  ctx.beginPath();
  ctx.arc(x, y - hgt * 0.58, w * 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(10,16,26,.6)';
  ctx.lineWidth = Math.max(0.5, 0.8 * z);
  ctx.beginPath();
  ctx.moveTo(x - w * 0.2, y - hgt * 0.7);
  ctx.lineTo(x + w * 0.1, y - hgt * 0.5);
  ctx.lineTo(x + w * 0.24, y - hgt * 0.62);
  ctx.stroke();

  // Open hatch lips at the base.
  ctx.fillStyle = '#566580';
  ctx.fillRect(x - w * 0.46, y - 2 * z, w * 0.4, 3 * z);
  ctx.fillRect(x + w * 0.06, y - 2 * z, w * 0.4, 3 * z);

  // Release glow.
  if (g.released && g.spawned < g.total) {
    ctx.globalCompositeOperation = 'lighter';
    const gr = ctx.createRadialGradient(x, y, 0, x, y, 26 * z);
    gr.addColorStop(0, 'rgba(94,234,212,.35)');
    gr.addColorStop(1, 'rgba(94,234,212,0)');
    ctx.fillStyle = gr;
    ctx.fillRect(x - 30 * z, y - 30 * z, 60 * z, 60 * z);
  }
  ctx.restore();
}

/** Draw the glowing charging/extraction portal. */
export function drawPortal(ctx: CanvasRenderingContext2D, g: GameState, cam: Camera, t: number): void {
  const e = g.def.portal;
  const ex = worldToScreenX(cam, e.x);
  const ey = worldToScreenY(cam, e.y + e.h);
  const z = cam.zoom;
  ctx.save();

  // Side pylons.
  ctx.fillStyle = '#2a3242';
  roundRect(ctx, ex - e.w * 0.62 * z, ey - e.h * 1.05 * z, e.w * 0.22 * z, e.h * 1.05 * z, 2 * z);
  ctx.fill();
  roundRect(ctx, ex + e.w * 0.4 * z, ey - e.h * 1.05 * z, e.w * 0.22 * z, e.h * 1.05 * z, 2 * z);
  ctx.fill();

  // Upward energy beam.
  ctx.globalCompositeOperation = 'lighter';
  const beam = ctx.createLinearGradient(0, ey - 96 * z, 0, ey);
  beam.addColorStop(0, 'rgba(94,234,212,0)');
  beam.addColorStop(1, 'rgba(94,234,212,.24)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(ex - 4 * z, ey);
  ctx.lineTo(ex + 4 * z, ey);
  ctx.lineTo(ex + 15 * z, ey - 96 * z);
  ctx.lineTo(ex - 15 * z, ey - 96 * z);
  ctx.closePath();
  ctx.fill();

  // Recessed bay.
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#13202a';
  roundRect(ctx, ex - (e.w / 2) * z, ey - e.h * z, e.w * z, e.h * z, 3 * z);
  ctx.fill();

  // Charging core + pulsing rings.
  const cy = ey - e.h * 0.42 * z;
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 3; i++) {
    const p = (t * 1.6 + i / 3) % 1;
    ctx.globalAlpha = (1 - p) * 0.6;
    ctx.strokeStyle = '#5eead4';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(ex, cy, (4 + p * 14) * z, (2 + p * 7) * z, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  const core = ctx.createRadialGradient(ex, cy, 0, ex, cy, 30 * z);
  core.addColorStop(0, 'rgba(120,255,230,.6)');
  core.addColorStop(0.5, 'rgba(94,234,212,.35)');
  core.addColorStop(1, 'rgba(94,234,212,0)');
  ctx.fillStyle = core;
  ctx.fillRect(ex - 36 * z, ey - 54 * z, 72 * z, 64 * z);

  // Amber lightning bolt glyph in the core.
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = 'rgba(255,200,120,.9)';
  ctx.beginPath();
  ctx.moveTo(ex + 2 * z, cy - 7 * z);
  ctx.lineTo(ex - 4 * z, cy + 1 * z);
  ctx.lineTo(ex, cy + 1 * z);
  ctx.lineTo(ex - 2 * z, cy + 7 * z);
  ctx.lineTo(ex + 4 * z, cy - 1 * z);
  ctx.lineTo(ex, cy - 1 * z);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** Draw toxic coolant pools. */
export function drawCoolant(ctx: CanvasRenderingContext2D, g: GameState, cam: Camera, t: number): void {
  const z = cam.zoom;
  ctx.save();
  for (const pool of g.env.coolant) {
    const x = worldToScreenX(cam, pool.x);
    const y = worldToScreenY(cam, pool.y);
    const grd = ctx.createLinearGradient(0, y, 0, y + pool.h * z);
    grd.addColorStop(0, 'rgba(120,230,90,.72)');
    grd.addColorStop(1, 'rgba(40,110,40,.85)');
    ctx.fillStyle = grd;
    ctx.fillRect(x, y, pool.w * z, pool.h * z);

    // Glowing surface line.
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = 'rgba(180,255,140,.8)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i <= pool.w; i += 3) {
      const wy = y + Math.sin((i + t * 60) * 0.25) * 2;
      if (i === 0) ctx.moveTo(x + i * z, wy);
      else ctx.lineTo(x + i * z, wy);
    }
    ctx.stroke();

    // Rising bubbles.
    for (let b = 0; b < 3; b++) {
      const bx = x + ((b * 0.37 + 0.2) % 1) * pool.w * z;
      const prog = (t * 0.5 + b * 0.4) % 1;
      const by = y + pool.h * z * (1 - prog);
      ctx.fillStyle = `rgba(190,255,150,${0.5 * (1 - prog)})`;
      ctx.beginPath();
      ctx.arc(bx, by, (1 + prog) * z, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.restore();
}

/** Draw destructive hazards (crushers, lasers, electric arcs, shredders). */
export function drawHazards(ctx: CanvasRenderingContext2D, g: GameState, cam: Camera, t: number): void {
  for (const hz of g.env.hazards) {
    switch (hz.kind) {
      case 'crusher':
        drawCrusher(ctx, hz, cam, t);
        break;
      case 'laser':
        drawLaser(ctx, hz, cam, t);
        break;
      case 'electric':
        drawElectric(ctx, hz, cam, t);
        break;
      case 'shredder':
        drawShredder(ctx, hz, cam, t);
        break;
    }
  }
}

function hazardStripes(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.fillStyle = '#1a1410';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#ffb347';
  for (let i = -2; i * 6 < w + h; i++) {
    ctx.save();
    ctx.translate(x + i * 7, y);
    ctx.rotate(-0.6);
    ctx.fillRect(0, -h, 3, h * 2.4);
    ctx.restore();
  }
  ctx.restore();
}

function drawCrusher(ctx: CanvasRenderingContext2D, hz: Hazard, cam: Camera, t: number): void {
  const x = worldToScreenX(cam, hz.x);
  const z = cam.zoom;
  const w = hz.w * z;
  const topY = worldToScreenY(cam, hz.y - 22);
  const botY = worldToScreenY(cam, hz.y + hz.h);
  const slam = Math.max(0, Math.sin(t * 3));
  const gap = (18 - slam * 12) * z;

  // Hydraulic cylinder.
  ctx.fillStyle = '#3a4658';
  ctx.fillRect(x + w * 0.2, topY - 20 * z, w * 0.6, 20 * z);
  // Upper ram (drops down).
  const ramY = topY + gap;
  ctx.fillStyle = '#5a6b82';
  hazardStripes(ctx, x - 2 * z, ramY, w + 4 * z, 12 * z);
  ctx.strokeStyle = '#222a36';
  ctx.strokeRect(x - 2 * z, ramY, w + 4 * z, 12 * z);
  // Lower anvil.
  ctx.fillStyle = '#3a4658';
  ctx.fillRect(x - 2 * z, botY - 8 * z, w + 4 * z, 8 * z);
  if (slam > 0.92) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = 'rgba(255,140,60,.5)';
    ctx.fillRect(x - 4 * z, ramY + 10 * z, w + 8 * z, 4 * z);
    ctx.restore();
  }
}

function drawLaser(ctx: CanvasRenderingContext2D, hz: Hazard, cam: Camera, t: number): void {
  const x = worldToScreenX(cam, hz.x + hz.w / 2);
  const z = cam.zoom;
  const topY = worldToScreenY(cam, hz.y - 18);
  const botY = worldToScreenY(cam, hz.y + hz.h);
  // Emitter + receiver.
  ctx.fillStyle = '#3a4658';
  ctx.fillRect(x - 5 * z, topY - 6 * z, 10 * z, 6 * z);
  ctx.fillRect(x - 5 * z, botY, 10 * z, 6 * z);
  // Beam.
  const flicker = 0.6 + 0.4 * Math.sin(t * 20);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = `rgba(255,80,70,${flicker})`;
  ctx.lineWidth = 3 * z;
  ctx.beginPath();
  ctx.moveTo(x, topY);
  ctx.lineTo(x, botY);
  ctx.stroke();
  ctx.strokeStyle = `rgba(255,200,180,${flicker})`;
  ctx.lineWidth = 1 * z;
  ctx.stroke();
  ctx.restore();
}

function drawElectric(ctx: CanvasRenderingContext2D, hz: Hazard, cam: Camera, t: number): void {
  const x = worldToScreenX(cam, hz.x + hz.w / 2);
  const z = cam.zoom;
  const topY = worldToScreenY(cam, hz.y);
  const botY = worldToScreenY(cam, hz.y + hz.h);
  ctx.fillStyle = '#3a4658';
  ctx.fillRect(x - 6 * z, topY - 5 * z, 12 * z, 5 * z);
  ctx.fillRect(x - 6 * z, botY, 12 * z, 5 * z);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const arc = 0.5 + 0.3 * Math.sin(t * 24) + 0.2 * Math.random();
  ctx.strokeStyle = `rgba(120,200,255,${arc})`;
  ctx.lineWidth = 1.4 * z;
  ctx.beginPath();
  let yy = topY;
  ctx.moveTo(x, yy);
  while (yy < botY) {
    yy += (botY - topY) / 5;
    ctx.lineTo(x + (Math.random() - 0.5) * hz.w * z, yy);
  }
  ctx.stroke();
  ctx.restore();
}

function drawShredder(ctx: CanvasRenderingContext2D, hz: Hazard, cam: Camera, t: number): void {
  const z = cam.zoom;
  const cyc = worldToScreenY(cam, hz.y + hz.h * 0.6);
  for (let i = 0; i < 2; i++) {
    const cx = worldToScreenX(cam, hz.x + hz.w * (0.3 + i * 0.4));
    ctx.save();
    ctx.translate(cx, cyc);
    ctx.rotate(t * 8 * (i ? -1 : 1));
    ctx.fillStyle = '#8893a3';
    for (let s = 0; s < 8; s++) {
      ctx.rotate((Math.PI * 2) / 8);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(hz.w * 0.32 * z, -2 * z);
      ctx.lineTo(hz.w * 0.32 * z, 2 * z);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#3a4658';
    ctx.beginPath();
    ctx.arc(0, 0, hz.w * 0.12 * z, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
