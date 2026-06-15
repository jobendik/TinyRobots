/**
 * Shared data model for the Tiny Robots simulation core.
 *
 * Nothing in this file touches the DOM. The renderer mirrors the terrain
 * mutations the core records in {@link SimEnv.edits} and spawns visual effects
 * from {@link SimEnv.fx}.
 */

/** Behavioural state of a single robot. */
export type RobotState =
  | 'WALK' // marches forward, climbs small slopes, falls off ledges
  | 'FALL' // dropping under gravity
  | 'HOVER' // Hover Fan deployed — descending slowly and safely
  | 'CLIMB' // Magnetic Boots — scaling a vertical surface
  | 'SHIELD' // Shield Generator — stationary, turns other robots around
  | 'BRIDGE' // Bridge Kit — laying a walkway forward/up
  | 'DRILL' // Drill Arm — boring a horizontal tunnel
  | 'TUNNEL' // Tunnel Tool — digging diagonally downward
  | 'BORE' // Ground Bore — digging straight down
  | 'RESCUED' // reached the extraction portal (success animation)
  | 'SHATTER' // fatal fall (destruction animation)
  | 'DISSOLVE' // fell into toxic coolant (destruction animation)
  | 'CRUSHED'; // caught by a hazard such as crushing machinery (destruction);

/** Final fate of a robot once removed from the simulation. */
export type RobotOutcome = 'rescued' | 'lost' | null;

/** Stable identifiers for the eight robot gadgets. */
export type GadgetId =
  | 'magboots' // Magnetic Boots  (vertical climbing)
  | 'hoverfan' // Hover Fan       (safe descent)
  | 'shield' // Shield Generator  (traffic controller)
  | 'bridge' // Bridge Kit        (build a walkway)
  | 'drill' // Drill Arm          (horizontal tunnel)
  | 'tunnel' // Tunnel Tool       (diagonal-down dig)
  | 'bore' // Ground Bore         (straight-down dig)
  | 'overload'; // Overload Charge (self-destruct, clears terrain)

/** A single robot in the swarm. */
export interface Robot {
  id: number;
  x: number;
  y: number; // foot position
  dir: 1 | -1; // facing / travel direction
  state: RobotState;
  fallDist: number; // accumulated fall distance (for fatal-fall checks)
  frame: number; // animation frame counter

  actTimer: number; // cadence counter for timed gadget actions
  buildCount: number; // planks laid by an active Bridge Kit

  /** Permanent passive gadgets, once installed. */
  hasMagBoots: boolean;
  hasHoverFan: boolean;

  /** Overload Charge fuse, in ticks; null while unarmed. */
  fuseTicks: number | null;

  shrug: number; // brief "out of materials" reaction timer
  hazardKind?: HazardKind; // which hazard destroyed it (for fx)

  removed: boolean;
  outcome: RobotOutcome;
}

/** Axis-aligned rectangle in world space. */
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Hazard categories present in the industrial facility. */
export type HazardKind = 'crusher' | 'laser' | 'electric' | 'shredder';

/** A destructive hazard zone (crushing machinery, laser cutters, …). */
export interface Hazard extends Rect {
  kind: HazardKind;
}

/** Live shield projector recorded each tick so walkers can react to it. */
export interface ShieldField {
  id: number;
  x: number;
  y: number;
}

/** Collision mask — 1 = solid terrain, 0 = open space. */
export interface CollisionMask {
  w: number;
  h: number;
  data: Uint8Array;
}

/** A terrain mutation the renderer must mirror onto its visual canvas. */
export type TerrainEdit =
  | { type: 'clearRect'; x: number; y: number; w: number; h: number }
  | { type: 'clearCircle'; cx: number; cy: number; r: number }
  | { type: 'plank'; x: number; y: number; w: number; h: number };

/** A transient visual/audio effect the renderer should play. */
export interface SimEffect {
  type:
    | 'spark'
    | 'weld'
    | 'overload'
    | 'shatter'
    | 'splash'
    | 'hazard'
    | 'rescue';
  x: number;
  y: number;
  dir?: number;
  kind?: HazardKind;
}

/**
 * The simulation environment a robot reads from and writes to each tick.
 * The renderer supplies geometry (bounds, portal, coolant, hazards) and drains
 * `edits`/`fx` after every tick.
 */
export interface SimEnv {
  bounds: { w: number; h: number };
  /** Extraction/charging portal zone. */
  portalZone: Rect;
  /** Toxic coolant pools (instant loss). */
  coolant: Rect[];
  /** Destructive hazards. */
  hazards: Hazard[];
  /** Active shield projectors this tick. */
  shields: ShieldField[];
  /** Terrain mutations recorded this tick. */
  edits: TerrainEdit[];
  /** Visual/audio effects requested this tick. */
  fx: SimEffect[];
}
