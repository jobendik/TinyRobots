import { SIM } from './constants';
import { isSolid, setSolid, clearSolid } from './mask';
import type { CollisionMask, Robot, SimEnv, SimEffect, TerrainEdit } from './types';

/**
 * Per-state behaviour for a robot. Each function advances one robot by a single
 * tick given the collision mask and environment. Terrain edits and effects are
 * recorded on `env` for the renderer to mirror.
 *
 * The maths here is deliberately preserved from the original tuned simulation —
 * only the vocabulary is robot/gadget themed.
 */

const flip = (d: 1 | -1): 1 | -1 => (d === 1 ? -1 : 1);

function pushEdit(env: SimEnv, e: TerrainEdit): void {
  env.edits.push(e);
}
function pushFx(env: SimEnv, f: SimEffect): void {
  env.fx.push(f);
}

const TERMINAL: ReadonlySet<Robot['state']> = new Set([
  'RESCUED',
  'DISSOLVE',
  'SHATTER',
  'CRUSHED',
]);

/** Check whether a robot has entered the portal, coolant, or a hazard. */
export function checkZones(robot: Robot, env: SimEnv): void {
  if (robot.removed || TERMINAL.has(robot.state)) return;

  const p = env.portalZone;
  if (
    p &&
    robot.x >= p.x &&
    robot.x < p.x + p.w &&
    robot.y >= p.y &&
    robot.y <= p.y + p.h
  ) {
    robot.state = 'RESCUED';
    robot.frame = 0;
    pushFx(env, { type: 'rescue', x: robot.x, y: robot.y });
    return;
  }

  for (const c of env.coolant) {
    if (
      robot.x >= c.x &&
      robot.x < c.x + c.w &&
      robot.y >= c.y &&
      robot.y <= c.y + c.h
    ) {
      robot.state = 'DISSOLVE';
      robot.frame = 0;
      pushFx(env, { type: 'splash', x: robot.x, y: c.y });
      return;
    }
  }

  for (const h of env.hazards) {
    if (
      robot.x >= h.x &&
      robot.x < h.x + h.w &&
      robot.y >= h.y - 2 &&
      robot.y <= h.y + h.h
    ) {
      robot.state = 'CRUSHED';
      robot.frame = 0;
      robot.hazardKind = h.kind;
      pushFx(env, { type: 'hazard', x: robot.x, y: robot.y, kind: h.kind });
      return;
    }
  }
}

function startShatter(robot: Robot, env: SimEnv): void {
  robot.state = 'SHATTER';
  robot.frame = 0;
  pushFx(env, { type: 'shatter', x: robot.x, y: robot.y });
}

// --- WALK ------------------------------------------------------------------
export function walk(robot: Robot, m: CollisionMask, env: SimEnv): void {
  // Ground vanished beneath us?
  if (!isSolid(m, robot.x, robot.y + 1)) {
    let found = -1;
    for (let d = 1; d <= SIM.MAX_STEP_DOWN; d++) {
      if (isSolid(m, robot.x, robot.y + d)) {
        found = d;
        break;
      }
    }
    if (found < 0) {
      robot.state = 'FALL';
      robot.fallDist = 0;
      return;
    }
    robot.y += found - 1;
  }

  // Shield projectors turn approaching robots around.
  for (const s of env.shields) {
    if (s.id === robot.id) continue;
    if (Math.abs(s.y - robot.y) < SIM.ROBOT_H && Math.abs(s.x - robot.x) <= 5) {
      if (robot.dir > 0 && robot.x <= s.x) {
        robot.dir = -1;
        robot.frame = 0;
        return;
      }
      if (robot.dir < 0 && robot.x >= s.x) {
        robot.dir = 1;
        robot.frame = 0;
        return;
      }
    }
  }

  const nx = robot.x + robot.dir;
  if (nx < 0 || nx >= env.bounds.w) {
    robot.dir = flip(robot.dir);
    robot.frame = 0;
    return;
  }

  if (isSolid(m, nx, robot.y)) {
    // Obstruction at the foot — measure how tall it is.
    let up = 0;
    while (up <= SIM.MAX_STEP_UP + 2 && isSolid(m, nx, robot.y - up)) up++;
    if (up > SIM.MAX_STEP_UP) {
      if (robot.hasMagBoots) {
        robot.state = 'CLIMB';
        robot.frame = 0;
        return;
      }
      robot.dir = flip(robot.dir);
      robot.frame = 0;
      return;
    }
    robot.x = nx;
    robot.y -= up;
  } else {
    robot.x = nx;
    if (!isSolid(m, robot.x, robot.y + 1)) {
      let found = -1;
      for (let d = 1; d <= SIM.MAX_STEP_DOWN; d++) {
        if (isSolid(m, robot.x, robot.y + d)) {
          found = d;
          break;
        }
      }
      if (found > 0) robot.y += found - 1;
      else {
        robot.state = 'FALL';
        robot.fallDist = 0;
      }
    }
  }
  checkZones(robot, env);
}

