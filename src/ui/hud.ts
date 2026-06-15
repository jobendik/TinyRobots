import { GADGET_ORDER } from '../core/gadgets';
import type { GadgetId } from '../core/types';
import { GADGETS, CATEGORY_COLOR } from '../config/theme';
import { robotsInPlay, type GameState } from '../game/state';
import type { UIRefs } from './layout';

/** Build the gadget rack buttons (called once per level load). */
export function buildGadgetRack(refs: UIRefs, g: GameState, onArm: (id: GadgetId) => void): void {
  refs.gadgets.innerHTML = '';
  GADGET_ORDER.forEach((id, i) => {
    const meta = GADGETS[id];
    const b = document.createElement('button');
    b.className = 'gadget';
    b.dataset.gadget = id;
    b.style.setProperty('--accent', CATEGORY_COLOR[meta.category]);
    b.title = `${meta.name} — ${meta.blurb}`;
    b.innerHTML =
      `<span class="ic" aria-hidden="true">${meta.icon}</span>` +
      `<span class="ct" data-ct="${id}">${g.gadgetsMax[id]}</span>` +
      `<span class="lb">${meta.name}</span>` +
      `<kbd>${i + 1}</kbd>`;
    b.addEventListener('click', () => onArm(id));
    refs.gadgets.appendChild(b);
  });
  updateHUD(refs, g);
}

/** Refresh all live HUD values from the current game state. */
export function updateHUD(refs: UIRefs, g: GameState): void {
  refs.lvlName.textContent = `${g.levelIndex + 1}. ${g.def.name}`;
  refs.savedCount.textContent = `${g.saved}/${g.needed}`;
  refs.savedCount.parentElement?.classList.toggle('reached', g.saved >= g.needed);
  refs.inCount.textContent = String(robotsInPlay(g));

  const mm = Math.floor(g.timeLeft / 60);
  const ss = Math.floor(g.timeLeft % 60);
  refs.timeC.textContent = `${mm}:${ss < 10 ? '0' : ''}${ss}`;
  refs.timeC.parentElement?.classList.toggle('low', g.timeLeft <= 15);
  refs.rateC.textContent = String(g.releaseRate);

  for (const id of GADGET_ORDER) {
    const btn = refs.gadgets.querySelector<HTMLButtonElement>(`.gadget[data-gadget="${id}"]`);
    if (!btn) continue;
    const ct = btn.querySelector<HTMLElement>(`[data-ct="${id}"]`);
    if (ct) ct.textContent = String(g.gadgets[id]);
    const unavailable = g.gadgetsMax[id] === 0;
    btn.classList.toggle('unavailable', unavailable);
    btn.classList.toggle('empty', !unavailable && g.gadgets[id] === 0);
    btn.classList.toggle('armed', g.armed === id);
  }

  refs.btnPause.classList.toggle('on', g.paused);
  refs.btnFast.classList.toggle('on', g.fast);
}
