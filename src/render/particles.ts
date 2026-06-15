import type { SimEffect } from '../core/types';
import type { AudioEngine } from '../game/audio';
import { worldToScreenX, worldToScreenY, type Camera } from './camera';

type ParticleKind = 'dust' | 'spark' | 'smoke' | 'fire' | 'debris' | 'coolant';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  g: number;
  r: number;
  c: [number, number, number];
  kind: ParticleKind;
}

const rnd = (a: number, b: number): number => a + Math.random() * (b - a);

/**
 * Lightweight particle system. Effects requested by the simulation are turned
 * into bursts of additive sparks, metal debris, smoke, and toxic coolant. Some
 * effects also drive screen shake and trigger their matching audio cue.
 */
export class ParticleSystem {
  private readonly particles: Particle[] = [];
  shake = 0;

  spawn(fx: SimEffect, audio: AudioEngine): void {
    switch (fx.type) {
      case 'spark': {
        // Drilling/boring through metal: hot sparks plus a little grey dust.
        for (let i = 0; i < 7; i++) {
          const spark = i < 4;
          this.particles.push({
            x: fx.x,
            y: fx.y,
            vx: (fx.dir || rnd(-1, 1)) * rnd(0.4, 1.6) + rnd(-0.3, 0.3),
            vy: rnd(-1.6, -0.2),
            life: rnd(12, 24),
            max: 24,
            g: spark ? 0.12 : 0.05,
            r: rnd(0.8, 2.2),
            c: spark ? [255, 196, 110] : [150, 160, 172],
            kind: spark ? 'spark' : 'dust',
          });
        }
        break;
      }
      case 'weld': {
        for (let i = 0; i < 5; i++) {
          this.particles.push({
            x: fx.x,
            y: fx.y,
            vx: rnd(-0.9, 0.9),
            vy: rnd(-1.8, -0.4),
            life: rnd(10, 18),
            max: 18,
            g: 0.12,
            r: rnd(0.8, 1.6),
            c: [126, 233, 218],
            kind: 'spark',
          });
        }
        break;
      }
      case 'overload': {
        audio.overload();
        for (let i = 0; i < 48; i++) {
          const a = rnd(0, Math.PI * 2);
          const s = rnd(0.6, 4.2);
          this.particles.push({
            x: fx.x,
            y: fx.y,
            vx: Math.cos(a) * s,
            vy: Math.sin(a) * s - rnd(0, 1.2),
            life: rnd(16, 40),
            max: 40,
            g: 0.1,
            r: rnd(1.4, 3.6),
            c: i % 3 === 0 ? [255, 230, 140] : i % 3 === 1 ? [255, 130, 50] : [90, 96, 104],
            kind: i % 4 === 0 ? 'smoke' : 'fire',
          });
        }
        this.shake = 8;
        break;
      }
      case 'shatter': {
        audio.shatter();
        // A robot breaking apart: metal shards plus a couple of teal sparks.
        for (let i = 0; i < 18; i++) {
          const a = rnd(-Math.PI, 0);
          const s = rnd(0.6, 2.8);
          const teal = i % 5 === 0;
          this.particles.push({
            x: fx.x,
            y: fx.y - 4,
            vx: Math.cos(a) * s,
            vy: Math.sin(a) * s,
            life: rnd(14, 30),
            max: 30,
            g: 0.22,
            r: rnd(1, 2.4),
            c: teal ? [94, 234, 212] : [150, 162, 176],
            kind: teal ? 'spark' : 'debris',
          });
        }
        this.shake = 3;
        break;
      }
      case 'splash': {
        audio.splash();
        for (let i = 0; i < 18; i++) {
          const a = rnd(-Math.PI * 0.85, -Math.PI * 0.15);
          const s = rnd(0.8, 3);
          this.particles.push({
            x: fx.x,
            y: fx.y,
            vx: Math.cos(a) * s,
            vy: Math.sin(a) * s,
            life: rnd(16, 32),
            max: 32,
            g: 0.18,
            r: rnd(1, 2.6),
            c: [150, 240, 120],
            kind: 'coolant',
          });
        }
        break;
      }
      case 'hazard': {
        audio.hazard();
        for (let i = 0; i < 22; i++) {
          const a = rnd(0, Math.PI * 2);
          const s = rnd(0.5, 3);
          const spark = i % 2 === 0;
          this.particles.push({
            x: fx.x,
            y: fx.y - 4,
            vx: Math.cos(a) * s,
            vy: Math.sin(a) * s,
            life: rnd(12, 26),
            max: 26,
            g: 0.16,
            r: rnd(1, 2.6),
            c: spark ? [255, 150, 70] : [150, 162, 176],
            kind: spark ? 'spark' : 'debris',
          });
        }
        this.shake = 4;
        break;
      }
      case 'rescue': {
        audio.rescue();
        for (let i = 0; i < 24; i++) {
          const a = rnd(0, Math.PI * 2);
          const s = rnd(0.3, 1.8);
          this.particles.push({
            x: fx.x,
            y: fx.y - 4,
            vx: Math.cos(a) * s,
            vy: -rnd(0.4, 2),
            life: rnd(20, 40),
            max: 40,
            g: -0.02,
            r: rnd(1, 2.2),
            c: i % 2 === 0 ? [126, 233, 218] : [255, 200, 120],
            kind: 'spark',
          });
        }
        break;
      }
    }
  }

  update(): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.g;
      p.vx *= 0.99;
      p.life--;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
  }

  draw(ctx: CanvasRenderingContext2D, cam: Camera): void {
    ctx.save();
    for (const p of this.particles) {
      const a = Math.max(0, p.life / p.max);
      const x = worldToScreenX(cam, p.x);
      const y = worldToScreenY(cam, p.y);
      const r = p.r * cam.zoom * (0.6 + a * 0.6);
      if (p.kind === 'smoke') {
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = `rgba(${p.c[0]},${p.c[1]},${p.c[2]},${a * 0.4})`;
      } else if (p.kind === 'debris' || p.kind === 'coolant') {
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = `rgba(${p.c[0]},${p.c[1]},${p.c[2]},${a})`;
      } else {
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = `rgba(${p.c[0]},${p.c[1]},${p.c[2]},${a})`;
      }
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