// --- FALL ------------------------------------------------------------------
export function fall(robot: Robot, m: CollisionMask, env: SimEnv): void {
  if (robot.hasHoverFan && robot.fallDist >= SIM.HOVER_TRIGGER) {
    robot.state = 'HOVER';
    robot.frame = 0;
  }
  for (let i = 0; i < SIM.FALL_STEP; i++) {
    if (isSolid(m, robot.x, robot.y + 1)) {
      if (robot.fallDist > SIM.FATAL_FALL && !robot.hasHoverFan) {
        startShatter(robot, env);
      } else {
        robot.state = 'WALK';
        robot.frame = 0;
      }
      checkZones(robot, env);
      return;
    }
    robot.y++;
    robot.fallDist++;
  }
  if (robot.y >= env.bounds.h) {
    robot.removed = true;
    robot.outcome = 'lost';
    return;
  }
  checkZones(robot, env);
}

// --- HOVER (Hover Fan) -----------------------------------------------------
export function hover(robot: Robot, m: CollisionMask, env: SimEnv): void {
  for (let i = 0; i < SIM.HOVER_STEP; i++) {
    if (isSolid(m, robot.x, robot.y + 1)) {
      robot.state = 'WALK';
      robot.frame = 0;
      checkZones(robot, env);
      return;
    }
    robot.y++;
  }
  if (robot.y >= env.bounds.h) {
    robot.removed = true;
    robot.outcome = 'lost';
    return;
  }
  checkZones(robot, env);
}

// --- CLIMB (Magnetic Boots) ------------------------------------------------
export function climb(robot: Robot, m: CollisionMask, _env: SimEnv): void {
  const dir = robot.dir;
  if (isSolid(m, robot.x, robot.y - SIM.ROBOT_H)) {
    // Bonked our head on an overhang — peel off and drop.
    robot.dir = flip(dir);
    robot.state = 'FALL';
    robot.fallDist = 0;
    robot.x += robot.dir;
    robot.frame = 0;
    return;
  }
  if (isSolid(m, robot.x + dir, robot.y - SIM.ROBOT_H + 3)) {
    robot.y -= 1; // wall still beside the upper body — keep climbing
  } else {
    // Crested the top.
    robot.x += dir;
    robot.y -= 1;
    robot.state = 'WALK';
    robot.frame = 0;
  }
}

// --- SHIELD (Shield Generator) ---------------------------------------------
export function shield(robot: Robot, m: CollisionMask, _env: SimEnv): void {
  if (!isSolid(m, robot.x, robot.y + 1)) {
    robot.state = 'FALL';
    robot.fallDist = 0;
  }
  // Otherwise stays put; the shield-field animation is frame driven.
}

// --- BRIDGE (Bridge Kit) ---------------------------------------------------
export function bridge(robot: Robot, m: CollisionMask, env: SimEnv): void {
  robot.actTimer++;
  if (robot.actTimer < SIM.BRIDGE_TICKS) return;
  robot.actTimer = 0;

  if (robot.buildCount >= SIM.BRIDGE_PLANKS) {
    robot.state = 'WALK';
    robot.shrug = 12;
    robot.frame = 0;
    return;
  }
  const dir = robot.dir;
  if (robot.x + dir <= 0 || robot.x + dir >= env.bounds.w - 1) {
    robot.dir = flip(dir);
    robot.state = 'WALK';
    robot.frame = 0;
    return;
  }
  if (isSolid(m, robot.x + dir * 2, robot.y - SIM.ROBOT_H + 1)) {
    // Wall ahead at head height — abandon the span.
    robot.dir = flip(dir);
    robot.state = 'WALK';
    robot.frame = 0;
    return;
  }
  const bx = robot.x;
  const by = robot.y;
  const len = SIM.PLANK_LEN;
  for (let i = 0; i < len; i++) {
    setSolid(m, bx + dir * i, by);
    setSolid(m, bx + dir * i, by + 1);
  }
  pushEdit(env, {
    type: 'plank',
    x: dir > 0 ? bx : bx - (len - 1),
    y: by,
    w: len,
    h: 2,
  });
  pushFx(env, { type: 'weld', x: bx + dir * len, y: by });
  robot.x += dir * 2;
  robot.y -= SIM.PLANK_RISE;
  robot.buildCount++;
}

