import { SIM } from './constants';
import type { GadgetId, Robot } from './types';

/**
 * Canonical gadget order — matches the design brief and drives the HUD layout
 * and number-key hotkeys (1-8).
 */
export const GADGET_ORDER: readonly GadgetId[] = [
  'magboots',
  'hoverfan',
  'shield',
  'bridge',
  'drill',
  'tunnel',
  'bore',
  'overload',
] as const;

/** Passive gadgets persist on the robot rather than driving a single action. */
export const PASSIVE_GADGETS: ReadonlySet<GadgetId> = new Set<GadgetId>([
  'magboots',
  'hoverfan',
  'overload',
]);

const TERMINAL: ReadonlySet<Robot['state']> = new Set([
  'RESCUED',
  'DISSOLVE',
  'SHATTER',
  'CRUSHED',
]);

/** Whether a gadget can currently be installed on the given robot. */
export function canAssign(robot: Robot, gadget: GadgetId): boolean {
  if (robot.removed || TERMINAL.has(robot.state)) return false;
  switch (gadget) {
    case 'magboots':
      return !robot.hasMagBoots;
    case 'hoverfan':
      return !robot.hasHoverFan;
    case 'overload':
      return robot.fuseTicks == null;
    // Action gadgets need a robot that is on its feet and walking.
    case 'shield':
    case 'bridge':
    case 'drill':
    case 'tunnel':
    case 'bore':
      return robot.state === 'WALK';
  }
}

/**
 * Install a gadget on a robot. Returns true if it was applied. `ticksPerSec`
 * scales the Overload fuse into simulation ticks.
 */
export function assignGadget(
  robot: Robot,
  gadget: GadgetId,
  ticksPerSec: number = SIM.TICKS_PER_SECOND,
): boolean {
  if (!canAssign(robot, gadget)) return false;
  switch (gadget) {
    case 'magboots':
      robot.hasMagBoots = true;
      break;
    case 'hoverfan':
      robot.hasHoverFan = true;
      break;
    case 'overload':
      robot.fuseTicks = Math.round(SIM.OVERLOAD_FUSE_SEC * ticksPerSec);
      break;
    case 'shield':
      robot.state = 'SHIELD';
      robot.frame = 0;
      break;
    case 'bridge':
      robot.state = 'BRIDGE';
      robot.buildCount = 0;
      robot.actTimer = SIM.BRIDGE_TICKS;
      robot.frame = 0;
      break;
    case 'drill':
      robot.state = 'DRILL';
      robot.actTimer = SIM.DRILL_TICKS;
      robot.frame = 0;
      break;
    case 'tunnel':
      robot.state = 'TUNNEL';
      robot.actTimer = SIM.TUNNEL_TICKS;
      robot.frame = 0;
      break;
    case 'bore':
      robot.state = 'BORE';
      robot.actTimer = 0;
      robot.frame = 0;
      break;
  }
  return true;
}
