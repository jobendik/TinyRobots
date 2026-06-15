import type { GameState } from '../game/state';
import type { ParticleSystem } from './particles';
import { Background } from './background';
import { drawCoolant, drawHazards, drawPod, drawPortal } from './environment';
import { drawRobot } from './robot';
import { drawReticle, type MouseState } from './reticle';
import { drawMinimap } from './minimap';
import type { Camera } from './camera';

/**
 * Composites a single frame: parallax backdrop, portal glow, baked terrain,
 * coolant/hazards, drop pod, the robot swarm, particles, the cursor reticle,
 * a vignette, and finally the minimap. Owns only the (stateful) backdrop.
 */
export class Renderer {
  private readonly background = new Background();

  render(
    ctx: CanvasRenderingContext2D,
    mctx: CanvasRenderingContext2D,
    miniW: number,
    miniH: number,
    g: GameState,
    cam: Camera,
    particles: ParticleSystem,
    mouse: MouseState,
    t: number,
  ): void {
    // Screen shake (decays each frame).
    let ox = 0;
    let oy = 0;
    if (particles.shake > 0) {
      ox = (Math.random() - 0.5) * particles.shake;
      oy = (Math.random() - 0.5) * particles.shake;
      particles.shake *= 0.85;
      if (particles.shake < 0.3) particles.shake = 0;
    }

    ctx.save();
    ctx.translate(ox, oy);

    this.background.draw(ctx, cam, t);
    drawPortal(ctx, g, cam, t);

    // Baked terrain (nearest-neighbour for crisp plating).
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(g.terrain, 0, 0, g.W, g.H, -cam.camX, -cam.camY, g.W * cam.zoom, g.H * cam.zoom);
    ctx.imageSmoothingEnabled = true;

    drawCoolant(ctx, g, cam, t);
    drawHazards(ctx, g, cam, t);
    drawPod(ctx, g, cam);

    for (const r of g.robots) {
      if (!r.removed) drawRobot(ctx, r, cam, t);
    }

    particles.draw(ctx, cam);
    drawReticle(ctx, g, cam, mouse, t);

    // Vignette.
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    const vg = ctx.createRadialGradient(
      cam.vw / 2,
      cam.vh / 2,
      cam.vh * 0.3,
      cam.vw / 2,
      cam.vh / 2,
      cam.vh * 0.85,
    );
    vg.addColorStop(0, 'rgba(255,255,255,1)');
    vg.addColorStop(1, 'rgba(64,74,104,1)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, cam.vw, cam.vh);
    ctx.restore();

    ctx.restore();

    drawMinimap(mctx, miniW, miniH, g, cam);
  }
}
