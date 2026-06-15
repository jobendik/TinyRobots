import { SIM, TICKS_PER_SECOND } from '../core/constants';
import type { Robot } from '../core/types';
import { ROBOT_COLORS as RC } from '../config/theme';
import { worldToScreenX, worldToScreenY, type Camera } from './camera';
import { roundRect } from './util';

/**
 * Draw a single tiny robot: a rounded metal chassis with a glowing visor,
 * a swaying antenna, little amber legs, and per-gadget flourishes (hover rotor,
 * shield dome, drill bit, magnetic feet, overload fuse). Everything is procedural
 * so the swarm stays crisp at any zoom.
 */
export function drawRobot(c: CanvasRenderingContext2D, robot: Robot, cam: Camera, t: number): void {
  const sx = worldToScreenX(cam, robot.x);
  const sy = worldToScreenY(cam, robot.y);
  const z = cam.zoom;
  const h = SIM.ROBOT_H * z; // foot at sy, head toward sy-h
  const dir = robot.dir;
  const phase = robot.frame || 0;
  const moving = robot.state === 'WALK' || robot.state === 'DRILL' || robot.state === 'TUNNEL';

  // Dying robots fade out over their animation.
  const dyingFrames =
    robot.state === 'SHATTER' || robot.state === 'CRUSHED' || robot.state === 'DISSOLVE'
      ? robot.frame
      : robot.state === 'RESCUED'
        ? robot.frame
        : 0;
  const fade = dyingFrames > 0 ? Math.max(0, 1 - dyingFrames / SIM.DEATH_FRAMES) : 1;
  const rise = robot.state === 'RESCUED' ? -robot.frame * z * 0.18 : 0;

  c.save();
  c.translate(sx, sy + rise);
  c.globalAlpha = fade;

  // Ground shadow.
  c.save();
  c.globalAlpha = 0.26 * fade;
  c.fillStyle = '#000';
  c.beginPath();
  c.ellipse(0, 1, h * 0.32, h * 0.1, 0, 0, Math.PI * 2);
  c.fill();
  c.restore();

  // Mirror the body to face travel direction. Kept in its own save so the
  // direction-independent fuse overlay below can draw in unscaled space.
  c.save();
  c.scale(dir, 1);

  const bob = moving ? Math.sin(phase * 0.6) * h * 0.04 : 0;
  const bw = h * 0.46;
  const bh = h * 0.5;
  const cyBody = -h * 0.44 + bob;
  const bodyTop = cyBody - bh / 2;

  // Magnetic-boots glow while climbing.
  if (robot.state === 'CLIMB') {
    const gr = c.createRadialGradient(0, -h * 0.06, 0, 0, -h * 0.06, h * 0.4);
    gr.addColorStop(0, 'rgba(45,212,191,.5)');
    gr.addColorStop(1, 'rgba(45,212,191,0)');
    c.fillStyle = gr;
    c.fillRect(-h * 0.4, -h * 0.4, h * 0.8, h * 0.5);
  }

  // Legs.
  c.strokeStyle = RC.accent;
  c.lineWidth = Math.max(1.2, h * 0.11);
  c.lineCap = 'round';
  const footY = -h * 0.04;
  if (moving) {
    const swing = Math.sin(phase * 0.6) * h * 0.16;
    leg(c, -bw * 0.22, bodyTop + bh, footY, swing);
    leg(c, bw * 0.22, bodyTop + bh, footY, -swing);
  } else {
    leg(c, -bw * 0.22, bodyTop + bh, footY, 0);
    leg(c, bw * 0.22, bodyTop + bh, footY, 0);
  }

  drawArms(c, robot, h, bw, cyBody, phase);

  // Chassis.
  const bg = c.createLinearGradient(0, bodyTop, 0, bodyTop + bh);
  bg.addColorStop(0, RC.shellLight);
  bg.addColorStop(0.55, RC.shell);
  bg.addColorStop(1, RC.shellDark);
  c.fillStyle = bg;
  roundRect(c, -bw / 2, bodyTop, bw, bh, h * 0.16);
  c.fill();
  // Top rim light.
  c.strokeStyle = 'rgba(180,235,255,.55)';
  c.lineWidth = Math.max(0.6, h * 0.03);
  roundRect(c, -bw / 2, bodyTop, bw, bh, h * 0.16);
  c.stroke();
  // Belly seam.
  c.strokeStyle = 'rgba(10,16,26,.4)';
  c.lineWidth = Math.max(0.5, h * 0.02);
  c.beginPath();
  c.moveTo(-bw * 0.32, bodyTop + bh * 0.66);
  c.lineTo(bw * 0.32, bodyTop + bh * 0.66);
  c.stroke();

  // Visor + eyes.
  const visorY = bodyTop + bh * 0.34;
  const visorH = bh * 0.34;
  c.fillStyle = '#0c1622';
  roundRect(c, -bw * 0.4, visorY - visorH / 2, bw * 0.8, visorH, h * 0.08);
  c.fill();

  const blink = (phase + robot.id * 13) % 150 < 6 && robot.state !== 'RESCUED';
  const eyeX = bw * 0.16;
  const eyeY = visorY;
  const eyeR = h * 0.08;
  c.save();
  c.globalCompositeOperation = 'lighter';
  const eg = c.createRadialGradient(eyeX * 0.5, eyeY, 0, eyeX * 0.5, eyeY, bw * 0.55);
  eg.addColorStop(0, 'rgba(94,234,212,.5)');
  eg.addColorStop(1, 'rgba(94,234,212,0)');
  c.fillStyle = eg;
  c.fillRect(-bw * 0.6, eyeY - bh * 0.4, bw * 1.2, bh * 0.8);
  c.restore();

  c.fillStyle = RC.eye;
  if (blink) {
    c.fillRect(-eyeX - eyeR, eyeY - h * 0.012, eyeR * 1.6, h * 0.024);
    c.fillRect(eyeX - eyeR * 0.6, eyeY - h * 0.012, eyeR * 1.6, h * 0.024);
  } else {
    eye(c, -eyeX + dir * eyeR * 0.2, eyeY, eyeR);
    eye(c, eyeX + dir * eyeR * 0.2, eyeY, eyeR);
  }

  // Antenna with glowing tip.
  const sway = Math.sin(t * 2 + robot.id) * 0.18 + (moving ? Math.sin(phase * 0.6) * 0.12 : 0);
  const ax = Math.sin(sway) * h * 0.18;
  const ay = bodyTop - h * 0.22;
  c.strokeStyle = RC.antenna;
  c.lineWidth = Math.max(0.8, h * 0.03);
  c.beginPath();
  c.moveTo(0, bodyTop);
  c.quadraticCurveTo(ax * 0.5, bodyTop - h * 0.12, ax, ay);
  c.stroke();
  c.save();
  c.globalCompositeOperation = 'lighter';
  const tg = c.createRadialGradient(ax, ay, 0, ax, ay, h * 0.16);
  const pulse = 0.6 + 0.4 * Math.sin(t * 4 + robot.id);
  tg.addColorStop(0, `rgba(94,234,212,${0.9 * pulse})`);
  tg.addColorStop(1, 'rgba(94,234,212,0)');
  c.fillStyle = tg;
  c.beginPath();
  c.arc(ax, ay, h * 0.16, 0, Math.PI * 2);
  c.fill();
  c.restore();
  c.fillStyle = RC.eye;
  c.beginPath();
  c.arc(ax, ay, h * 0.05, 0, Math.PI * 2);
  c.fill();

  // Hover Fan rotor.
  if (robot.state === 'HOVER') {
    drawRotor(c, h, bodyTop, t);
  }

  // Shield Generator dome.
  if (robot.state === 'SHIELD') {
    drawShield(c, h, cyBody, t);
  }

  c.restore(); // scale(dir)

  // Overload fuse countdown (unscaled, screen-aligned).
  if (robot.fuseTicks != null) {
    const remaining = Math.ceil(robot.fuseTicks / TICKS_PER_SECOND);
    const flash = 0.5 + 0.5 * Math.sin(t * 18);
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = 0.5 * flash;
    c.fillStyle = '#ff5a4d';
    c.beginPath();
    c.arc(0, -h * 0.4, h * 0.6, 0, Math.PI * 2);
    c.fill();
    c.restore();
    c.fillStyle = '#ff8a7d';
    c.font = `bold ${Math.round(h * 0.62)}px ui-monospace, monospace`;
    c.textAlign = 'center';
    c.shadowColor = '#ff0';
    c.shadowBlur = 8;
    c.fillText(String(Math.max(0, remaining)), 0, -h - 3 * z);
  }

  c.restore();
}