// --- DRILL (Drill Arm — horizontal tunnel) ---------------------------------
export function drill(robot: Robot, m: CollisionMask, env: SimEnv): void {
  if (!isSolid(m, robot.x, robot.y + 1)) {
    robot.state = 'FALL';
    robot.fallDist = 0;
    return;
  }
  robot.actTimer++;
  if (robot.actTimer < SIM.DRILL_TICKS) return;
  robot.actTimer = 0;
  const dir = robot.dir;

  // Fresh wall just beyond the slice we're about to clear?
  let solidAhead = false;
  for (let p = 2; p <= 4 && !solidAhead; p++) {
    for (let dy = -SIM.ROBOT_H + 1; dy <= 0; dy++) {
      if (isSolid(m, robot.x + dir * p, robot.y + dy)) {
        solidAhead = true;
        break;
      }
    }
  }
  if (!solidAhead) {
    robot.state = 'WALK';
    robot.frame = 0;
    return;
  }
  // Clear a body-height slice at/ahead of the foot (leave the floor intact).
  for (let dx = 0; dx <= 3; dx++) {
    for (let dy = -SIM.ROBOT_H + 1; dy <= 0; dy++) {
      clearSolid(m, robot.x + dir * dx, robot.y + dy);
    }
  }
  pushEdit(env, {
    type: 'clearRect',
    x: dir > 0 ? robot.x : robot.x - 3,
    y: robot.y - SIM.ROBOT_H + 1,
    w: 4,
    h: SIM.ROBOT_H,
  });
  pushFx(env, { type: 'spark', x: robot.x + dir * 4, y: robot.y - SIM.ROBOT_H / 2, dir });
  robot.x += dir * SIM.DRILL_STRIDE;
}

// --- TUNNEL (Tunnel Tool — diagonal down) ----------------------------------
export function tunnel(robot: Robot, m: CollisionMask, env: SimEnv): void {
  robot.actTimer++;
  if (robot.actTimer < SIM.TUNNEL_TICKS) return;
  robot.actTimer = 0;
  const dir = robot.dir;

  let solid = false;
  for (let dx = 0; dx <= 4; dx++) {
    for (let dy = 0; dy <= 4; dy++) {
      if (isSolid(m, robot.x + dir * dx, robot.y + dy)) {
        solid = true;
        break;
      }
    }
  }
  if (!solid) {
    robot.state = 'WALK';
    robot.frame = 0;
    return;
  }
  for (let dx = 0; dx <= 4; dx++) {
    for (let dy = -SIM.ROBOT_H + 2; dy <= 4; dy++) {
      clearSolid(m, robot.x + dir * dx, robot.y + dy);
    }
  }
  pushEdit(env, {
    type: 'clearRect',
    x: dir > 0 ? robot.x : robot.x - 4,
    y: robot.y - SIM.ROBOT_H + 2,
    w: 5,
    h: SIM.ROBOT_H + 3,
  });
  pushFx(env, { type: 'spark', x: robot.x + dir * 3, y: robot.y, dir });
  robot.x += dir * 2;
  robot.y += 2;
}

// --- BORE (Ground Bore — straight down) ------------------------------------
export function bore(robot: Robot, m: CollisionMask, env: SimEnv): void {
  robot.actTimer++;
  if (robot.actTimer < SIM.BORE_TICKS) return;
  robot.actTimer = 0;
  let any = false;
  for (let dx = -SIM.ROBOT_HALFW; dx <= SIM.ROBOT_HALFW; dx++) {
    if (isSolid(m, robot.x + dx, robot.y + 1)) any = true;
    clearSolid(m, robot.x + dx, robot.y + 1);
  }
  pushEdit(env, {
    type: 'clearRect',
    x: robot.x - SIM.ROBOT_HALFW,
    y: robot.y + 1,
    w: SIM.ROBOT_HALFW * 2 + 1,
    h: 1,
  });
  pushFx(env, { type: 'spark', x: robot.x, y: robot.y + 1, dir: 0 });
  robot.y += 1;
  if (!any) {
    robot.state = 'WALK';
    robot.frame = 0;
  }
}
