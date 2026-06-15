import { SIM } from './constants';
import { clearCircle } from './mask';
import {
  walk,
  fall,
  hover,
  climb,
  shield,
  bridge,
  drill,
  tunnel,
  bore,
} from './states';
import type { CollisionMask, Robot, RobotOutcome, SimEnv } from './types';

/** Advance a finite destruction/rescue animation, then remove the robot. */
function finishAnim(robot: Robot, finalOutcome: RobotOutcome): void {
  robot.frame++;
  if (robot.frame > SIM.DEATH_FRAMES) {
    robot.removed = true;
    robot.outcome = finalOutcome;
  }
}

/**
 * Advance a single robot by one simulation tick. Handles the Overload Charge
 * fuse (which runs regardless of the robot's current activity) and dispatches
 * to the active state behaviour.
 */
export function updateRobot(robot: Robot, m: CollisionMask, env: SimEnv): void {
  if (robot.removed) return;

  // Overload Charge countdown — detonates and clears nearby terrain.
  if (robot.fuseTicks != null) {
    robot.fuseTicks--;
    if (robot.fuseTicks <= 0) {
      clearCircle(m, robot.x, robot.y - SIM.ROBOT_H / 2, SIM.OVERLOAD_R);
      env.edits.push({
        type: 'clearCircle',
        cx: robot.x,
        cy: robot.y - SIM.ROBOT_H / 2,
        r: SIM.OVERLOAD_R,
      });
      env.fx.push({ type: 'overload', x: robot.x, y: robot.y - SIM.ROBOT_H / 2 });
      robot.removed = true;
      robot.outcome = 'lost';
      return;
    }
  }

  robot.frame++;
  switch (robot.state) {
    case 'WALK':
      robot.frame--;
      walk(robot, m, env);
      robot.frame++;
      break;
    case 'FALL':
      robot.frame--;
      fall(robot, m, env);
      robot.frame++;
      break;
    case 'HOVER':
      robot.frame--;
      hover(robot, m, env);
      robot.frame++;
      break;
    case 'CLIMB':
      robot.frame--;
      climb(robot, m, env);
      robot.frame++;
      break;
    case 'SHIELD':
      shield(robot, m, env);
      break;
    case 'BRIDGE':
      bridge(robot, m, env);
      break;
    case 'DRILL':
      drill(robot, m, env);
      break;
    case 'TUNNEL':
      tunnel(robot, m, env);
      break;
    case 'BORE':
      bore(robot, m, env);
      break;
    case 'RESCUED':
      robot.frame--;
      finishAnim(robot, 'rescued');
      break;
    case 'SHATTER':
    case 'DISSOLVE':
    case 'CRUSHED':
      robot.frame--;
      finishAnim(robot, 'lost');
      break;
  }
}
