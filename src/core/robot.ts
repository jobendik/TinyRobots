import type { Robot } from './types';

let nextId = 1;

/** Reset the id counter — useful between levels and in tests. */
export function resetRobotIds(): void {
  nextId = 1;
}

/**
 * Create a fresh robot at the given foot position. New robots start as FALLers
 * so they settle naturally onto whatever lies beneath the drop pod.
 */
export function makeRobot(x: number, y: number, dir: 1 | -1 = 1): Robot {
  return {
    id: nextId++,
    x,
    y,
    dir,
    state: 'FALL',
    fallDist: 0,
    frame: 0,
    actTimer: 0,
    buildCount: 0,
    hasMagBoots: false,
    hasHoverFan: false,
    fuseTicks: null,
    shrug: 0,
    removed: false,
    outcome: null,
  };
}
