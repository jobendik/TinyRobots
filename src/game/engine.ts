import { TICKS_PER_SECOND } from '../core/constants';
import { makeRobot } from '../core/robot';
import { updateRobot } from '../core/simulation';
import type { ParticleSystem } from '../render/particles';
import type { AudioEngine } from './audio';
import { applyEdits } from './buildLevel';
import type { GameState } from './state';

/** Milliseconds per simulation tick. */
export const STEP_MS = 1000 / TICKS_PER_SECOND;

/**
 * Begin the emergency self-destruct: the mission timer has run out (or the
 * player triggered it), so every remaining robot arms an Overload Charge in
 * sequence and the level winds down.
 */
export function startSelfDestruct(g: GameState, audio: AudioEngine): void {
  if (g.selfDestruct) return;
  g.selfDestruct = true;
  audio.deny();
}

/** Advance the whole simulation by one tick. */
export function tick(g: GameState, particles: ParticleSystem, audio: AudioEngine): void {
  if (g.status !== 'playing') return;

  // Mission timer.
  g.timeAcc += STEP_MS;
  if (g.timeAcc >= 1000) {
    g.timeAcc -= 1000;
    g.timeLeft--;
    if (g.timeLeft <= 0) {
      g.timeLeft = 0;
      startSelfDestruct(g, audio);
    }
  }

  // Release robots from the drop pod.
  if (g.released && g.spawned < g.total) {
    const interval = Math.max(3, Math.round((100 - g.releaseRate) * 0.6));
    g.releaseAcc += 1;
    if (g.releaseAcc >= interval) {
      g.releaseAcc = 0;
      g.robots.push(makeRobot(g.def.pod.x, g.def.pod.y, 1));
      g.spawned++;
    }
  }

  // Self-destruct: arm Overload Charges one robot at a time.
  if (g.selfDestruct) {
    g.sdAcc++;
    if (g.sdAcc >= 2) {
      g.sdAcc = 0;
      const next = g.robots.find((r) => !r.removed && r.fuseTicks == null);
      if (next) next.fuseTicks = Math.round(0.6 * TICKS_PER_SECOND);
    }
  }

  // Snapshot active shield projectors so walkers can react this tick.
  g.env.shields = g.robots
    .filter((r) => !r.removed && r.state === 'SHIELD')
    .map((r) => ({ id: r.id, x: r.x, y: r.y }));

  for (const r of g.robots) {
    if (r.removed) continue;
    updateRobot(r, g.mask, g.env);
    if (r.removed) {
      if (r.outcome === 'rescued') g.saved++;
      else g.lost++;
    }
  }

  // Drain effects and terrain edits for the renderer.
  for (const f of g.env.fx) particles.spawn(f, audio);
  g.env.fx.length = 0;
  applyEdits(g);

  // Resolve win / loss once the swarm is fully accounted for.
  const live = g.robots.filter((r) => !r.removed).length;
  if (g.spawned >= g.total && live === 0) {
    g.status = g.saved >= g.needed ? 'won' : 'lost';
  }
}
