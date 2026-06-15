/**
 * 2D camera mapping world pixels to screen pixels. The world is drawn at an
 * integer-ish zoom; the camera pans horizontally (and is centred vertically
 * when the level is shorter than the viewport).
 */
export interface Camera {
  zoom: number;
  camX: number;
  camY: number;
  vw: number; // viewport width (CSS px)
  vh: number; // viewport height (CSS px)
}

export function createCamera(): Camera {
  return { zoom: 2.6, camX: 0, camY: 0, vw: 0, vh: 0 };
}

export const worldToScreenX = (cam: Camera, x: number): number => x * cam.zoom - cam.camX;
export const worldToScreenY = (cam: Camera, y: number): number => y * cam.zoom - cam.camY;
export const screenToWorldX = (cam: Camera, sx: number): number => (sx + cam.camX) / cam.zoom;
export const screenToWorldY = (cam: Camera, sy: number): number => (sy + cam.camY) / cam.zoom;

/** Fit the level vertically and clamp the pan. */
export function fitView(cam: Camera, worldW: number, worldH: number): void {
  cam.zoom = Math.max(1.4, Math.min(4.2, cam.vh / worldH));
  clampCamera(cam, worldW, worldH);
}

/** Keep the camera within world bounds; centre an axis when the world is small. */
export function clampCamera(cam: Camera, worldW: number, worldH: number): void {
  const pxW = worldW * cam.zoom;
  const pxH = worldH * cam.zoom;
  cam.camX = Math.max(0, Math.min(pxW - cam.vw, cam.camX));
  if (pxW <= cam.vw) cam.camX = (pxW - cam.vw) / 2;
  cam.camY = pxH <= cam.vh ? (pxH - cam.vh) / 2 : Math.max(0, Math.min(pxH - cam.vh, cam.camY));
}
