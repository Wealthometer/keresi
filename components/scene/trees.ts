import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { TreeId } from '@/lib/card';

/**
 * Every tree is the same kit of parts, so a new one is one entry in `build`:
 *  - outline: the surface decorations hang on, from the trunk (v = 0) to the tip (v = 1)
 *  - leaves:  one small shape repeated hundreds of times in a single draw
 *  - extras:  flowers, fruit or snow, also a single draw
 *  - bark, core: the trunk, and the dark inside that stops you seeing through the leaves
 */
export type Leaf = { m: THREE.Matrix4; order: number; shade: number; colour?: string };
export type TreeParts = {
  outline: THREE.Vector2[];
  leaf: THREE.BufferGeometry; leaves: Leaf[];
  extra?: THREE.BufferGeometry; extras: Leaf[]; extraColour?: 'white' | 'accent';
  bark: THREE.BufferGeometry; striped?: boolean; core?: THREE.BufferGeometry;
  /** Where the string of pearls runs: [from v, to v, turns]. */
  pearls: [number, number, number][];
};

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);
const GOLDEN = 2.39996;
const wob = (n: number) => Math.sin(n * 12.9898) * 0.5; // steady pseudo-random, −0.5…0.5
const ring = (a: number, r: number, y: number) => V(Math.sin(a) * r, y, Math.cos(a) * r);

/* ---------- outlines ---------- */
const N = 24;
export function onOutline(points: THREE.Vector2[], u: number, v: number, out = new THREE.Vector3()) {
  const f = Math.min(0.9999, Math.max(0, v)) * (points.length - 1); const a = Math.floor(f); const t = f - a;
  const r = points[a].x + (points[a + 1].x - points[a].x) * t; const y = points[a].y + (points[a + 1].y - points[a].y) * t;
  return out.set(Math.sin(u * Math.PI * 2) * r, y, Math.cos(u * Math.PI * 2) * r);
}
const through = (key: [number, number][]) => Array.from({ length: N }, (_, i) => {
  const f = (i / (N - 1)) * (key.length - 1); const a = Math.min(key.length - 2, Math.floor(f)); const t = f - a;
  return new THREE.Vector2(key[a][0] + (key[a + 1][0] - key[a][0]) * t, key[a][1] + (key[a + 1][1] - key[a][1]) * t);
});
const cone = (low: number, tip: number, reach: (t: number) => number) => Array.from({ length: N }, (_, i) => { const t = i / (N - 1); return new THREE.Vector2(t === 1 ? 0.001 : reach(t), low - 0.12 + t * (tip - low + 0.12)); });

