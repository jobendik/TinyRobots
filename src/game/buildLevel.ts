import { createMask } from '../core/mask';
import { GADGET_ORDER } from '../core/gadgets';
import type { GadgetId, SimEnv } from '../core/types';
import { createPainter } from '../render/painter';
import type { LevelDef } from '../levels/types';
import type { GameState } from './state';

/** Build a full, zeroed gadget inventory, then overlay the level's amounts. */
function buildInventory(def: LevelDef): Record<GadgetId, number> {
  const inv = {} as Record<GadgetId, number>;
  for (const id of GADGET_ORDER) inv[id] = def.gadgets[id] ?? 0;
  return inv;
}

/**
 * Bake an industrial finish into the painted terrain: metal grain (noise),
 * a lit top edge along every exposed surface, and faint panel seams. The alpha
 * channel is preserved so it can be rasterised into the collision mask.
 */
function bakeTexture(tctx: CanvasRenderingContext2D, W: number, H: number): void {
  const img = tctx.getImageData(0, 0, W, H);
  const d = img.data;

  // Metal grain.
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] > 8) {
      const n = (Math.random() * 22 - 11) | 0;
      d[i] = Math.max(0, Math.min(255, d[i] + n));
      d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + n));
      d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + n));
      d[i + 3] = 255;
    }
  }

  // Lit top edge — a cool, slightly energised highlight on each exposed crest.
  for (let x = 0; x < W; x++) {
    for (let y = 0; y < H; y++) {
      const idx = (y * W + x) * 4;
      if (d[idx + 3] > 8) {
        for (let k = 0; k < 3; k++) {
          const j = ((y + k) * W + x) * 4;
          const t = 1 - k / 3;
          d[j] = Math.max(0, d[j] - 8 * t);
          d[j + 1] = Math.min(255, d[j + 1] + 22 * t);
          d[j + 2] = Math.min(255, d[j + 2] + 26 * t);
        }
        d[idx] = Math.min(255, d[idx] + 26);
        d[idx + 1] = Math.min(255, d[idx + 1] + 46);
        d[idx + 2] = Math.min(255, d[idx + 2] + 52);
        break;
      }
    }
  }

  tctx.putImageData(img, 0, 0);

  // Panel seams — only drawn where terrain already exists.
  tctx.save();
  tctx.globalCompositeOperation = 'source-atop';
  tctx.strokeStyle = 'rgba(8,12,20,0.22)';
  tctx.lineWidth = 1;
  for (let y = 14; y < H; y += 16) {
    tctx.beginPath();
    tctx.moveTo(0, y + 0.5);
    tctx.lineTo(W, y + 0.5);
    tctx.stroke();
  }
  tctx.strokeStyle = 'rgba(8,12,20,0.16)';
  for (let x = 40; x < W; x += 64) {
    tctx.beginPath();
    tctx.moveTo(x + 0.5, 0);
    tctx.lineTo(x + 0.5, H);
    tctx.stroke();
  }
  tctx.restore();
}

/** Construct a ready-to-play {@link GameState} from a level definition. */
export function buildLevel(def: LevelDef, levelIndex: number): GameState {
  const W = def.W;
  const H = def.H;

  const terrain = document.createElement('canvas');
  terrain.width = W;
  terrain.height = H;
  const tctx = terrain.getContext('2d')!;
  def.paint(createPainter(tctx), W, H);
  bakeTexture(tctx, W, H);

  // Derive the collision mask from terrain opacity.
  const mask = createMask(W, H);
  const alpha = tctx.getImageData(0, 0, W, H).data;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (alpha[(y * W + x) * 4 + 3] > 128) mask.data[y * W + x] = 1;
    }
  }

  const env: SimEnv = {
    bounds: { w: W, h: H },
    portalZone: {
      x: def.portal.x - def.portal.w / 2,
      y: def.portal.y,
      w: def.portal.w,
      h: def.portal.h,
    },
    coolant: (def.coolant ?? []).map((c) => ({ ...c })),
    hazards: (def.hazards ?? []).map((h) => ({ ...h })),
    shields: [],
    edits: [],
    fx: [],
  };

  const gadgets = buildInventory(def);
  const gadgetsMax = { ...gadgets };
  const firstAvailable = GADGET_ORDER.find((id) => gadgets[id] > 0) ?? 'bridge';

  return {
    def,
    levelIndex,
    W,
    H,
    terrain,
    tctx,
    mask,
    env,
    gadgets,
    gadgetsMax,
    robots: [],
    spawned: 0,
    saved: 0,
    lost: 0,
    total: def.total,
    needed: def.needed,
    released: false,
    releaseRate: def.rate,
    releaseAcc: 0,
    timeLeft: def.time,
    timeAcc: 0,
    armed: firstAvailable,
    hoverId: null,
    paused: false,
    fast: false,
    selfDestruct: false,
    sdAcc: 0,
    status: 'briefing',
  };
}

/** Apply queued terrain edits to the visual terrain canvas. */
export function applyEdits(g: GameState): void {
  const tc = g.tctx;
  for (const e of g.env.edits) {
    if (e.type === 'clearRect') {
      tc.clearRect(e.x, e.y, e.w, e.h);
    } else if (e.type === 'clearCircle') {
      tc.save();
      tc.beginPath();
      tc.arc(e.cx, e.cy, e.r, 0, Math.PI * 2);
      tc.globalCompositeOperation = 'destination-out';
      tc.fill();
      tc.restore();
    } else if (e.type === 'plank') {
      // Bridge planks: a bright catwalk grate the robots weld into place.
      const grad = tc.createLinearGradient(0, e.y, 0, e.y + e.h);
      grad.addColorStop(0, '#7fe9da');
      grad.addColorStop(1, '#2a8f86');
      tc.fillStyle = grad;
      tc.fillRect(e.x, e.y, e.w, e.h);
      tc.fillStyle = 'rgba(10,30,30,.5)';
      tc.fillRect(e.x, e.y + e.h - 1, e.w, 1);
    }
  }
  g.env.edits.length = 0;
}
