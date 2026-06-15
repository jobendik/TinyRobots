/**
 * Simulation tunables for the Tiny Robots core.
 *
 * These govern the deterministic physics/behaviour of every robot. They are
 * intentionally DOM-free so the exact same numbers drive both the game and any
 * headless test harness. All distances are in world pixels; all durations are
 * in simulation ticks (see {@link TICKS_PER_SECOND}).
 */
export const SIM = {
  /** Sim ticks per second. The render loop steps the world at this rate. */
  TICKS_PER_SECOND: 30,

  ROBOT_H: 12, // body height, px (foot -> top of head)
  ROBOT_HALFW: 3, // half collision width for boring

  MAX_STEP_UP: 6, // walkable slope per step (climb without a gadget)
  MAX_STEP_DOWN: 4, // walkable downslope per step
  FALL_STEP: 2, // px/tick while falling
  HOVER_STEP: 1, // px/tick once the hover fan deploys
  HOVER_TRIGGER: 16, // fall distance at which the hover fan kicks in
  FATAL_FALL: 72, // fall distance that shatters an unprotected robot

  BRIDGE_PLANKS: 12, // planks a Bridge Kit can lay before exhausting
  PLANK_LEN: 6, // plank length, px
  PLANK_RISE: 2, // vertical rise per plank
  BRIDGE_TICKS: 9, // ticks between planks

  DRILL_STRIDE: 2, // px advanced per drill bite (horizontal)
  DRILL_TICKS: 5,
  TUNNEL_TICKS: 6, // diagonal-down tunnelling cadence
  BORE_TICKS: 5, // straight-down boring cadence

  OVERLOAD_R: 14, // blast radius of an Overload Charge
  OVERLOAD_FUSE_SEC: 5, // countdown before detonation

  RESCUE_FRAMES: 22, // animation frames for the rescue (portal) sequence
  DEATH_FRAMES: 26, // animation frames for a destruction sequence
} as const;

/** Convenience alias used throughout the renderer/game layer. */
export const TICKS_PER_SECOND = SIM.TICKS_PER_SECOND;
