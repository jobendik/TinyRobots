import { GADGET_ORDER, assignGadget } from '../core/gadgets';
import { resetRobotIds } from '../core/robot';
import { TICKS_PER_SECOND } from '../core/constants';
import type { GadgetId } from '../core/types';
import { LEVELS } from '../levels';
import {
  createCamera,
  fitView,
  clampCamera as clampCam,
  screenToWorldX,
  screenToWorldY,
} from '../render/camera';
import type { MouseState } from '../render/reticle';
import { ParticleSystem } from '../render/particles';
import { Renderer } from '../render';
import { AudioEngine } from './audio';
import { buildLevel } from './buildLevel';
import { STEP_MS, startSelfDestruct, tick } from './engine';
import { canAssignArmed, findRobotAt, type GameState } from './state';
import { InputController, type InputTarget } from './input';
import { buildLayout, type UIRefs } from '../ui/layout';
import { buildGadgetRack, updateHUD } from '../ui/hud';
import { hideOverlay, showBriefing, showLevelSelect, showResult, showTitle } from '../ui/screens';

const PROGRESS_KEY = 'tinyrobots.cleared';

/**
 * Top-level orchestrator. Owns the canvas/camera/audio/renderer, the active
 * {@link GameState}, screen navigation, and the requestAnimationFrame loop, and
 * satisfies {@link InputTarget} for the input controller.
 */
export class GameRuntime implements InputTarget {
  readonly canvas: HTMLCanvasElement;
  readonly mini: HTMLCanvasElement;
  readonly cam = createCamera();
  readonly mouse: MouseState = { x: 0, y: 0, inside: false };

  private readonly refs: UIRefs;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly mctx: CanvasRenderingContext2D;
  private readonly audio = new AudioEngine();
  private readonly particles = new ParticleSystem();
  private readonly renderer = new Renderer();

  private game: GameState | null = null;
  private clearedCount = this.loadProgress();
  private resultShown = false;
  private acc = 0;
  private last = 0;

  constructor(root: HTMLElement) {
    this.refs = buildLayout(root);
    this.canvas = this.refs.canvas;
    this.mini = this.refs.mini;
    this.ctx = this.canvas.getContext('2d', { alpha: false })!;
    this.mctx = this.mini.getContext('2d')!;

    this.wireToolbar();
    new InputController(this);
    window.addEventListener('resize', () => this.resize());
    // A ResizeObserver also corrects sizing once late-loading CSS lays out the
    // stage (the canvas would otherwise stay at 0×0 on a cold production load).
    if (typeof ResizeObserver !== 'undefined') {
      new ResizeObserver(() => this.resize()).observe(this.refs.stage);
    }

    this.resize();
    this.toTitle();
    this.last = performance.now();
    requestAnimationFrame((t) => this.frame(t));
  }

  // --- progress persistence ------------------------------------------------
  private loadProgress(): number {
    try {
      return Math.max(0, Number(localStorage.getItem(PROGRESS_KEY)) || 0);
    } catch {
      return 0;
    }
  }
  private saveProgress(): void {
    try {
      localStorage.setItem(PROGRESS_KEY, String(this.clearedCount));
    } catch {
      /* storage may be unavailable; progress is best-effort */
    }
  }

  // --- screen navigation ---------------------------------------------------
  private toTitle(): void {
    this.game = null;
    showTitle(this.refs.overlay, this.clearedCount, {
      onPlay: () => this.loadLevel(Math.min(this.clearedCount, LEVELS.length - 1)),
      onSelect: () => this.toLevelSelect(),
    });
  }

  private toLevelSelect(): void {
    showLevelSelect(this.refs.overlay, this.clearedCount, {
      onPick: (i) => this.loadLevel(i),
      onBack: () => this.toTitle(),
    });
  }

  private showBriefingScreen(): void {
    if (this.game) showBriefing(this.refs.overlay, this.game, () => this.releaseRobots());
  }

  loadLevel(index: number): void {
    const i = Math.max(0, Math.min(index, LEVELS.length - 1));
    resetRobotIds();
    this.game = buildLevel(LEVELS[i], i);
    this.particles.shake = 0;
    this.resultShown = false;
    buildGadgetRack(this.refs, this.game, (id) => this.armGadget(id));
    fitView(this.cam, this.game.W, this.game.H);
    this.cam.camX = this.game.def.pod.x * this.cam.zoom - this.cam.vw / 2;
    this.clampCamera();
    this.showBriefingScreen();
    this.acc = 0;
  }

  private releaseRobots(): void {
    if (!this.game) return;
    this.game.released = true;
    this.game.status = 'playing';
    this.audio.resume();
    hideOverlay(this.refs.overlay);
  }

