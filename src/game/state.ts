import { canAssign } from '../core/gadgets';
import { SIM } from '../core/constants';
import type { CollisionMask, GadgetId, Robot, SimEnv } from '../core/types';
import type { LevelDef } from '../levels/types';

export type GameStatus = 'briefing' | 'playing' | 'won' | 'lost';

/** Full mutable state of one level in progress. */
export interface GameState {
  def: LevelDef;
  levelIndex: number;
  W: number;
  H: number;

  /** Visual terrain canvas (mirrors the collision mask). */
  terrain: HTMLCanvasElement;
  tctx: CanvasRenderingContext2D;
  mask: CollisionMask;
  env: SimEnv;

  /** Remaining and starting gadget inventory. */
  gadgets: Record<GadgetId, number>;
  gadgetsMax: Record<GadgetId, number>;

  robots: Robot[];
  spawned: number;
  saved: number;
  lost: number;
  total: number;
  needed: number;

  released: boolean;
  releaseRate: number;
  releaseAcc: number;

  timeLeft: number;
  timeAcc: number;

  armed: GadgetId;
  hoverId: number | null;

  paused: boolean;
  fast: boolean;
  /** Emergency self-destruct: arm an Overload Charge on every robot in turn. */
  selfDestruct: boolean;
  sdAcc: number;

  status: GameStatus;
}

/** Count of robots still in play (emerged or yet to emerge). */
export function robotsInPlay(g: GameState): number {
  return g.total - g.spawned + g.robots.filter((r) => !r.removed).length;
}

/** Whether the currently armed gadget can be installed on the given robot. */
export function canAssignArmed(g: GameState, robot: Robot): boolean {
  return g.gadgets[g.armed] > 0 && canAssign(robot, g.armed);
}

/** Find the live robot nearest to a world-space point (within a small radius). */
export function findRobotAt(g: GameState, wx: number, wy: number): Robot | null {
  let best: Robot | null = null;
  let bestD = 14 * 14;
  for (const r of g.robots) {
    if (r.removed) continue;
    const dx = r.x - wx;
    const dy = r.y - SIM.ROBOT_H / 2 - wy;
    const d = dx * dx + dy * dy;
    if (d < bestD) {
      bestD = d;
      best = r;
    }
  }
  return best;
}
