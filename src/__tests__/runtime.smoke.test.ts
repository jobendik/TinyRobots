// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { GameRuntime } from '../game/runtime';

/**
 * Integration smoke test. happy-dom has no real 2D canvas, so we stub the
 * context with a no-op Proxy. The goal is not pixel-accuracy but to exercise
 * every browser-only path — buildLevel's ImageData usage, screen navigation,
 * input wiring, and the tick+render loop — and assert none of it throws.
 */

const GRAD = { addColorStop() {} };

function stubContext(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const handler: ProxyHandler<Record<string, unknown>> = {
    get(_t, prop) {
      if (prop === 'canvas') return canvas;
      if (prop === 'createLinearGradient' || prop === 'createRadialGradient') return () => GRAD;
      if (prop === 'getImageData') {
        return (_x: number, _y: number, w: number, h: number) => ({
          data: new Uint8ClampedArray(Math.max(0, w | 0) * Math.max(0, h | 0) * 4),
          width: w,
          height: h,
        });
      }
      if (prop === 'measureText') return () => ({ width: 10 });
      return () => undefined; // every other method is a no-op
    },
    set: () => true, // fillStyle/font/globalAlpha/... are ignored
  };
  return new Proxy({}, handler) as unknown as CanvasRenderingContext2D;
}

let origGetContext: typeof HTMLCanvasElement.prototype.getContext;

beforeEach(() => {
  origGetContext = HTMLCanvasElement.prototype.getContext;
  (HTMLCanvasElement.prototype as { getContext: unknown }).getContext = function (
    this: HTMLCanvasElement,
  ) {
    return stubContext(this);
  };
  localStorage.clear();
  document.body.innerHTML = '<div id="app"></div>';
});

afterEach(() => {
  HTMLCanvasElement.prototype.getContext = origGetContext;
});

function drive(rt: GameRuntime, frames: number): void {
  const step = (rt as unknown as { frame(now: number): void }).frame.bind(rt);
  let now = 1000;
  for (let i = 0; i < frames; i++) {
    step(now);
    now += 33;
  }
}

describe('GameRuntime integration', () => {
  it('boots to the title screen', () => {
    const app = document.getElementById('app')!;
    const rt = new GameRuntime(app);
    const overlay = app.querySelector('#overlay')!;
    expect(overlay.classList.contains('show')).toBe(true);
    expect(overlay.querySelector('.title')).toBeTruthy();
    expect(app.querySelectorAll('.gadget').length).toBe(0); // rack built on level load
    expect(rt).toBeInstanceOf(GameRuntime);
  });

  it('starts a level, builds the gadget rack, and runs the loop to completion', () => {
    const app = document.getElementById('app')!;
    const rt = new GameRuntime(app);
    const overlay = app.querySelector('#overlay')!;

    overlay.querySelector<HTMLButtonElement>('#scPlay')!.click();
    expect(overlay.querySelector('.briefing')).toBeTruthy();

    overlay.querySelector<HTMLButtonElement>('#brRelease')!.click();
    expect(overlay.classList.contains('show')).toBe(false);
    expect(app.querySelectorAll('.gadget').length).toBe(8);

    // Run enough frames for every robot to spawn and resolve; assert no throw.
    expect(() => drive(rt, 1500)).not.toThrow();

    // With a stubbed (empty) terrain the robots fall through, so the level ends.
    expect(overlay.querySelector('.result')).toBeTruthy();
  });

  it('navigates title → level select → back without throwing', () => {
    const app = document.getElementById('app')!;
    new GameRuntime(app);
    const overlay = app.querySelector('#overlay')!;
    overlay.querySelector<HTMLButtonElement>('#scSelect')!.click();
    expect(overlay.querySelector('.select')).toBeTruthy();
    expect(overlay.querySelectorAll('.lvl-card').length).toBeGreaterThan(0);
    overlay.querySelector<HTMLButtonElement>('#lsBack')!.click();
    expect(overlay.querySelector('.title')).toBeTruthy();
  });
});