/* ---------- small shapes ---------- */
/** Collects cones laid along a stem into one geometry, dark at the stem and bright at the tips. */
function needles(count: number, radius: number, each: (i: number) => { y: number; dir: THREE.Vector3; len: number }, bend: number) {
  const pos: number[] = []; const nor: number[] = []; const col: number[] = [];
  const spike = new THREE.ConeGeometry(radius, 1, 5, 1, true).toNonIndexed().translate(0, 0.5, 0);
  const p = spike.attributes.position; const n = spike.attributes.normal;
  const v = V(0, 0, 0); const w = V(0, 0, 0); const m = new THREE.Matrix4(); const q = new THREE.Quaternion();
  for (let i = 0; i < count; i++) {
    const { y, dir, len } = each(i);
    m.compose(V(0, y, y * y * bend), q.setFromUnitVectors(UP, dir.normalize()), V(1, len, 1));
    for (let k = 0; k < p.count; k++) {
      const c = 0.34 + 0.3 * y + 0.42 * p.getY(k);
      v.fromBufferAttribute(p, k).applyMatrix4(m); w.fromBufferAttribute(n, k).applyQuaternion(q);
      pos.push(v.x, v.y, v.z); nor.push(w.x, w.y, w.z); col.push(c, c, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}
const sprig = () => needles(31, 0.058, (i) => {
  if (i === 30) return { y: 0.72, dir: V(0, 1, 0), len: 0.34 };
  const y = 0.02 + (i / 30) * 0.76; const a = i * GOLDEN; const lean = 0.86 - y * 0.3;
  return { y, dir: V(Math.cos(a) * lean, 0.62, Math.sin(a) * lean * 0.62), len: 0.36 - y * 0.12 };
}, 0.2);
/** Long soft needles that hang from the branch, for the whistling pine. */
const wisp = () => needles(24, 0.03, (i) => {
  if (i === 23) return { y: 0.7, dir: V(0, 1, -0.25), len: 0.5 };
  const y = 0.08 + (i / 23) * 0.72; const a = i * GOLDEN;
  return { y, dir: V(Math.cos(a) * 0.5, 0.75, Math.sin(a) * 0.3 - 0.62), len: 0.62 - y * 0.12 };
}, 0.1);
function shaded(g: THREE.BufferGeometry, tone: (y: number) => number) {
  const p = g.attributes.position; const col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) col.fill(tone(p.getY(i)), i * 3, i * 3 + 3);
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}
/** A folded leaf, one unit long, for the broad-leaved trees. */
function blade(width: number, droop: number) {
  const S = 5; const pos: number[] = []; const idx: number[] = [];
  for (let i = 0; i <= S; i++) { const y = i / S; const w = width * Math.sin(Math.PI * (0.08 + 0.92 * y) ** 0.8); const z = -droop * y * y; pos.push(-w, y, z + w * 0.35, 0, y, z, w, y, z + w * 0.35); }
  for (let i = 0; i < S; i++) { const a = i * 3; for (const k of [0, 1]) idx.push(a + k, a + k + 1, a + k + 3, a + k + 1, a + k + 4, a + k + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return shaded(g, (y) => 0.5 + 0.5 * y);
}
/** Five open petals facing +Z. */
function flower() {
  const petals = Array.from({ length: 5 }, (_, i) => blade(0.34, -0.3).rotateZ((i * Math.PI * 2) / 5));
  const heart = shaded(new THREE.SphereGeometry(0.16, 8, 6).translate(0, 0, 0.1), () => 0.55);
  heart.deleteAttribute('uv');
  return mergeGeometries([...petals, heart])!;
}
const plain = (g: THREE.BufferGeometry) => { for (const k of ['uv', 'color']) if (g.hasAttribute(k)) g.deleteAttribute(k); return g; };
const join = (list: THREE.BufferGeometry[]) => mergeGeometries(list.map((g) => plain(g.index ? g.toNonIndexed() : g)))!;
const lathe = (key: [number, number][], seg = 20) => new THREE.LatheGeometry(key.map(([x, y]) => new THREE.Vector2(x, y)), seg);
/** A tapering branch from one point to another, bowed upwards. */
function limb(from: THREE.Vector3, to: THREE.Vector3, r0: number, r1: number, bow = 0.25) {
  const mid = from.clone().lerp(to, 0.5); mid.y -= bow;
  const curve = new THREE.QuadraticBezierCurve3(from, mid, to); const T = 8; const R = 8;
  const g = new THREE.TubeGeometry(curve, T, 1, R); const p = g.attributes.position; const c = V(0, 0, 0); const v = V(0, 0, 0);
  for (let i = 0; i <= T; i++) { curve.getPointAt(i / T, c); const r = r0 + (r1 - r0) * (i / T); for (let j = 0; j <= R; j++) { const k = i * (R + 1) + j; v.fromBufferAttribute(p, k).sub(c).multiplyScalar(r).add(c); p.setXYZ(k, v.x, v.y, v.z); } }
  return g;
}
const blob = (at: THREE.Vector3, x: number, y = x) => new THREE.SphereGeometry(1, 16, 12).scale(x, y, x).translate(at.x, at.y, at.z);

/* ---------- placing ---------- */
/** Lays a unit shape along `dir` with its curl facing up, so that its far end lands on `tip`. */
function lay(tip: THREE.Vector3, dir: THREE.Vector3, len: number, width = len): THREE.Matrix4 {
  const d = dir.clone().normalize();
  const side = new THREE.Vector3().crossVectors(d, UP); if (side.lengthSq() < 1e-5) side.set(1, 0, 0); side.normalize();
  const top = new THREE.Vector3().crossVectors(side, d);
  const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(side, d, top));
  return new THREE.Matrix4().compose(tip.clone().addScaledVector(d, -len), q, V(width, len, width));
}
const outward = (a: number, slope: number) => V(Math.sin(a) * Math.cos(slope), Math.sin(slope), Math.cos(a) * Math.cos(slope));

/* ---------- the trees ---------- */
const FIR = { low: 1.62, tip: 5.42, wide: 1.86, tiers: 9 };
const firReach = (t: number) => FIR.wide * (1 - t) ** 0.94 + 0.05;
function fir(snow: boolean): TreeParts {
  const leaves: Leaf[] = []; const extras: Leaf[] = []; let id = 0;
  const gap = (FIR.tip - FIR.low) / FIR.tiers;
  const add = (a: number, r: number, y: number, slope: number, len: number, order: number, shade: number) => leaves.push({ m: lay(ring(a, r, y), outward(a, slope), len, len * 0.95), order, shade });
  for (let j = 0; j < FIR.tiers; j++) {
    const t = j / FIR.tiers; const R = firReach(t); const y = FIR.low + t * (FIR.tip - FIR.low); const n = Math.max(6, Math.round(R * 14)); const len = 0.4 + 0.42 * (1 - t);
    // Each tier: a full skirt of drooping branches, then two shorter rows tucked in above it.
    for (const [row, r, up, slope, scale] of [[0, 1, 0, -0.42, 1], [1, 0.87, 0.36, -0.26, 0.94], [2, 0.72, 0.7, -0.08, 0.88]] as const) {
      const count = Math.max(5, Math.round(n * (1 - row * 0.13)));
      for (let i = 0; i < count; i++) {
        id++; const a = ((i + row * 0.5 + j * 0.37) / count) * Math.PI * 2 + wob(id) * 0.09; const rr = R * r * (1 + wob(id + 3) * 0.06); const yy = y + up * gap + wob(id + 7) * 0.06; const s = slope + t * 0.35 + wob(id + 5) * 0.12;
        add(a, rr, yy, s, len * scale, t + row * 0.03, 0.62 + row * 0.02 + wob(id + 9) * 0.5);
        if (snow && (row === 0 ? (i + j) % 2 === 0 : row === 1 && (i + j) % 3 === 0)) { const d = outward(a, s); const at = ring(a, rr, yy).addScaledVector(d, -len * 0.36); at.y += len * 0.13; const w = 0.1 + len * (0.13 + wob(id + 2) * 0.09); extras.push({ m: new THREE.Matrix4().compose(at, new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), d), V(w, w * 0.4, w * 1.35)), order: 0.62 + t * 0.3, shade: 1 }); }
      }
    }
  }
  for (let i = 0; i < 6; i++) add((i / 6) * Math.PI * 2, 0.17, FIR.tip - 0.14, 0.95, 0.42, 0.97, 0.9);
  add(0, 0, FIR.tip, Math.PI / 2, 0.44, 1, 1);
  return {
    outline: cone(FIR.low, FIR.tip, firReach), leaf: sprig(), leaves, extras, extraColour: 'white', extra: snow ? shaded(new THREE.SphereGeometry(1, 12, 8), () => 1) : undefined,
    bark: new THREE.CylinderGeometry(0.2, 0.26, 3, 14).translate(0, 0.4, 0), core: lathe([[0.001, FIR.low + 0.02], [FIR.wide * 0.62, FIR.low + 0.1], [FIR.wide * 0.3, FIR.low + 2], [0.03, FIR.tip - 0.12]]),
    pearls: [[0.06, 0.92, 5.6]],
  };
}
function palm(): TreeParts {
  const leaves: Leaf[] = []; const F = 13; const L = 17; const pos = V(0, 0, 0); const dir = V(0, 0, 0); const q = new THREE.Quaternion();
  for (let f = 0; f < F; f++) {
    const a = (f / F) * Math.PI * 2 + (f % 2) * 0.18; const drop = f % 2 ? 1.75 : 1.05; const len = f % 2 ? 2.25 : 2;
    for (let k = 1; k <= L; k++) {
      const u = k / L; const r = len * u; const y = 4.7 + Math.sin(u * 2.1) * 0.75 - drop * u * u; const slope = Math.cos(u * 2.1) * 1.57 - 2 * drop * u;
      for (const side of [-1, 1]) {
        const w = Math.sin(Math.PI * (0.16 + 0.78 * u)) * 0.62;
        dir.set(Math.cos(a) * 0.75 - Math.sin(a) * side, slope * 0.2 - 0.5, Math.sin(a) * 0.75 + Math.cos(a) * side).normalize();
        pos.set(Math.cos(a) * r, y, Math.sin(a) * r).addScaledVector(dir, w * 0.42);
        leaves.push({ m: new THREE.Matrix4().compose(pos, q.setFromUnitVectors(UP, dir), V(0.55, w * 1.15, 0.275)), order: 0.35 + u * 0.6, shade: side > 0 ? 0.75 : 0.25 });
      }
    }
  }
  return {
    outline: through([[0.34, 0.95], [0.26, 2.35], [0.24, 3.45], [1.7, 3.3], [2.2, 3.7], [1.95, 4.35], [1.1, 5], [0.001, 5.2]]),
    leaf: shaded(new THREE.CapsuleGeometry(0.13, 0.75, 3, 8), () => 1), leaves, extras: [],
    bark: join(Array.from({ length: 11 }, (_, i) => new THREE.CylinderGeometry(0.29 - i * 0.009, 0.21 - i * 0.007, 0.43, 14).translate(0, 0.35 + i * 0.41, 0))),
    pearls: [[0.02, 0.27, 7], [0.72, 0.92, 3]],
  };
}
function pine(): TreeParts {
  const low = 1.95; const tip = 5.42; const reach = (t: number) => 1.32 * (1 - t) ** 0.8 * (0.72 + 0.28 * Math.min(1, t * 5)) + 0.05; const leaves: Leaf[] = []; let id = 0;
  for (let j = 0; j < 17; j++) {
    const t = j / 17; const R = reach(t); const n = Math.max(5, Math.round(6 + R * 7));
    for (let i = 0; i < n; i++) { id++; const a = (i / n) * Math.PI * 2 + j * 1.1 + wob(id) * 0.35; const len = Math.min(R * 1.02, 0.95) * (0.92 + wob(id + 4) * 0.3) + 0.12; leaves.push({ m: lay(ring(a, R * (0.98 + wob(id + 2) * 0.16), low + t * (tip - low) + wob(id + 6) * 0.14), outward(a, 0.3 + t * 0.5 + wob(id + 8) * 0.2), len, len * 0.85), order: t, shade: 0.6 + wob(id + 1) * 0.7 }); }
  }
  for (let i = 0; i < 5; i++) leaves.push({ m: lay(ring((i / 5) * 6.283, 0.1, tip - 0.06), outward((i / 5) * 6.283, 1.2), 0.5, 0.36), order: 0.98, shade: 0.9 });
  return { outline: cone(low - 0.2, tip, reach), leaf: wisp(), leaves, extras: [], bark: new THREE.CylinderGeometry(0.05, 0.2, 6.1, 12).translate(0, 2.1, 0), pearls: [[0.05, 0.92, 6]] };
}
function baobab(): TreeParts {
  const leaves: Leaf[] = []; const tufts: [THREE.Vector3, number][] = [[V(0, 4.6, 0), 0.62]]; let id = 0;
  for (let i = 0; i < 10; i++) tufts.push([ring((i / 10) * Math.PI * 2 + 0.2, 1.6 + wob(i) * 0.1, 3.9 + wob(i + 5) * 0.2), 0.6]);
  for (let i = 0; i < 6; i++) tufts.push([ring((i / 6) * Math.PI * 2, 0.88, 4.36 + wob(i + 2) * 0.12), 0.62]);
  for (const [c, r] of tufts) for (let k = 0; k < 84; k++) {
    id++; const y = 1 - ((k + 0.5) / 84) * 1.7; const a = k * GOLDEN; const f = Math.sqrt(Math.max(0, 1 - y * y)); const n = V(Math.cos(a) * f, y, Math.sin(a) * f);
    leaves.push({ m: lay(c.clone().addScaledVector(V(n.x, n.y * 0.72, n.z), r * (1 + wob(id) * 0.16)), n.clone().setY(n.y * 0.8 - 0.3), 0.3, 0.27), order: 0.55 + (c.y - 3.7) * 0.35, shade: 0.5 + n.y * 0.4 + wob(id + 3) * 0.3 });
  }
  const top = V(0, 2.75, 0);
  return {
    outline: through([[0.9, 1.05], [0.98, 1.8], [0.74, 2.85], [1.5, 3.3], [2.08, 3.62], [2.02, 4.06], [1.3, 4.62], [0.001, 5.08]]),
    leaf: blade(0.36, 0.14), leaves, extras: [],
    bark: join([lathe([[0.8, -1], [0.84, 0.9], [0.92, 1.6], [0.84, 2.2], [0.62, 2.75], [0.36, 3.1], [0.001, 3.2]], 22), ...tufts.map(([c]) => limb(top.clone().add(V(c.x * 0.2, 0, c.z * 0.2)), c, 0.3, 0.07, 0.3))]),
    core: join(tufts.map(([c, r]) => blob(c, r * 0.68, r * 0.5))), pearls: [[0.03, 0.27, 4], [0.7, 0.92, 1.8]],
  };
}
function flamboyant(): TreeParts {
  const leaves: Leaf[] = []; const extras: Leaf[] = []; const c = V(0, 3.72, 0); const rx = 2.32; const ry = 1.24;
  const on = (y: number, a: number, k = 1) => { const f = Math.sqrt(Math.max(0, 1 - y * y)); return { p: V(Math.sin(a) * f * rx * k, c.y + y * ry * k, Math.cos(a) * f * rx * k), n: V(Math.sin(a) * f, y * 1.3, Math.cos(a) * f).normalize() }; };
  for (let i = 0; i < 300; i++) { const y = 1 - (i / 300) * 1.24; const { p, n } = on(y, i * GOLDEN, 0.98 + wob(i) * 0.05); leaves.push({ m: lay(p, V(n.x, n.y * 0.45 - 0.28, n.z), 0.62, 0.62), order: 0.5 + (1 - y) * 0.2, shade: 0.5 + y * 0.25 + wob(i + 4) * 0.4 }); }
  for (let i = 0; i < 150; i++) {
    const y = 0.99 - (i / 150) * 0.98; const { p, n } = on(y, i * GOLDEN + 1 + wob(i) * 0.5, 1.02 + wob(i + 9) * 0.04); const q = new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), n.setY(n.y + 0.25).normalize());
    const s = 0.2 + wob(i + 3) * 0.06; extras.push({ m: new THREE.Matrix4().compose(p, q, V(s, s, s)), order: 0.72 + (i % 9) * 0.03, shade: 0.8 + wob(i + 6) * 0.4 });
  }
  const fork = V(0, 2.3, 0);
  return {
    outline: through([[0.3, 1], [0.25, 2.2], [0.7, 3.05], [1.75, 3.25], [2.42, 3.6], [2.2, 4.3], [1.2, 4.88], [0.001, 5.04]]),
    leaf: sprig(), leaves, extra: flower(), extras, extraColour: 'accent',
    bark: join([new THREE.CylinderGeometry(0.2, 0.3, 3.4, 14).translate(0, 0.65, 0), ...Array.from({ length: 7 }, (_, i) => limb(fork.clone(), ring((i / 7) * Math.PI * 2 + 0.3, 1.35, 3.75), 0.19, 0.06, 0.16))]),
    core: blob(V(0, 3.85, 0), rx * 0.78, ry * 0.62), pearls: [[0.02, 0.15, 5], [0.6, 0.9, 2.4]],
  };
}
function mango(): TreeParts {
  const leaves: Leaf[] = []; const extras: Leaf[] = []; const c = V(0, 3.52, 0); const rx = 1.92; const ry = 1.66;
  for (let i = 0; i < 1150; i++) {
    const y = 1 - ((i + 0.5) / 1150) * 1.94; const a = i * GOLDEN; const f = Math.sqrt(Math.max(0, 1 - y * y)); const lump = 1 + Math.sin(a * 3 + y * 5) * 0.035 + wob(i) * 0.05;
    leaves.push({ m: lay(V(Math.sin(a) * f * rx * lump, c.y + y * ry * lump, Math.cos(a) * f * rx * lump), V(Math.sin(a) * f, y * 0.75 - 0.42, Math.cos(a) * f), 0.44, 0.4), order: 0.35 + (y + 1) * 0.3, shade: 0.45 + y * 0.25 + wob(i + 5) * 0.5 });
  }
  for (let i = 0; i < 26; i++) { const y = 0.5 - (i / 26) * 1.15; const a = i * GOLDEN + 0.6; const f = Math.sqrt(1 - y * y); extras.push({ m: new THREE.Matrix4().compose(V(Math.sin(a) * f * rx * 1.02, c.y + y * ry - 0.1, Math.cos(a) * f * rx * 1.02), new THREE.Quaternion().setFromEuler(new THREE.Euler(wob(i) * 0.4, a, 0.35)), V(0.16, 0.215, 0.145)), order: 0.8 + (i % 5) * 0.03, shade: 0.9 }); }
  return {
    outline: through([[0.36, 1], [0.3, 1.7], [1.15, 1.98], [1.86, 2.7], [2.02, 3.5], [1.58, 4.45], [0.8, 4.98], [0.001, 5.18]]),
    leaf: blade(0.24, 0.16), leaves, extra: shaded(new THREE.SphereGeometry(1, 14, 10), (y) => 0.78 + y * 0.22), extras, extraColour: 'accent',
    bark: join([new THREE.CylinderGeometry(0.24, 0.34, 3.6, 14).translate(0, 0.7, 0), limb(V(0, 1.6, 0), V(0.9, 2.6, 0.3), 0.17, 0.07), limb(V(0, 1.7, 0), V(-0.8, 2.7, -0.4), 0.17, 0.07)]),
    core: blob(c, rx * 0.8, ry * 0.8), pearls: [[0.36, 0.92, 4]],
  };
}
const SWEETS = ['#D3122E', '#FFFFFF', '#FF7D9B', '#12936A', '#FFFFFF', '#FF7D9B', '#D3122E'];
function candy(): TreeParts {
  const outline = through([[0.24, 1], [0.24, 1.6], [1.15, 1.72], [1.66, 2.25], [1.52, 3.05], [1.12, 3.95], [0.58, 4.75], [0.001, 5.22]]); const leaves: Leaf[] = [];
  let i = 0;
  for (let v = 0.24; v < 0.995;) {
    const p = onOutline(outline, 0, v); const r = Math.max(0.001, p.z - 0.17); const s = 0.17 + 0.05 * Math.min(1, r); const n = Math.max(1, Math.round((r * Math.PI * 2) / (s * 1.86)));
    for (let k = 0; k < n; k++) { const at = ring(((k + (i % 2) * 0.5) / n) * Math.PI * 2, r, p.y - 0.06); leaves.push({ m: new THREE.Matrix4().compose(at, new THREE.Quaternion(), V(s, s, s)), order: v * 0.95, shade: 1, colour: SWEETS[(k + i * 3) % SWEETS.length] }); }
    // Step up the outline by about one sweet each time.
    const from = onOutline(outline, 0, v); let d = 0; while (d < s * 1.62 && v < 0.995) { v += 0.004; d = onOutline(outline, 0, v).distanceTo(from); } i++;
  }
  return { outline, leaf: shaded(new THREE.SphereGeometry(1, 14, 10), () => 1), leaves, extras: [], striped: true, bark: new THREE.CylinderGeometry(0.2, 0.2, 3, 18, 1).translate(0, 0.5, 0), core: lathe([[0.001, 1.72], [1.0, 1.8], [1.36, 2.25], [1.24, 3.05], [0.86, 3.95], [0.36, 4.7], [0.001, 5]]), pearls: [] };
}

