/** Typed references to every persistent UI element in the game shell. */
export interface UIRefs {
  app: HTMLElement;
  lvlName: HTMLElement;
  inCount: HTMLElement;
  savedCount: HTMLElement;
  timeC: HTMLElement;
  rateC: HTMLElement;
  rateUp: HTMLButtonElement;
  rateDn: HTMLButtonElement;
  btnPause: HTMLButtonElement;
  btnFast: HTMLButtonElement;
  btnSelfDestruct: HTMLButtonElement;
  btnMute: HTMLButtonElement;
  btnMenu: HTMLButtonElement;
  mini: HTMLCanvasElement;
  stage: HTMLElement;
  canvas: HTMLCanvasElement;
  overlay: HTMLElement;
  gadgets: HTMLElement;
}

const SHELL = /* html */ `
  <div id="topbar">
    <span id="lvlName">—</span>
    <div class="stat"><span class="k">In Play</span><span class="v" id="inCount">0</span></div>
    <div class="stat saved"><span class="k">Rescued</span><span class="v" id="savedCount">0/0</span></div>
    <div class="stat time"><span class="k">Time</span><span class="v" id="timeC">0:00</span></div>
    <div class="rate">
      <button id="rateDn" aria-label="Decrease release rate">−</button>
      <span class="k">Rate</span>
      <span class="v" id="rateC">50</span>
      <button id="rateUp" aria-label="Increase release rate">+</button>
    </div>
    <span class="spacer"></span>
    <button class="tbtn" id="btnPause" title="Pause (Space)">⏸</button>
    <button class="tbtn" id="btnFast" title="Fast-forward (F)">⏩</button>
    <button class="tbtn danger" id="btnSelfDestruct" title="Emergency self-destruct (N)">☢</button>
    <button class="tbtn" id="btnMute" title="Mute">🔊</button>
    <button class="tbtn" id="btnMenu" title="Level select (Esc)">☰</button>
    <canvas id="mini" width="150" height="56"></canvas>
  </div>
  <div id="stage">
    <canvas id="game"></canvas>
    <div id="overlay"></div>
  </div>
  <div id="rack"><div id="gadgets"></div></div>
`;

/** Build the persistent shell into `root` and return element references. */
export function buildLayout(root: HTMLElement): UIRefs {
  root.innerHTML = SHELL;
  const pick = <T extends HTMLElement>(id: string): T => {
    const e = root.querySelector<T>(`#${id}`);
    if (!e) throw new Error(`Missing UI element #${id}`);
    return e;
  };
  return {
    app: root,
    lvlName: pick('lvlName'),
    inCount: pick('inCount'),
    savedCount: pick('savedCount'),
    timeC: pick('timeC'),
    rateC: pick('rateC'),
    rateUp: pick<HTMLButtonElement>('rateUp'),
    rateDn: pick<HTMLButtonElement>('rateDn'),
    btnPause: pick<HTMLButtonElement>('btnPause'),
    btnFast: pick<HTMLButtonElement>('btnFast'),
    btnSelfDestruct: pick<HTMLButtonElement>('btnSelfDestruct'),
    btnMute: pick<HTMLButtonElement>('btnMute'),
    btnMenu: pick<HTMLButtonElement>('btnMenu'),
    mini: pick<HTMLCanvasElement>('mini'),
    stage: pick('stage'),
    canvas: pick<HTMLCanvasElement>('game'),
    overlay: pick('overlay'),
    gadgets: pick('gadgets'),
  };
}
