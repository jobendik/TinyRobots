import { beforeEach, describe, expect, it } from 'vitest';
import { SIM } from '../constants';
import { createMask, fillRect, isSolid } from '../mask';
import { makeRobot, resetRobotIds } from '../robot';
import { updateRobot } from '../simulation';
import { assignGadget, canAssign } from '../gadgets';
import type { CollisionMask, Rect, SimEnv } from '../types';

const OFF_MAP: Rect = { x: -100, y: -100, w: 1, h: 1 };

function makeEnv(w: number, h: number, portal: Rect = OFF_MAP): SimEnv {
  return {
    bounds: { w, h },
    portalZone: portal,
    coolant: [],
    hazards: [],
    shields: [],
    edits: [],
    fx: [],
  };
}

function flatGround(w: number, h: number, groundTop: number): CollisionMask {
  const m = createMask(w, h);
  fillRect(m, 0, groundTop, w, h - groundTop);
  return m;
}

function run(robot: Parameters<typeof updateRobot>[0], m: CollisionMask, env: SimEnv, ticks: number): void {
  for (let i = 0; i < ticks; i++) updateRobot(robot, m, env);
}

beforeEach(() => resetRobotIds());

describe('locomotion', () => {
  it('falls onto the ground and starts walking', () => {
    const m = flatGround(200, 120, 80);
    const env = makeEnv(200, 120);
    const robot = makeRobot(50, 40, 1);
    run(robot, m, env, 60);
    expect(robot.removed).toBe(false);
    expect(robot.state).toBe('WALK');
    expect(robot.y).toBe(79); // foot rests on the row above solid ground
    expect(robot.x).toBeGreaterThan(50); // marched to the right
  });

  it('turns around at the level edge', () => {
    const m = flatGround(200, 120, 80);
    const env = makeEnv(200, 120);
    const robot = makeRobot(196, 79, 1);
    robot.state = 'WALK';
    run(robot, m, env, 12);
    expect(robot.dir).toBe(-1);
  });

  it('is rescued upon entering the portal', () => {
    const m = flatGround(200, 120, 80);
    const env = makeEnv(200, 120, { x: 90, y: 64, w: 20, h: 20 });
    const robot = makeRobot(50, 79, 1);
    robot.state = 'WALK';
    run(robot, m, env, 200);
    expect(robot.removed).toBe(true);
    expect(robot.outcome).toBe('rescued');
  });
});

describe('hazards', () => {
  it('dissolves in toxic coolant', () => {
    const m = flatGround(200, 120, 80);
    const env = makeEnv(200, 120);
    env.coolant.push({ x: 90, y: 78, w: 20, h: 10 });
    const robot = makeRobot(50, 79, 1);
    robot.state = 'WALK';
    run(robot, m, env, 200);
    expect(robot.removed).toBe(true);
    expect(robot.outcome).toBe('lost');
  });

  it('is destroyed by a hazard zone', () => {
    const m = flatGround(200, 120, 80);
    const env = makeEnv(200, 120);
    env.hazards.push({ x: 90, y: 78, w: 20, h: 10, kind: 'crusher' });
    const robot = makeRobot(50, 79, 1);
    robot.state = 'WALK';
    run(robot, m, env, 200);
    expect(robot.removed).toBe(true);
    expect(robot.outcome).toBe('lost');
  });
});

describe('gadget availability', () => {
  it('allows passive gadgets mid-air but action gadgets only while walking', () => {
    const robot = makeRobot(50, 40, 1); // FALL
    expect(canAssign(robot, 'magboots')).toBe(true);
    expect(canAssign(robot, 'hoverfan')).toBe(true);
    expect(canAssign(robot, 'bore')).toBe(false);
    robot.state = 'WALK';
    expect(canAssign(robot, 'bore')).toBe(true);
    expect(canAssign(robot, 'shield')).toBe(true);
  });
});