const build: Record<TreeId, () => TreeParts> = { fir: () => fir(false), palm, snowy: () => fir(true), pine, baobab, flamboyant, mango, candy };
const made = new Map<TreeId, TreeParts>();
/** Built the first time someone picks it, then kept. */
export function treeParts(id: TreeId): TreeParts {
  let t = made.get(id);
  if (!t) { t = build[id](); made.set(id, t); }
  return t;
}

export const BEADS = 260;
export function pearls({ outline, pearls: runs }: TreeParts): { v: number; at: THREE.Vector3 }[] {
  const size = runs.map(([a, b, turns]) => { let sum = 0; for (let i = 0; i < 20; i++) sum += onOutline(outline, 0, a + ((b - a) * i) / 20).z; return Math.max(0.3, sum / 20) * turns; });
  const all = size.reduce((x, y) => x + y, 0); const out: { v: number; at: THREE.Vector3 }[] = [];
  runs.forEach(([a, b, turns], r) => {
    const n = Math.floor((BEADS * size[r]) / all); const wide = onOutline(outline, 0, a).z > onOutline(outline, 0, b).z * 1.6;
    for (let i = 0; i < n; i++) {
      // More string low down where a tree is wide, and it hangs in swags between branches.
      const f = i / n; const k = wide ? 1 - Math.sqrt(1 - f * 0.985) : f; const turn = k * turns; const at = onOutline(outline, turn % 1, a + (b - a) * k);
      if (at.x ** 2 + at.z ** 2 > 0.8) at.y -= Math.abs(Math.sin(turn * Math.PI * 5)) * 0.13 * (1 - k * 0.6);
      out.push({ v: k, at });
    }
  });
  return out;
}
