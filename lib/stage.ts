/**
 * The one shared, non-React state the 3D scene reads every frame.
 * Scroll (or the unwrap timer) writes a target; the rig eases towards it and
 * turns it into the handful of 0–1 values each part of the scene follows.
 */
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const seg = (x: number, a: number, b: number) => clamp((x - a) / (b - a));
export const ease = (x: number, a = 0, b = 1) => { const t = seg(x, a, b); return t * t * (3 - 2 * t); };
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export type Mode = 'site' | 'gift';

export const stage = {
  mode: 'site' as Mode,
  target: 0, // scroll progress, 0–1
  s: 0,
  giftTarget: 0, // 0 wrapped, 1 open
  g: 0,
  intro: 0, // seconds since the scene was ready
  spin: 0,
  spinTo: 0,
  px: 0, // pointer, −1…1
  py: 0,
  still: false, // prefers-reduced-motion
  panel: { w: 0, h: 0 }, // space the maker panel covers, in px (w on desktop, h on phones)
  low: 230, // height of the words under an opened gift, in px
  capture: null as null | ((top: number, bottom: number) => HTMLCanvasElement),
  p: { hero: 0, lid: 0, burst: 0, clear: 0, ring: 0, tree: 0, greet: 0, make: 0, red: 0, theme: 0 },
};

export function readStage() {
  const p = stage.p;
  if (stage.mode === 'gift') {
    const g = stage.g;
    p.hero = 1; p.lid = ease(g, 0, 0.3); p.burst = seg(g, 0.12, 0.7); p.clear = ease(g, 0.6, 0.95);
    p.ring = -1; p.tree = seg(g, 0.32, 0.85); p.greet = seg(g, 0.66, 1); p.make = 0; p.red = 0; p.theme = 1;
  } else {
    const s = stage.s;
    p.hero = ease(s, 0.09, 0.24); p.lid = ease(s, 0.13, 0.3); p.burst = seg(s, 0.18, 0.44); p.clear = ease(s, 0.64, 0.76);
    p.ring = seg(s, 0.32, 0.71); p.tree = seg(s, 0.72, 0.9); p.greet = seg(s, 0.88, 0.98); p.make = ease(s, 0.85, 1);
    p.red = ease(s, 0.12, 0.23); p.theme = ease(s, 0.7, 0.79);
  }
  return p;
}
