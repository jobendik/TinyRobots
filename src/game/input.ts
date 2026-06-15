import type { Camera } from '../render/camera';
import type { MouseState } from '../render/reticle';
import type { GameState } from './state';

/**
 * Everything the input layer needs from the runtime. Implemented by
 * {@link import('./runtime').GameRuntime}; declared here so input has no
 * dependency on the runtime module.
 */
export interface InputTarget {
  readonly canvas: HTMLCanvasElement;
  readonly mini: HTMLCanvasElement;
  readonly cam: Camera;
  readonly mouse: MouseState;
  getGame(): GameState | null;
  resumeAudio(): void;
  armByIndex(i: number): void;
  primaryAction(): void;
  togglePause(): void;
  toggleFast(): void;
  triggerSelfDestruct(): void;
  adjustRate(delta: number): void;
  openMenu(): void;
  panWorldFraction(fx: number): void;
  clampCamera(): void;
}

/** Wires pointer, touch, and keyboard input to an {@link InputTarget}. */
export class InputController {
  private dragging = false;
  private dragX = 0;
  private dragCam = 0;

  constructor(private readonly t: InputTarget) {
    this.attach();
  }

  private relative(ev: MouseEvent | Touch): { x: number; y: number } {
    const r = this.t.canvas.getBoundingClientRect();
    return { x: ev.clientX - r.left, y: ev.clientY - r.top };
  }

  private attach(): void {
    const { canvas, mini, mouse } = this.t;

    canvas.addEventListener('mousemove', (e) => {
      const p = this.relative(e);
      mouse.x = p.x;
      mouse.y = p.y;
      mouse.inside = true;
    });
    canvas.addEventListener('mouseleave', () => {
      mouse.inside = false;
    });
    canvas.addEventListener('mousedown', (e) => {
      this.t.resumeAudio();
      if (!this.t.getGame()) return;
      if (e.button === 1 || e.button === 2) {
        this.dragging = true;
        this.dragX = e.clientX;
        this.dragCam = this.t.cam.camX;
        return;
      }
      const p = this.relative(e);
      mouse.x = p.x;
      mouse.y = p.y;
      mouse.inside = true;
      this.t.primaryAction();
    });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    window.addEventListener('mousemove', (e) => {
      if (!this.dragging) return;
      this.t.cam.camX = this.dragCam - (e.clientX - this.dragX);
      this.t.clampCamera();
    });
    window.addEventListener('mouseup', () => {
      this.dragging = false;
    });

    canvas.addEventListener(
      'touchstart',
      (e) => {
        this.t.resumeAudio();
        if (!this.t.getGame()) return;
        e.preventDefault();
        const p = this.relative(e.touches[0]);
        mouse.x = p.x;
        mouse.y = p.y;
        mouse.inside = true;
        this.t.primaryAction();
      },
      { passive: false },
    );

    mini.addEventListener('mousedown', (e) => {
      const r = mini.getBoundingClientRect();
      this.t.panWorldFraction((e.clientX - r.left) / r.width);
    });

    window.addEventListener('keydown', (e) => this.onKey(e));
  }

  private onKey(e: KeyboardEvent): void {
    if (!this.t.getGame()) return;
    const k = e.key.toLowerCase();
    if (k >= '1' && k <= '8') {
      this.t.armByIndex(Number(k) - 1);
    } else if (k === ' ') {
      e.preventDefault();
      this.t.togglePause();
    } else if (k === 'f') {
      this.t.toggleFast();
    } else if (k === 'n') {
      this.t.triggerSelfDestruct();
    } else if (k === 'escape') {
      this.t.openMenu();
    } else if (k === 'arrowleft' || k === 'a') {
      this.t.cam.camX -= 40;
      this.t.clampCamera();
    } else if (k === 'arrowright' || k === 'd') {
      this.t.cam.camX += 40;
      this.t.clampCamera();
    } else if (k === '+' || k === '=') {
      this.t.adjustRate(1);
    } else if (k === '-') {
      this.t.adjustRate(-1);
    }
  }
}
