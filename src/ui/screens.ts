import { LEVELS } from '../levels';
import type { GameState } from '../game/state';

function open(overlay: HTMLElement, html: string): void {
  overlay.innerHTML = html;
  overlay.classList.add('show');
}

export function hideOverlay(overlay: HTMLElement): void {
  overlay.classList.remove('show');
  overlay.innerHTML = '';
}

/** Main title / campaign entry screen. */
export function showTitle(
  overlay: HTMLElement,
  clearedCount: number,
  handlers: { onPlay: () => void; onSelect: () => void },
): void {
  const resume = clearedCount > 0 && clearedCount < LEVELS.length;
  open(
    overlay,
    /* html */ `
    <div class="screen title">
      <div class="robot-mark" aria-hidden="true">
        <span class="antenna"></span>
        <span class="head"><i class="eye"></i><i class="eye"></i></span>
      </div>
      <h1>TINY&nbsp;ROBOTS</h1>
      <p class="tag">Industrial Rescue Operations</p>
      <p class="blurb">A stream of little robots is marching out of a damaged drop pod &mdash; and
      they don't think for themselves. Install gadgets to guide enough of them past coolant,
      crushers and laser cutters, and into the charging portal before the clock runs out.</p>
      <div class="btns">
        <button class="primary" id="scPlay">${resume ? 'Continue' : 'Start Campaign'}</button>
        <button id="scSelect">Level Select</button>
      </div>
      <p class="hint">Tip: arm a gadget below, then click a robot to install it.</p>
    </div>`,
  );
  overlay.querySelector<HTMLButtonElement>('#scPlay')!.onclick = handlers.onPlay;
  overlay.querySelector<HTMLButtonElement>('#scSelect')!.onclick = handlers.onSelect;
}

/** Level-select grid. Levels beyond `clearedCount` are locked. */
export function showLevelSelect(
  overlay: HTMLElement,
  clearedCount: number,
  handlers: { onPick: (i: number) => void; onBack: () => void },
): void {
  const unlocked = Math.min(clearedCount + 1, LEVELS.length);
  const cards = LEVELS.map((lvl, i) => {
    const cleared = i < clearedCount;
    const locked = i >= unlocked;
    const status = cleared ? '✓ Cleared' : locked ? '🔒 Locked' : 'Ready';
    return /* html */ `
      <button class="lvl-card ${locked ? 'locked' : ''} ${cleared ? 'cleared' : ''}" data-i="${i}" ${locked ? 'disabled' : ''}>
        <span class="num">${String(i + 1).padStart(2, '0')}</span>
        <span class="nm">${lvl.name}</span>
        <span class="br">${lvl.brief}</span>
        <span class="st">${status}</span>
      </button>`;
  }).join('');
  open(
    overlay,
    /* html */ `
    <div class="screen select">
      <h2>Select a Sector</h2>
      <div class="lvl-grid">${cards}</div>
      <div class="btns"><button id="lsBack">← Back</button></div>
    </div>`,
  );
  overlay.querySelectorAll<HTMLButtonElement>('.lvl-card:not(.locked)').forEach((b) => {
    b.onclick = () => handlers.onPick(Number(b.dataset.i));
  });
  overlay.querySelector<HTMLButtonElement>('#lsBack')!.onclick = handlers.onBack;
}

/** Pre-level briefing with the objective and a "release" trigger. */
export function showBriefing(overlay: HTMLElement, g: GameState, onRelease: () => void): void {
  open(
    overlay,
    /* html */ `
    <div class="screen briefing">
      <p class="sector">Sector ${String(g.levelIndex + 1).padStart(2, '0')}</p>
      <h2>${g.def.name}</h2>
      <p class="blurb">${g.def.brief}</p>
      <div class="objectives">
        <div><span class="k">Rescue</span><span class="v">${g.needed} / ${g.total}</span></div>
        <div><span class="k">Time</span><span class="v">${Math.floor(g.def.time / 60)}:${String(g.def.time % 60).padStart(2, '0')}</span></div>
      </div>
      <button class="primary pulse" id="brRelease">▶ Release Robots</button>
      <p class="hint">Click a robot with a gadget armed to install it.</p>
    </div>`,
  );
  overlay.querySelector<HTMLButtonElement>('#brRelease')!.onclick = onRelease;
}

/** End-of-level result. */
export function showResult(
  overlay: HTMLElement,
  g: GameState,
  handlers: { onRetry: () => void; onNext: () => void; onMenu: () => void },
): void {
  const won = g.status === 'won';
  const isLast = g.levelIndex >= LEVELS.length - 1;
  open(
    overlay,
    /* html */ `
    <div class="screen result ${won ? 'win' : 'lose'}">
      <h1>${won ? 'Sector Cleared' : 'Mission Failed'}</h1>
      <p class="big">${g.saved} <span>of ${g.total} rescued</span></p>
      <p class="sub">${
        won
          ? isLast
            ? 'Every robot is home. You have cleared the facility!'
            : 'Target reached — the next sector is online.'
          : `You needed ${g.needed}. Recalibrate and try again.`
      }</p>
      <div class="btns">
        <button id="rsMenu">Level Select</button>
        <button id="rsRetry">Retry</button>
        ${won && !isLast ? '<button class="primary" id="rsNext">Next Sector →</button>' : ''}
        ${won && isLast ? '<span class="alldone">🏆 Campaign Complete</span>' : ''}
      </div>
    </div>`,
  );
  overlay.querySelector<HTMLButtonElement>('#rsRetry')!.onclick = handlers.onRetry;
  overlay.querySelector<HTMLButtonElement>('#rsMenu')!.onclick = handlers.onMenu;
  const next = overlay.querySelector<HTMLButtonElement>('#rsNext');
  if (next) next.onclick = handlers.onNext;
}
