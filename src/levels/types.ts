import type { GadgetId, Hazard, Rect } from '../core/types';

/** An RGB tint used by the terrain painter. */
export interface TerrainHue {
  r: number;
  g: number;
  b: number;
}

/**
 * Drawing surface handed to a level's `paint` routine. Geometry drawn here is
 * the single source of truth: the renderer rasterises the opaque pixels into
 * the collision mask, so what you paint is exactly what robots collide with.
 */
export interface LevelPainter {
  plate: TerrainHue; // default steel plating
  dark: TerrainHue; // recessed / shadowed structure
  mid: TerrainHue; // mid-tone bulkhead
  shelf: TerrainHue; // catwalks / platforms
  rect(x: number, y: number, w: number, h: number, hue?: TerrainHue): void;
  poly(points: ReadonlyArray<readonly [number, number]>, hue?: TerrainHue): void;
}

/**
 * A complete level definition. Pure data + a geometry painter, with no DOM
 * dependency, so the same definitions can drive a headless test harness.
 */
export interface LevelDef {
  /** Display name shown in the HUD and level select. */
  name: string;
  /** One-line objective hint surfaced on the briefing screen. */
  brief: string;
  /** World dimensions in pixels. */
  W: number;
  H: number;
  /** Drop-pod position (robots emerge here). */
  pod: { x: number; y: number };
  /** Extraction/charging portal. `x` is the horizontal CENTRE of the zone. */
  portal: Rect;
  /** Total robots that will emerge from the pod. */
  total: number;
  /** Robots that must reach the portal to clear the level. */
  needed: number;
  /** Initial release rate (1-99). */
  rate: number;
  /** Mission timer, in seconds. */
  time: number;
  /** Available gadget inventory for this level. */
  gadgets: Partial<Record<GadgetId, number>>;
  /** Toxic coolant pools (instant loss on contact). */
  coolant?: Rect[];
  /** Destructive hazards (crushers, lasers, …). */
  hazards?: Hazard[];
  /** Paint the level geometry. */
  paint(p: LevelPainter, W: number, H: number): void;
}
