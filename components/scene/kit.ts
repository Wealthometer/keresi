import * as THREE from 'three';
import { Font } from 'three/examples/jsm/loaders/FontLoader.js';
import { TextGeometry } from 'three/examples/jsm/geometries/TextGeometry.js';
import paytone from '@/lib/paytone.json';
import { COLOURS } from '@/lib/card';

/* ---------- lettering ---------- */
const font = new Font(paytone as never);
const glyphs = (paytone as { glyphs: Record<string, { ha: number }> }).glyphs;
const cache = new Map<string, THREE.BufferGeometry>();

export function letter(ch: string) {
  let g = cache.get(ch);
  if (!g) {
    g = new TextGeometry(ch, { font, size: 1, depth: 0.26, curveSegments: 6, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.028, bevelSegments: 5 });
    g.translate(-glyphs[ch].ha / 2000, 0, -0.13);
    cache.set(ch, g);
  }
  return g;
}
export type Glyph = { ch: string; x: number };
export function layLine(text: string): { glyphs: Glyph[]; width: number } {
  const out: Glyph[] = [];
  let x = 0;
  for (const raw of text.normalize('NFC')) {
    const ch = glyphs[raw] ? raw : raw.normalize('NFD')[0];
    const g = glyphs[ch];
    if (!g) continue;
    const w = g.ha / 1000 + 0.035;
    if (ch !== ' ') out.push({ ch, x: x + w / 2 });
    x += w;
  }
  return { glyphs: out.map((g) => ({ ...g, x: g.x - x / 2 })), width: x };
}

/* ---------- patterns drawn in code ---------- */
function texture(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}
/** Aso-oke: bands woven along the cloth, with small lozenges in the middle band. */
let cloth: THREE.Texture | null = null;
export const asoOke = () => (cloth ??= texture(256, 256, (c) => {
  const bands: [string, number][] = [['#D3122E', 34], ['#FFF4F5', 10], ['#7A0A24', 26], ['#FF8FA8', 12], ['#FFF4F5', 92], ['#FF8FA8', 12], ['#7A0A24', 26], ['#FFF4F5', 10], ['#D3122E', 34]];
  let y = 0;
  for (const [f, h] of bands) { c.fillStyle = f; c.fillRect(0, y, 256, h); y += h; }
  for (let i = 0; i < 4; i++) {
    const x = i * 64 + 32;
    for (const [r, f] of [[34, '#D3122E'], [22, '#FFF4F5'], [12, '#0B5D44']] as const) {
      c.fillStyle = f; c.beginPath(); c.moveTo(x, 128 - r); c.lineTo(x + r * 0.86, 128); c.lineTo(x, 128 + r); c.lineTo(x - r * 0.86, 128); c.fill();
    }
  }
  for (let i = 0; i < 128; i++) { c.fillStyle = i % 2 ? 'rgba(40,0,12,.09)' : 'rgba(255,255,255,.07)'; c.fillRect(i * 2, 0, 2, 256); }
}));
/** Ankara roundels for the print ball. */
const prints = new Map<number, THREE.Texture>();
export function ankara(ci: number) {
  let t = prints.get(ci);
  if (!t) {
    const base = COLOURS[ci].hex;
    const a = ci === 2 ? '#D3122E' : '#FFFFFF';
    const b = ci === 0 || ci === 1 ? '#3A0714' : '#FF7D9B';
    t = texture(512, 256, (c) => {
      c.fillStyle = base; c.fillRect(0, 0, 512, 256);
      const dot = (x: number, y: number, r: number, f: string) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
      for (let i = 0; i < 5; i++) for (const [y, o] of [[128, 0], [30, 51], [226, 51]]) {
        const x = i * 102.4 + o + 26;
        for (const X of [x, x - 512]) { dot(X, y, 40, a); dot(X, y, 31, base); dot(X, y, 22, b); dot(X, y, 11, a); for (let k = 0; k < 12; k++) dot(X + Math.cos(k * 0.5236) * 47, y + Math.sin(k * 0.5236) * 47, 3.6, a); }
      }
    });
    prints.set(ci, t);
  }
  return t;
}
const canes = new Map<number, THREE.Texture>();
export function caneStripe(ci: number) {
  let t = canes.get(ci);
  if (!t) {
    t = texture(64, 64, (c) => {
      c.fillStyle = '#FFFFFF'; c.fillRect(0, 0, 64, 64); c.fillStyle = ci === 2 ? '#D3122E' : COLOURS[ci].hex;
      for (const o of [-64, 0, 64]) { c.beginPath(); c.moveTo(o, 0); c.lineTo(o + 32, 0); c.lineTo(o + 96, 64); c.lineTo(o + 64, 64); c.fill(); }
    });
    t.repeat.set(7, 1);
    canes.set(ci, t);
  }
  return t;
}