  // --- InputTarget ---------------------------------------------------------
  getGame(): GameState | null {
    return this.game;
  }
  resumeAudio(): void {
    this.audio.resume();
  }
  armByIndex(i: number): void {
    const id = GADGET_ORDER[i];
    if (id) this.armGadget(id);
  }
  private armGadget(id: GadgetId): void {
    const g = this.game;
    if (!g) return;
    if (g.gadgets[id] > 0) {
      g.armed = id;
      this.audio.select();
    } else {
      this.audio.deny();
    }
    updateHUD(this.refs, g);
  }
  primaryAction(): void {
    const g = this.game;
    if (!g || g.status !== 'playing') return;
    const wx = screenToWorldX(this.cam, this.mouse.x);
    const wy = screenToWorldY(this.cam, this.mouse.y);
    const robot = findRobotAt(g, wx, wy);
    if (robot && canAssignArmed(g, robot)) {
      if (assignGadget(robot, g.armed, TICKS_PER_SECOND)) {
        g.gadgets[g.armed]--;
        this.audio.assign();
        updateHUD(this.refs, g);
      }
    } else if (robot) {
      this.audio.deny();
    }
  }
  togglePause(): void {
    const g = this.game;
    if (!g || g.status !== 'playing') return;
    g.paused = !g.paused;
    this.audio.select();
    updateHUD(this.refs, g);
  }
  toggleFast(): void {
    const g = this.game;
    if (!g) return;
    g.fast = !g.fast;
    this.audio.select();
    updateHUD(this.refs, g);
  }
  triggerSelfDestruct(): void {
    const g = this.game;
    if (g && g.status === 'playing') startSelfDestruct(g, this.audio);
  }
  adjustRate(delta: number): void {
    const g = this.game;
    if (!g) return;
    g.releaseRate = Math.max(1, Math.min(99, g.releaseRate + delta));
    updateHUD(this.refs, g);
  }
  openMenu(): void {
    const g = this.game;
    if (g && (g.status === 'playing' || g.status === 'briefing')) {
      const wasBriefing = g.status === 'briefing';
      g.paused = true;
      updateHUD(this.refs, g);
      showLevelSelect(this.refs.overlay, this.clearedCount, {
        onPick: (i) => this.loadLevel(i),
        onBack: () => {
          g.paused = false;
          if (wasBriefing) this.showBriefingScreen();
          else hideOverlay(this.refs.overlay);
          updateHUD(this.refs, g);
        },
      });
    } else {
      this.toTitle();
    }
  }
  panWorldFraction(fx: number): void {
    const g = this.game;
    if (!g) return;
    this.cam.camX = fx * g.W * this.cam.zoom - this.cam.vw / 2;
    this.clampCamera();
  }
  clampCamera(): void {
    if (this.game) clampCam(this.cam, this.game.W, this.game.H);
  }

  // --- toolbar -------------------------------------------------------------
  private wireToolbar(): void {
    const r = this.refs;
    r.btnPause.onclick = () => this.togglePause();
    r.btnFast.onclick = () => this.toggleFast();
    r.btnSelfDestruct.onclick = () => this.triggerSelfDestruct();
    r.btnMenu.onclick = () => this.openMenu();
    r.btnMute.onclick = () => {
      const m = !this.audio.isMuted();
      this.audio.setMuted(m);
      r.btnMute.textContent = m ? '🔇' : '🔊';
    };
    r.rateUp.onclick = () => this.adjustRate(1);
    r.rateDn.onclick = () => this.adjustRate(-1);
  }

  // --- frame loop ----------------------------------------------------------
  private resize(): void {
    const rect = this.refs.stage.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.floor(rect.width * dpr);
    this.canvas.height = Math.floor(rect.height * dpr);
    this.canvas.style.width = `${rect.width}px`;
    this.canvas.style.height = `${rect.height}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.cam.vw = rect.width;
    this.cam.vh = rect.height;
    if (this.game) {
      fitView(this.cam, this.game.W, this.game.H);
    }
  }

  private edgeScroll(dt: number): void {
    const g = this.game;
    if (!g || g.status !== 'playing' || g.paused || !this.mouse.inside) return;
    const margin = 40;
    const sp = dt * 0.6;
    if (this.mouse.x < margin) this.cam.camX -= sp * (1 - this.mouse.x / margin);
    else if (this.mouse.x > this.cam.vw - margin)
      this.cam.camX += sp * (1 - (this.cam.vw - this.mouse.x) / margin);
    this.clampCamera();
  }

  private frame(now: number): void {
    const dt = Math.min(100, now - this.last);
    this.last = now;
    const g = this.game;

    if (g) {
      const advancing = g.status === 'playing' && !g.paused;
      if (advancing) {
        const mult = g.fast ? 3 : 1;
        this.acc += dt * mult;
        let guard = 0;
        while (this.acc >= STEP_MS && guard < 30) {
          tick(g, this.particles, this.audio);
          this.acc -= STEP_MS;
          guard++;
        }
      }
      if (!g.paused) this.particles.update();

      // Hover detection.
      if (this.mouse.inside && g.status === 'playing') {
        const wx = screenToWorldX(this.cam, this.mouse.x);
        const wy = screenToWorldY(this.cam, this.mouse.y);
        g.hoverId = findRobotAt(g, wx, wy)?.id ?? null;
      } else {
        g.hoverId = null;
      }

      this.edgeScroll(dt);
      this.renderer.render(
        this.ctx,
        this.mctx,
        this.mini.width,
        this.mini.height,
        g,
        this.cam,
        this.particles,
        this.mouse,
        now / 1000,
      );
      updateHUD(this.refs, g);

      if ((g.status === 'won' || g.status === 'lost') && !this.resultShown) {
        this.onResult(g);
      }
    }

    requestAnimationFrame((t) => this.frame(t));
  }

  private onResult(g: GameState): void {
    this.resultShown = true;
    if (g.status === 'won') {
      this.audio.win();
      if (g.levelIndex + 1 > this.clearedCount) {
        this.clearedCount = g.levelIndex + 1;
        this.saveProgress();
      }
    } else {
      this.audio.lose();
    }
    showResult(this.refs.overlay, g, {
      onRetry: () => this.loadLevel(g.levelIndex),
      onNext: () => this.loadLevel(g.levelIndex + 1),
      onMenu: () => this.toLevelSelect(),
    });
  }
}
