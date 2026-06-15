import type { Rect } from '../core/types';
import type { LevelDef } from './types';

export type { LevelDef, LevelPainter, TerrainHue } from './types';

/**
 * Portal helper: a robot standing on ground whose top row is `groundTop` has
 * its foot at `groundTop - 1`. This returns a portal zone resting on that
 * ground, with `x` as the horizontal centre.
 */
function portalOnGround(x: number, groundTop: number): Rect {
  return { x, y: groundTop - 16, w: 26, h: 20 };
}

/**
 * Campaign levels. Geometry is the single source of truth (the painter output
 * is rasterised into the collision mask). Each level's solution is noted so the
 * tuning stays intentional.
 */
export const LEVELS: LevelDef[] = [
  // L1 — Drill straight through the bulkhead blocking the corridor.
  {
    name: 'First Contact',
    brief: 'Drill through the bulkhead and reach the charging portal.',
    W: 560,
    H: 240,
    pod: { x: 60, y: 150 },
    portal: portalOnGround(500, 190),
    total: 12,
    needed: 6,
    rate: 50,
    time: 240,
    gadgets: { shield: 2, bridge: 4, drill: 4, bore: 2 },
    paint(P, W) {
      P.rect(0, 190, W, 50); // continuous deck plating (top y=190)
      P.rect(270, 130, 34, 60, P.dark); // blocking bulkhead (too tall to step over)
      P.rect(0, 70, 110, 14, P.shelf); // drop-pod gantry
    },
  },

  // L2 — Bore through the deck and drop (with a Hover Fan) into the sublevel.
  {
    name: 'Sublevel Access',
    brief: 'Bore through the floor and descend safely to the sublevel portal.',
    W: 600,
    H: 240,
    pod: { x: 60, y: 80 },
    portal: portalOnGround(300, 200),
    total: 14,
    needed: 9,
    rate: 50,
    time: 240,
    gadgets: { hoverfan: 2, shield: 1, bridge: 2, bore: 6 },
    paint(P, W) {
      P.rect(0, 120, W, 30, P.mid); // upper deck (top y=120, 30px thick)
      P.rect(0, 200, W, 40); // sublevel floor (portal rests here)
      P.rect(0, 52, 110, 14, P.shelf); // drop-pod gantry
      P.rect(0, 150, 18, 50, P.dark); // chamber walls (containment)
      P.rect(W - 18, 150, 18, 50, P.dark);
    },
  },

  // L3 — Magnetic Boots up the shaft wall, Hover Fan down the far side.
  {
    name: 'The Long Climb',
    brief: 'Scale the shaft with Magnetic Boots, then drift down to the portal.',
    W: 720,
    H: 300,
    pod: { x: 55, y: 200 },
    portal: portalOnGround(640, 250),
    total: 16,
    needed: 10,
    rate: 45,
    time: 280,
    gadgets: { magboots: 16, hoverfan: 16, bridge: 4 },
    paint(P, W) {
      P.rect(0, 250, 300, 50); // left deck (x0..299, top y250)
      P.rect(340, 250, W - 340, 50); // right deck (x340.., flush with shaft)
      P.rect(300, 70, 40, 180, P.mid); // shaft wall (x300..339, y70..249)
      P.rect(0, 240, 90, 10, P.shelf); // drop-pod gantry
    },
  },

  // L4 — Bridge the toxic coolant channel separating the two decks.
  {
    name: 'Coolant Crossing',
    brief: 'Span the toxic coolant channel with a Bridge Kit.',
    W: 760,
    H: 240,
    pod: { x: 55, y: 150 },
    portal: portalOnGround(680, 190),
    total: 20,
    needed: 10,
    rate: 45,
    time: 300,
    gadgets: {
      magboots: 2,
      hoverfan: 2,
      overload: 4,
      shield: 4,
      bridge: 10,
      drill: 2,
      bore: 2,
    },
    coolant: [{ x: 400, y: 204, w: 12, h: 36 }],
    paint(P, W) {
      P.rect(0, 190, 400, 50); // left deck (x0..399)
      P.rect(412, 190, W - 412, 50); // right deck (x412..)
      P.rect(0, 130, 90, 10, P.shelf); // drop-pod gantry
    },
  },

  // L5 — Bridge a crusher pit, then drill the bulkhead beyond it.
  {
    name: 'Hazard Bay',
    brief: 'Bridge the crusher pit, then drill through to the portal.',
    W: 680,
    H: 240,
    pod: { x: 55, y: 150 },
    portal: portalOnGround(610, 190),
    total: 18,
    needed: 9,
    rate: 42,
    time: 300,
    gadgets: { bridge: 8, drill: 4, shield: 3, magboots: 3, hoverfan: 3 },
    hazards: [{ x: 188, y: 204, w: 16, h: 36, kind: 'crusher' }],
    paint(P, W) {
      P.rect(0, 190, 188, 50); // left deck up to the crusher pit
      P.rect(204, 190, W - 204, 50); // deck resumes past the pit
      P.rect(360, 130, 34, 60, P.dark); // blocking bulkhead (drill through)
      P.rect(0, 130, 90, 10, P.shelf); // drop-pod gantry
    },
  },

  // L6 — Finale: climb the reactor shaft, drift down, then bridge a laser
  // cutter and a coolant moat to reach the core portal.
  {
    name: 'Reactor Core',
    brief: 'Climb, drift down, and bridge the laser and coolant to the core.',
    W: 780,
    H: 300,
    pod: { x: 55, y: 200 },
    portal: portalOnGround(700, 250),
    total: 16,
    needed: 8,
    rate: 38,
    time: 320,
    gadgets: { magboots: 16, hoverfan: 16, bridge: 12, shield: 4, overload: 3 },
    coolant: [{ x: 640, y: 264, w: 12, h: 36 }],
    hazards: [{ x: 500, y: 264, w: 14, h: 36, kind: 'laser' }],
    paint(P, W) {
      P.rect(0, 250, 300, 50); // left deck (pod side)
      P.rect(300, 80, 40, 170, P.mid); // reactor shaft wall (climb this)
      P.rect(340, 250, 160, 50); // landing deck (x340..499)
      P.rect(514, 250, 126, 50); // deck between laser and coolant (x514..639)
      P.rect(652, 250, W - 652, 50); // core deck with the portal (x652..)
      P.rect(0, 240, 90, 10, P.shelf); // drop-pod gantry
    },
  },
];
