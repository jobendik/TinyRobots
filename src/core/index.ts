/**
 * Tiny Robots — simulation core.
 *
 * A self-contained, DOM-free model of the robot swarm: collision mask, robot
 * factory, per-state behaviour, and gadget assignment. The same code can run in
 * the browser game or in a headless test harness.
 */
export * from './types';
export { SIM, TICKS_PER_SECOND } from './constants';
export {
  createMask,
  isSolid,
  setSolid,
  clearSolid,
  clearCircle,
  clearRect,
  fillRect,
} from './mask';
export { makeRobot, resetRobotIds } from './robot';
export { updateRobot } from './simulation';
export { checkZones } from './states';
export {
  GADGET_ORDER,
  PASSIVE_GADGETS,
  canAssign,
  assignGadget,
} from './gadgets';
