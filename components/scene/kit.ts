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

/* ---------- the two trees, both described by an outline that decorations hang on ---------- */
export const TREE_BASE = 0.95;
export function outline(tree: 'fir' | 'palm'): THREE.Vector2[] {
  if (tree === 'fir') return Array.from({ length: 24 }, (_, i) => { const t = i / 23; return new THREE.Vector2(Math.max(0.001, 1.95 * (1 - t) ** 0.92), TREE_BASE + 0.35 + t * 4.35); });
  const key = [[0.34, 0], [0.26, 1.4], [0.24, 2.5], [1.7, 2.35], [2.2, 2.75], [1.95, 3.4], [1.1, 4.05], [0.001, 4.45]];
  return Array.from({ length: 24 }, (_, i) => {
    const f = (i / 23) * (key.length - 1); const a = Math.min(key.length - 2, Math.floor(f)); const t = f - a;
    return new THREE.Vector2(key[a][0] + (key[a + 1][0] - key[a][0]) * t, TREE_BASE + key[a][1] + (key[a + 1][1] - key[a][1]) * t);
  });
}
export function onOutline(points: THREE.Vector2[], u: number, v: number, out = new THREE.Vector3()) {
  const f = Math.min(0.9999, Math.max(0, v)) * (points.length - 1); const a = Math.floor(f); const t = f - a;
  const r = points[a].x + (points[a + 1].x - points[a].x) * t; const y = points[a].y + (points[a + 1].y - points[a].y) * t;
  return out.set(Math.sin(u * Math.PI * 2) * r, y, Math.cos(u * Math.PI * 2) * r);
}

export type Leaf = { m: THREE.Matrix4; order: number; shade: number };
const UP = new THREE.Vector3(0, 1, 0);
export function leaves(tree: 'fir' | 'palm'): Leaf[] {
  const out: Leaf[] = [];
  const pos = new THREE.Vector3(); const dir = new THREE.Vector3(); const q = new THREE.Quaternion(); const sc = new THREE.Vector3();
  const add = (order: number, shade: number, l: number, w: number, flat = 1) => { q.setFromUnitVectors(UP, dir.normalize()); out.push({ m: new THREE.Matrix4().compose(pos, q, sc.set(w, l, w * flat)), order, shade }); };
  if (tree === 'fir') {
    const N = 620;
    for (let i = 0; i < N; i++) {
      const t = (i / N) ** 1.25; const a = i * 2.39996; const r = 1.95 * (1 - t) ** 0.92;
      dir.set(Math.cos(a) * 0.62, -0.78 + 0.5 * t ** 3, Math.sin(a) * 0.62);
      const l = 0.42 + 0.5 * (1 - t);
      pos.set(Math.cos(a) * r * 0.86, TREE_BASE + 0.5 + t * 4.15, Math.sin(a) * r * 0.86);
      add(t, Math.sin(i * 12.9) * 0.5 + 0.5, l, 0.5 + 0.45 * (1 - t));
    }
  } else {
    const F = 13; const L = 17;
    for (let f = 0; f < F; f++) {
      const a = (f / F) * Math.PI * 2 + (f % 2) * 0.18; const drop = f % 2 ? 1.75 : 1.05; const len = f % 2 ? 2.25 : 2.0;
      for (let k = 1; k <= L; k++) {
        const u = k / L; const r = len * u; const y = TREE_BASE + 3.75 + Math.sin(u * 2.1) * 0.75 - drop * u * u;
        const slope = Math.cos(u * 2.1) * 1.57 - 2 * drop * u;
        for (const side of [-1, 1]) {
          const w = Math.sin(Math.PI * (0.16 + 0.78 * u)) * 0.62;
          dir.set(Math.cos(a) * 0.75 - Math.sin(a) * side, slope * 0.2 - 0.5, Math.sin(a) * 0.75 + Math.cos(a) * side);
          const n = dir.clone().normalize();
          pos.set(Math.cos(a) * r, y, Math.sin(a) * r).addScaledVector(n, w * 0.42);
          add(0.35 + u * 0.6, side > 0 ? 0.75 : 0.25, w * 1.15, 0.55, 0.5);
        }
      }
    }
  }
  return out;
}
