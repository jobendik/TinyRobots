import type { Camera } from './camera';

interface Mote {
  x: number;
  y: number;
  s: number;
  sp: number;
}
interface WarnLight {
  x: number;
  y: number;
  k: number;
  phase: number;
}

/**
 * Animated industrial-facility backdrop: a deep gradient, two parallax layers
 * of machinery silhouettes with lit windows, sagging ceiling pipes, blinking
 * warning lights, and drifting embers. Pure decoration — never collidable.
 */
export class Background {
  private readonly motes: Mote[] = Array.from({ length: 64 }, () => ({
    x: Math.random(),
    y: Math.random(),
    s: Math.random() * 1.6 + 0.4,
    sp: Math.random() * 0.2 + 0.05,
  }));
  private readonly lights: WarnLight[] = Array.from({ length: 7 }, (_, i) => ({
    x: (i + 0.5) / 7,
    y: 0.18 + Math.random() * 0.5,
    k: 0.3 + Math.random() * 0.3,
    phase: Math.random() * Math.PI * 2,
  }));

  draw(ctx: CanvasRenderingContext2D, cam: Camera, t: number): void {
    const w = cam.vw;
    const h = cam.vh;

    // Deep facility gradient.
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#0a0f1a');
    sky.addColorStop(0.5, '#0c1424');
    sky.addColorStop(1, '#06080f');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Parallax machinery skylines (back -> front).
    this.drawMachineLayer(ctx, cam, { k: 0.18, col: '#0e1626', base: 0.34, n: 5, win: 'rgba(80,140,200,0.10)' });
    this.drawMachineLayer(ctx, cam, { k: 0.4, col: '#121d31', base: 0.55, n: 7, win: 'rgba(120,200,255,0.16)' });

    // Ceiling pipes / cabling.
    this.drawCeilingPipes(ctx, cam);

    // Blinking warning lights.
    ctx.save();
    for (const L of this.lights) {
      const lx = (L.x * w - cam.camX * L.k * 0.5 + w) % w;
      const ly = L.y * h * 0.6;
      const on = 0.2 + 0.8 * Math.pow(Math.max(0, Math.sin(t * 2 + L.phase)), 6);
      ctx.globalCompositeOperation = 'lighter';
      const gr = ctx.createRadialGradient(lx, ly, 0, lx, ly, 18);
      gr.addColorStop(0, `rgba(255,120,80,${0.5 * on})`);
      gr.addColorStop(1, 'rgba(255,120,80,0)');
      ctx.fillStyle = gr;
      ctx.beginPath();
      ctx.arc(lx, ly, 18, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Drifting embers / dust.
    ctx.fillStyle = 'rgba(190,205,255,0.25)';
    for (const m of this.motes) {
      const mx = (m.x * w + t * m.sp * 12) % w;
      const my = m.y * h + Math.sin(t * m.sp + m.x * 6) * 6;
      ctx.globalAlpha = 0.08 + 0.1 * Math.sin(t * 2 + m.x * 10);
      ctx.beginPath();
      ctx.arc(mx, my, m.s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  private drawMachineLayer(
    ctx: CanvasRenderingContext2D,
    cam: Camera,
    L: { k: number; col: string; base: number; n: number; win: string },
  ): void {
    const w = cam.vw;
    const h = cam.vh;
    const span = w + 260;
    const off = -cam.camX * L.k;
    ctx.save();
    for (let i = -1; i <= L.n; i++) {
      const bx = i * (span / L.n) + (off % (span / L.n));
      const bw = (span / L.n) * 0.74;
      const bh = h * (1 - L.base) * (0.6 + ((i * 37) % 5) / 5);
      const by = h - bh;
      ctx.fillStyle = L.col;
      ctx.fillRect(bx, by, bw, bh);
      // a stack / chimney
      ctx.fillRect(bx + bw * 0.2, by - h * 0.06, bw * 0.12, h * 0.06);
      ctx.fillRect(bx + bw * 0.6, by - h * 0.1, bw * 0.08, h * 0.1);
      // lit windows
      ctx.fillStyle = L.win;
      for (let wx = 0; wx < 3; wx++) {
        for (let wy = 0; wy < 4; wy++) {
          if ((i + wx * 3 + wy * 7) % 3 === 0) {
            ctx.fillRect(bx + bw * (0.18 + wx * 0.26), by + bh * (0.12 + wy * 0.2), bw * 0.12, bh * 0.08);
          }
        }
      }
    }
    ctx.restore();
  }

  private drawCeilingPipes(ctx: CanvasRenderingContext2D, cam: Camera): void {
    const w = cam.vw;
    const off = -cam.camX * 0.3;
    ctx.save();
    ctx.lineCap = 'round';
    const pipes = [
      { y: 14, col: '#16223a', wdt: 6 },
      { y: 30, col: '#121c30', wdt: 4 },
    ];
    for (const p of pipes) {
      ctx.strokeStyle = p.col;
      ctx.lineWidth = p.wdt;
      ctx.beginPath();
      ctx.moveTo(-20, p.y);
      for (let x = 0; x <= w + 40; x += 60) {
        ctx.lineTo(x, p.y + Math.sin((x + off) * 0.02) * 3);
      }
      ctx.stroke();
      // hangers
      ctx.fillStyle = p.col;
      for (let x = ((off % 120) + 120) % 120; x < w; x += 120) {
        ctx.fillRect(x, 0, 2, p.y);
      }
    }
    ctx.restore();
  }
}