describe('gadgets', () => {
  it('Ground Bore digs straight down through the floor', () => {
    const m = flatGround(120, 120, 80);
    const env = makeEnv(120, 120);
    const robot = makeRobot(60, 79, 1);
    robot.state = 'WALK';
    expect(assignGadget(robot, 'bore')).toBe(true);
    run(robot, m, env, 200);
    expect(isSolid(m, 60, 85)).toBe(false);
    expect(isSolid(m, 60, 92)).toBe(false);
    expect(robot.y).toBeGreaterThan(80);
  });

  it('Bridge Kit lays solid planks across a gap', () => {
    const m = createMask(200, 120);
    fillRect(m, 0, 80, 100, 40); // left deck (0..99)
    fillRect(m, 116, 80, 84, 40); // right deck (116..199), 16px gap
    const env = makeEnv(200, 120);
    const robot = makeRobot(98, 79, 1);
    robot.state = 'WALK';
    expect(assignGadget(robot, 'bridge')).toBe(true);
    expect(isSolid(m, 102, 79)).toBe(false); // gap starts empty
    run(robot, m, env, 60);
    expect(robot.buildCount).toBeGreaterThan(0);
    expect(isSolid(m, 100, 79)).toBe(true); // a plank now bridges the gap
  });

  it('Drill Arm bores a horizontal tunnel through a wall', () => {
    const m = flatGround(200, 120, 80);
    fillRect(m, 110, 68, 6, 12); // wall sitting on the deck (x110..115, y68..79)
    const env = makeEnv(200, 120);
    const robot = makeRobot(108, 79, 1);
    robot.state = 'WALK';
    expect(assignGadget(robot, 'drill')).toBe(true);
    expect(isSolid(m, 113, 74)).toBe(true);
    run(robot, m, env, 80);
    expect(isSolid(m, 113, 74)).toBe(false); // wall punched through
    expect(robot.x).toBeGreaterThan(110);
  });

  it('Magnetic Boots scale a tall wall', () => {
    const m = flatGround(200, 160, 100);
    fillRect(m, 120, 30, 10, 70); // tall wall (x120..129, y30..99)
    const env = makeEnv(200, 160);
    const robot = makeRobot(100, 99, 1);
    robot.state = 'WALK';
    assignGadget(robot, 'magboots');
    let minY = robot.y;
    for (let i = 0; i < 200; i++) {
      updateRobot(robot, m, env);
      minY = Math.min(minY, robot.y);
    }
    expect(robot.hasMagBoots).toBe(true);
    expect(minY).toBeLessThan(40); // climbed up near the crest
    expect(robot.state).not.toBe('SHATTER');
  });

  it('Hover Fan prevents a fatal fall', () => {
    const build = () => {
      const m = createMask(120, 320);
      fillRect(m, 0, 50, 40, 4); // launch platform (left half only)
      fillRect(m, 0, 300, 120, 20); // distant floor far below
      return m;
    };
    const env = makeEnv(120, 320);

    const unprotected = makeRobot(30, 49, 1);
    unprotected.state = 'WALK';
    run(unprotected, build(), env, 400);
    expect(unprotected.outcome).toBe('lost'); // shattered on impact

    const protectedRobot = makeRobot(30, 49, 1);
    protectedRobot.state = 'WALK';
    assignGadget(protectedRobot, 'hoverfan');
    run(protectedRobot, build(), env, 400);
    expect(protectedRobot.outcome).not.toBe('lost'); // drifted down safely
  });

  it('Shield Generator turns approaching robots around', () => {
    const m = flatGround(200, 120, 80);
    const env = makeEnv(200, 120);
    env.shields = [{ id: 999, x: 100, y: 79 }];
    const walker = makeRobot(80, 79, 1);
    walker.state = 'WALK';
    run(walker, m, env, 40);
    expect(walker.dir).toBe(-1);
    expect(walker.x).toBeLessThan(100); // never passed the shield
  });

  it('Overload Charge detonates and clears nearby terrain', () => {
    const m = flatGround(120, 120, 80);
    const env = makeEnv(120, 120);
    const robot = makeRobot(60, 79, 1);
    robot.state = 'WALK';
    assignGadget(robot, 'shield'); // stay put so the blast is centred at x=60
    assignGadget(robot, 'overload');
    expect(robot.fuseTicks).toBe(5 * SIM.TICKS_PER_SECOND);
    run(robot, m, env, 5 * SIM.TICKS_PER_SECOND + 10);
    expect(robot.removed).toBe(true);
    expect(robot.outcome).toBe('lost');
    expect(isSolid(m, 60, 82)).toBe(false); // blast cleared the deck nearby
    expect(env.edits.some((e) => e.type === 'clearCircle')).toBe(true);
  });
});