function eye(c: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
  c.save();
  c.fillStyle = RC.eyeCore;
  c.beginPath();
  c.arc(x, y, r * 0.42, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

function leg(
  c: CanvasRenderingContext2D,
  x: number,
  hipY: number,
  footY: number,
  swing: number,
): void {
  c.beginPath();
  c.moveTo(x, hipY);
  c.lineTo(x + swing, footY);
  c.stroke();
}

function drawArms(
  c: CanvasRenderingContext2D,
  robot: Robot,
  h: number,
  bw: number,
  cyBody: number,
  phase: number,
): void {
  c.strokeStyle = RC.shell;
  c.lineWidth = Math.max(1, h * 0.1);
  c.lineCap = 'round';
  const armY = cyBody - h * 0.02;

  if (robot.state === 'SHIELD') {
    c.beginPath();
    c.moveTo(0, armY);
    c.lineTo(bw * 0.85, armY - h * 0.06);
    c.stroke();
    c.beginPath();
    c.moveTo(0, armY);
    c.lineTo(-bw * 0.85, armY - h * 0.06);
    c.stroke();
  } else if (robot.state === 'BORE') {
    const a = Math.sin(phase * 0.8) * h * 0.12;
    c.beginPath();
    c.moveTo(0, armY);
    c.lineTo(bw * 0.5, armY + h * 0.2 + a);
    c.stroke();
    drawBit(c, bw * 0.5, armY + h * 0.34 + a, h, Math.PI / 2);
  } else if (robot.state === 'DRILL') {
    const a = Math.sin(phase * 1.4) * h * 0.12;
    c.beginPath();
    c.moveTo(0, armY);
    c.lineTo(bw * 0.7 + a, armY + h * 0.04);
    c.stroke();
    drawBit(c, bw * 0.95 + a, armY + h * 0.04, h, 0);
  } else if (robot.state === 'TUNNEL') {
    const a = Math.sin(phase * 1.2) * h * 0.1;
    c.beginPath();
    c.moveTo(0, armY);
    c.lineTo(bw * 0.6 + a, armY + h * 0.18 + a);
    c.stroke();
    drawBit(c, bw * 0.82 + a, armY + h * 0.3 + a, h, Math.PI / 4);
  } else if (robot.state === 'BRIDGE') {
    c.beginPath();
    c.moveTo(0, armY);
    c.lineTo(bw * 0.8, armY + h * 0.14);
    c.stroke();
  } else {
    const sw = Math.sin(phase * 0.6) * h * 0.08;
    c.beginPath();
    c.moveTo(0, armY);
    c.lineTo(bw * 0.4 + sw, armY + h * 0.16);
    c.stroke();
    c.beginPath();
    c.moveTo(0, armY);
    c.lineTo(-bw * 0.4 - sw, armY + h * 0.16);
    c.stroke();
  }
}

/** A spinning drill/tunnel bit (conical) pointing along `angle`. */
function drawBit(c: CanvasRenderingContext2D, x: number, y: number, h: number, angle: number): void {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.fillStyle = '#c9d3df';
  c.beginPath();
  c.moveTo(0, -h * 0.1);
  c.lineTo(h * 0.26, 0);
  c.lineTo(0, h * 0.1);
  c.closePath();
  c.fill();
  c.strokeStyle = 'rgba(10,16,26,.5)';
  c.lineWidth = Math.max(0.5, h * 0.02);
  c.beginPath();
  c.moveTo(h * 0.08, -h * 0.06);
  c.lineTo(h * 0.18, 0);
  c.moveTo(h * 0.04, h * 0.02);
  c.lineTo(h * 0.14, h * 0.05);
  c.stroke();
  c.restore();
}

/** The Hover Fan's spinning rotor above the chassis. */
function drawRotor(c: CanvasRenderingContext2D, h: number, bodyTop: number, t: number): void {
  const ry = bodyTop - h * 0.18;
  c.save();
  c.translate(0, ry);
  // downwash glow
  c.save();
  c.globalCompositeOperation = 'lighter';
  const gr = c.createRadialGradient(0, 0, 0, 0, 0, h * 0.6);
  gr.addColorStop(0, 'rgba(94,234,212,.35)');
  gr.addColorStop(1, 'rgba(94,234,212,0)');
  c.fillStyle = gr;
  c.beginPath();
  c.arc(0, 0, h * 0.6, 0, Math.PI * 2);
  c.fill();
  c.restore();
  // hub
  c.fillStyle = '#3a4658';
  c.beginPath();
  c.arc(0, 0, h * 0.08, 0, Math.PI * 2);
  c.fill();
  // blades (motion-blurred ellipse)
  const spin = t * 22;
  c.rotate(spin);
  c.fillStyle = 'rgba(180,235,255,.5)';
  c.beginPath();
  c.ellipse(0, 0, h * 0.5, h * 0.07, 0, 0, Math.PI * 2);
  c.fill();
  c.rotate(0.6);
  c.fillStyle = 'rgba(180,235,255,.28)';
  c.beginPath();
  c.ellipse(0, 0, h * 0.5, h * 0.06, 0, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

/** The Shield Generator's hexagonal energy dome. */
function drawShield(c: CanvasRenderingContext2D, h: number, cyBody: number, t: number): void {
  const r = h * 0.95;
  const pulse = 0.6 + 0.4 * Math.sin(t * 5);
  c.save();
  c.translate(0, cyBody);
  c.globalCompositeOperation = 'lighter';
  const gr = c.createRadialGradient(0, 0, r * 0.3, 0, 0, r);
  gr.addColorStop(0, `rgba(91,157,255,${0.05 * pulse})`);
  gr.addColorStop(0.8, `rgba(91,157,255,${0.16 * pulse})`);
  gr.addColorStop(1, 'rgba(91,157,255,0)');
  c.fillStyle = gr;
  c.beginPath();
  c.arc(0, 0, r, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = `rgba(150,200,255,${0.5 * pulse})`;
  c.lineWidth = Math.max(1, h * 0.04);
  c.beginPath();
  for (let i = 0; i <= 6; i++) {
    const a = (i / 6) * Math.PI * 2 + t * 0.6;
    const px = Math.cos(a) * r * 0.92;
    const py = Math.sin(a) * r * 0.92;
    if (i === 0) c.moveTo(px, py);
    else c.lineTo(px, py);
  }
  c.stroke();
  c.restore();
}
