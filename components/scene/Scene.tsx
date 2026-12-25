'use client';
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { GREETINGS, greetLines, THEMES, type Card, type Orn, type ThemeId } from '@/lib/card';
import { clamp, ease, lerp, readStage, seg, stage } from '@/lib/stage';
import { asoOke, caneStripe, layLine, letter } from './kit';
import { BEADS, onOutline, pearls, treeParts, type Leaf } from './trees';
import { ORN_SIZE, OrnamentShape } from './Ornament';

const BLUSH = new THREE.Color(THEMES.blush.bg);
const CHERRY = new THREE.Color(THEMES.cherry.bg);
const damp = (dt: number, k = 5) => (stage.still ? 1 : 1 - Math.exp(-dt * k));
const back = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2);
const gloss = { roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.1 } as const;

/* ---------------- camera, page colour, and the clock ---------------- */
type View = { y: number; H: number; W: number; pitch: number };
const mix = (a: View, b: View, t: number): View => ({ y: lerp(a.y, b.y, t), H: lerp(a.H, b.H, t), W: lerp(a.W, b.W, t), pitch: lerp(a.pitch, b.pitch, t) });
const FULL: View = { y: 3.9, H: 10.7, W: 6.2, pitch: 0.07 };

function aim(cam: THREE.PerspectiveCamera, w: number, h: number, v: View, r: { x: number; y: number; w: number; h: number }, yaw = 0) {
  const perPx = Math.max(v.H / r.h, v.W / r.w);
  const d = (perPx * h) / 2 / Math.tan((cam.fov * Math.PI) / 360);
  cam.aspect = w / h;
  cam.position.set(Math.sin(yaw) * Math.cos(v.pitch) * d, v.y + Math.sin(v.pitch) * d, Math.cos(yaw) * Math.cos(v.pitch) * d);
  cam.lookAt(0, v.y, 0);
  cam.setViewOffset(w, h, w / 2 - (r.x + r.w / 2), h / 2 - (r.y + r.h / 2), w, h);
}

/** A small photo studio of soft boxes, baked once into the reflections. Replaces a downloaded HDR file. */
function studio(gl: THREE.WebGLRenderer) {
  const room = new THREE.Scene();
  room.background = new THREE.Color('#8F6E77');
  const soft = (power: number, pos: [number, number, number], size: [number, number]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(...size), new THREE.MeshBasicMaterial({ color: new THREE.Color().setScalar(power), side: THREE.DoubleSide }));
    m.position.set(...pos); m.lookAt(0, 0, 0); room.add(m);
  };
  soft(3.2, [0, 6, 2], [9, 5]); soft(2.4, [-6, 2, 3], [4, 7]); soft(1.6, [6, 1, 4], [2, 7]); soft(1.1, [0, 1, 8], [10, 1.2]);
  const pmrem = new THREE.PMREMGenerator(gl);
  const map = pmrem.fromScene(room, 0.02).texture;
  pmrem.dispose();
  return map;
}

function Rig({ theme, onPaint }: { theme: ThemeId; onPaint: (css: string, dark: boolean) => void }) {
  const { gl, scene, camera, size } = useThree();
  const bg = useMemo(() => new THREE.Color(), []);
  const goal = useMemo(() => new THREE.Color(THEMES.blush.bg), []);
  const last = useRef('');
  const pace = useRef({ time: 0, frames: 0, dpr: Math.min(1.75, typeof devicePixelRatio === 'number' ? devicePixelRatio : 1) });
  const setDpr = useThree((s) => s.setDpr);

  useLayoutEffect(() => {
    scene.environment = studio(gl);
    // Prepare every material up front, so nothing stutters when it first scrolls into view.
    gl.compile(scene, camera);
  }, [gl, scene, camera]);

  useEffect(() => {
    stage.capture = (top, bottom) => {
      const cam = (camera as THREE.PerspectiveCamera).clone();
      const ratio = gl.getPixelRatio();
      const spin = stage.spin;
      gl.setPixelRatio(1);
      gl.setSize(1080, 1920, false);
      aim(cam, 1080, 1920, FULL, { x: 0, y: top, w: 1080, h: bottom - top });
      cam.updateMatrixWorld();
      gl.render(scene, cam);
      const out = document.createElement('canvas');
      out.width = 1080; out.height = 1920;
      out.getContext('2d')?.drawImage(gl.domElement, 0, 0);
      gl.setPixelRatio(ratio);
      gl.setSize(size.width, size.height, false);
      stage.spin = spin;
      return out;
    };
    return () => { stage.capture = null; };
  }, [gl, scene, camera, size]);

  // Runs before everything else in the scene, so all parts read the same moment.
  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.1);
    stage.intro += dt;
    // On a phone that can't hold about 45 frames a second, draw fewer pixels instead of dropping frames.
    const q = pace.current;
    q.time += rawDt; q.frames++;
    if (q.time > 1.2) {
      const slow = q.time / q.frames > 0.022;
      if (slow && stage.intro > 2.5 && q.dpr > 0.8) { q.dpr = Math.max(0.8, q.dpr - 0.3); setDpr(q.dpr); }
      q.time = 0; q.frames = 0;
    }
    stage.s = Math.abs(stage.target - stage.s) < 1e-4 ? stage.target : lerp(stage.s, stage.target, damp(dt, 7));
    stage.g = stage.still ? stage.giftTarget : stage.giftTarget > stage.g ? Math.min(1, stage.g + dt / 4.2) : stage.giftTarget;
    const p = readStage();

    if (!stage.still) stage.spinTo += dt * 0.14 * (stage.mode === 'gift' ? 1 : p.make > 0.95 ? 0.35 : 1);
    stage.spin = lerp(stage.spin, stage.spinTo, damp(dt, 8));

    const land = size.width > size.height;
    let v: View;
    let r = { x: 0, y: 0, w: size.width, h: size.height };
    if (stage.mode === 'gift') {
      v = mix({ y: 0.75, H: 6.6, W: 4.6, pitch: 0.34 }, FULL, ease(stage.g, 0.2, 0.68));
      const k = ease(stage.g, 0.2, 0.68);
      const top = lerp(size.height * 0.05, 104, k);
      r = { x: 0, y: top, w: size.width, h: Math.max(160, size.height - top - stage.low - 50) };
    } else {
      const s = stage.s;
      const hero: View = land ? { y: 2.6, H: 9.7, W: 12.4, pitch: 0.05 } : { y: 3.2, H: 10.4, W: 6.7, pitch: 0.05 };
      const open: View = { y: 1.5, H: land ? 8.4 : 8.8, W: 6.6, pitch: 0.52 };
      const words: View = land ? { y: 2.5, H: 8.8, W: 11, pitch: 0.16 } : { y: 2.6, H: 9.6, W: 6.4, pitch: 0.16 };
      v = mix(mix(mix(hero, open, ease(s, 0.1, 0.22)), words, ease(s, 0.28, 0.38)), FULL, ease(s, 0.7, 0.82));
      const m = p.make;
      const side = stage.panel.w > 0;
      const top = land ? 0 : 66;
      const low = land ? 0 : size.height * 0.2;
      r = { x: 0, y: lerp(top, side ? 24 : 14, m), w: size.width - stage.panel.w * m, h: lerp(size.height - top - low, size.height - stage.panel.h - (side ? 48 : 26), m) };
    }
    const yaw = stage.still ? 0 : stage.px * 0.05;
    aim(camera as THREE.PerspectiveCamera, size.width, size.height, { ...v, pitch: v.pitch - (stage.still ? 0 : stage.py * 0.025) }, r, yaw);

    goal.lerp(new THREE.Color(THEMES[theme].bg), damp(dt, 6));
    bg.copy(BLUSH).lerp(CHERRY, p.red).lerp(goal, p.theme);
    const css = bg.getStyle();
    if (css !== last.current) {
      last.current = css;
      const hsl = { h: 0, s: 0, l: 0 };
      bg.getHSL(hsl, THREE.SRGBColorSpace);
      onPaint(css, hsl.l < 0.62);
    }
  }, -1);
  return null;
}

/* ---------------- 3D lettering ---------------- */
type Placed = { ch: string; x: number; y: number; s: number };
function place(lines: string[], maxWidth: number, maxSize: number, bottom: number): Placed[] {
  const out: Placed[] = [];
  let y = bottom;
  for (const line of [...lines].reverse()) {
    const l = layLine(line);
    if (!l.width) continue;
    const s = Math.min(maxSize, maxWidth / l.width);
    y += s * 0.24;
    for (const g of l.glyphs) out.unshift({ ch: g.ch, x: g.x * s, y, s });
    y += s * 0.94;
  }
  return out.sort((a, b) => b.y - a.y || a.x - b.x);
}
type Move = (m: THREE.Object3D, l: Placed, i: number, t: number) => void;

function Lettering({ letters, colour, move, group }: { letters: Placed[]; colour: string; move: Move; group?: (g: THREE.Group, dt: number) => boolean }) {
  const ref = useRef<THREE.Group>(null);
  const mat = useMemo(() => new THREE.MeshPhysicalMaterial({ ...gloss, color: colour }), []); // eslint-disable-line react-hooks/exhaustive-deps
  const to = useMemo(() => new THREE.Color(colour), [colour]);
  useFrame(({ clock }, dt) => {
    const g = ref.current;
    if (!g) return;
    g.visible = group ? group(g, dt) : true;
    if (!g.visible) return;
    mat.color.lerp(to, damp(dt, 6));
    const t = stage.still ? 0 : clock.elapsedTime;
    for (let i = 0; i < g.children.length; i++) if (letters[i]) move(g.children[i], letters[i], i, t);
  });
  return <group ref={ref}>{letters.map((l, i) => <mesh key={`${i}${l.ch}`} geometry={letter(l.ch)} material={mat} position={[l.x, l.y, 0]} scale={l.s} />)}</group>;
}

function HeroWord() {
  const land = useThree((s) => s.size.width > s.size.height);
  const letters = useMemo(() => (land ? place(['Ẹ kú ọdún', 'Kérésìmesì'], 10.8, 2.2, 2.2) : place(['Ẹ kú', 'ọdún', 'Kérésìmesì'], 6, 2.0, 2.25)), [land]);
  return (
    <Lettering
      letters={letters} colour="#D3122E"
      group={(g) => { g.position.z = -0.9; return stage.mode === 'site' && stage.p.hero < 1; }}
      move={(m, l, i, t) => {
        // Letters pop out of the gift on load, then scatter upwards as you scroll.
        const inn = stage.still ? 1 : back(seg(stage.intro, 0.15 + i * 0.045, 0.95 + i * 0.045));
        const out = ease(stage.p.hero, (i % 5) * 0.09, 0.62 + (i % 5) * 0.09);
        const side = l.x / 5;
        m.position.set(lerp(l.x * inn, l.x * 1.7, out), lerp(0.6, l.y, inn) + Math.sin(t * 1.1 + i * 0.7) * 0.045 + out * (7 + (i % 3) * 1.4), out * 3 + Math.cos(t * 0.9 + i) * 0.04);
        m.rotation.set(out * (1.6 + (i % 4) * 0.5) + stage.py * -0.08, side * -0.14 + stage.px * 0.16 + Math.sin(t * 0.8 + i * 0.5) * 0.05, out * side * -2);
        m.scale.setScalar(Math.max(1e-4, l.s * inn * (1 - out * 0.35)));
      }}
    />
  );
}

const TOUR = GREETINGS.slice(1);
export const TOUR_COUNT = TOUR.length;
/** Each language swings in from one side, holds, and swings out the other as you scroll. */
function TourWords() {
  const land = useThree((s) => s.size.width > s.size.height);
  const sets = useMemo(() => TOUR.map((g) => place([...g.lines], land ? 8.6 : 5.7, land ? 2.15 : 1.9, land ? 1.75 : 2.1)), [land]);
  return sets.map((letters, w) => (
    <Lettering
      key={`${w}${land}`} letters={letters} colour="#FFFFFF"
      group={(g) => {
        const t = clamp(stage.p.ring, -1, 1) * TOUR.length - w - 0.5;
        if (stage.mode !== 'site' || stage.p.ring <= 0 || stage.p.clear >= 1 || Math.abs(t) > 0.86) return false;
        const h = t * 2;
        const a = Math.sign(h) * Math.abs(h) ** 2.6 * 1.15;
        g.position.set(Math.sin(a) * (land ? 7.5 : 5.2), -a * 0.9 - (1 - ease(stage.p.ring, 0, 0.05)) * 2.5 + stage.p.clear * 4, (Math.cos(a) - 1) * 5);
        g.rotation.set(0, a + stage.px * 0.12, a * -0.12);
        g.scale.setScalar(Math.max(1e-4, (1 - ease(Math.abs(t), 0.46, 0.84)) * (0.4 + 0.6 * ease(stage.p.ring, 0, 0.06)) * (1 - stage.p.clear)));
        return true;
      }}
      move={(m, l, i, t) => { m.position.y = l.y + Math.sin(t * 1.3 + i * 0.6) * 0.05; m.rotation.y = Math.sin(t * 0.9 + i * 0.5) * 0.07; }}
    />
  ));
}

function CardGreeting({ text, theme }: { text: string; theme: ThemeId }) {
  const letters = useMemo(() => place(greetLines(text), 5.7, 1.2, 6.45), [text]);
  const born = useRef(0);
  useLayoutEffect(() => { born.current = stage.intro; }, [text]);
  return (
    <Lettering
      letters={letters} colour={THEMES[theme].word}
      group={() => stage.p.greet > 0}
      move={(m, l, i, t) => {
        const a = seg(stage.p.greet, i * 0.022, 0.5 + i * 0.022);
        const b = stage.still ? 1 : seg(stage.intro - born.current, i * 0.02, 0.4 + i * 0.02);
        const k = back(Math.min(a, b));
        m.position.set(l.x * (0.6 + 0.4 * k), l.y - (1 - k) * 1.6 + Math.sin(t * 1.2 + i * 0.6) * 0.03, 0);
        m.rotation.y = (1 - k) * 2 + Math.sin(t * 0.8 + i * 0.5) * 0.06;
        m.scale.setScalar(Math.max(1e-4, l.s * k));
      }}
    />
  );
}

/* ---------------- the gift ---------------- */
function bowLoop() {
  const N = 28; const pos: number[] = []; const uv: number[] = []; const idx: number[] = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N; const x = 1.12 * Math.sin(Math.PI * t); const y = -0.46 * Math.sin(2 * Math.PI * t); const w = 0.32 * (0.5 + 0.5 * Math.sin(Math.PI * t));
    pos.push(x, y, -w, x, y, w); uv.push(t * 2, 0.12, t * 2, 0.88);
    if (i < N) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
function GiftBox({ theme }: { theme: ThemeId }) {
  const lid = useRef<THREE.Group>(null);
  const all = useRef<THREE.Group>(null);
  const kit = useMemo(() => ({
    paper: new THREE.MeshPhysicalMaterial({ ...gloss, color: THEMES.blush.box, roughness: 0.3 }),
    inside: new THREE.MeshStandardMaterial({ color: '#2A0510', roughness: 0.9 }),
    cloth: new THREE.MeshPhysicalMaterial({ map: asoOke(), roughness: 0.55, sheen: 1, sheenColor: new THREE.Color('#FFD5DD'), side: THREE.DoubleSide }),
    wall: new RoundedBoxGeometry(2.4, 2.4, 0.14, 3, 0.06), top: new RoundedBoxGeometry(2.66, 0.56, 2.66, 4, 0.1), loop: bowLoop(),
    a: new THREE.Color(), b: new THREE.Color(),
  }), []);
  useFrame(({ clock }, dt) => {
    const { p } = stage;
    kit.a.set(THEMES.blush.box).lerp(kit.b.set(THEMES[theme].box), p.theme);
    kit.paper.color.lerp(kit.a, damp(dt, 9));
    if (lid.current) {
      // Up, over, and down to rest against the side of the box.
      const l = p.lid; const up = Math.sin(Math.min(1, l * 1.25) * Math.PI * 0.5);
      const side = ease(l, 0.35, 1);
      lid.current.position.set(side * 2.05, lerp(1.3 + up * 2.6, 0.02, side), side * 0.55);
      lid.current.rotation.set(up * -0.5 * (1 - side), side * 0.35, -side * 1.12);
    }
    if (all.current) {
      const t = stage.still ? 0 : clock.elapsedTime;
      const closed = stage.mode === 'gift' ? 1 - stage.g * 6 : 0;
      // A wrapped gift gives a small shake every few seconds, as if something inside wants out.
      const shake = closed > 0 ? Math.max(0, Math.sin(t * 2)) ** 8 * Math.sin(t * 34) * 0.035 * closed : 0;
      all.current.rotation.set(0, lerp(-0.5, -0.32, p.make) + (stage.still ? 0 : stage.px * 0.08), shake);
    }
  });
  const H = 1.13;
  return (
    <group ref={all}>
      {[0, 1, 2, 3].map((i) => <group key={i} rotation-y={(i * Math.PI) / 2}>
        <mesh geometry={kit.wall} material={kit.paper} position-z={H} />
        <mesh material={kit.inside} position-z={H - 0.09}><boxGeometry args={[2.2, 2.3, 0.02]} /></mesh>
        <mesh material={kit.cloth} position-z={H + 0.085}><planeGeometry args={[0.62, 2.36]} /></mesh>
      </group>)}
      <mesh material={kit.inside} position-y={-1.12}><boxGeometry args={[2.2, 0.1, 2.2]} /></mesh>
      <group ref={lid} position-y={1.3}>
        <mesh geometry={kit.top} material={kit.paper} />
        <mesh material={kit.cloth}><boxGeometry args={[0.62, 0.59, 2.69]} /></mesh>
        <mesh material={kit.cloth} rotation-y={Math.PI / 2}><boxGeometry args={[0.62, 0.592, 2.69]} /></mesh>
        <group position-y={0.32} scale={0.82}>
          {[0, Math.PI, Math.PI / 2, -Math.PI / 2].map((r, i) => <group key={r} rotation-y={r + Math.PI / 4 + 0.5}><mesh geometry={kit.loop} material={kit.cloth} rotation-z={i < 2 ? 0.42 : 0.62} scale={i < 2 ? 1 : 0.86} /></group>)}
          <mesh material={kit.cloth} position-y={0.1} scale={[1, 0.8, 1]}><sphereGeometry args={[0.24, 20, 14]} /></mesh>
        </group>
      </group>
    </group>
  );
}

/* ---------------- what bursts out ---------------- */
const rnd = (n: number) => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
function Burst() {
  const land = useThree((s) => s.size.width > s.size.height);
  const ref = useRef<THREE.Group>(null);
  const items = useMemo(() => Array.from({ length: 16 }, (_, i) => ({ k: [0, 1, 4, 0, 3, 1, 2, 0][i % 8], c: [1, 0, 0, 3, 1, 4, 1, 5, 3, 1, 3][i % 11], a: (i / 16) * Math.PI * 2 + rnd(i) * 0.25, r: 0.86 + rnd(i + 3) * 0.3, z: -1.6 - rnd(i + 4) * 2.4, s: 0.36 + rnd(i + 2) * 0.34, d: rnd(i + 7) * 0.4 })), []);
  useFrame(({ clock }) => {
    const g = ref.current; if (!g) return;
    const { p } = stage; g.visible = p.burst > 0 && p.clear < 1; if (!g.visible) return;
    const t = stage.still ? 0 : clock.elapsedTime;
    const rx = land ? 7 : 3.5; const ry = land ? 3.9 : 4.6;
    g.children.forEach((m, i) => {
      // Everything flies out of the box, then settles into a slow ring that leaves the middle free for words.
      const o = items[i]; const k = seg(p.burst, o.d, o.d + 0.6); const e = 1 - (1 - k) ** 3; const a = o.a + Math.max(0, p.ring) * 1.3 + t * 0.03;
      m.position.set(Math.cos(a) * rx * o.r * e, lerp(0.2, 2.9 + Math.sin(a) * ry * o.r, e) + Math.sin(k * Math.PI) * 1.4 + Math.sin(t * 0.8 + i) * 0.1 + p.clear * 7, o.z * e);
      m.rotation.set(t * 0.3 + i, t * 0.4 + i * 2 + k * 5, i);
      m.scale.setScalar(Math.max(1e-4, o.s * (land ? 1 : 0.72) * Math.min(1, k * 3) * (1 - p.clear)));
    });
  });
  return <group ref={ref}>{items.map((o, i) => <group key={i}><OrnamentShape k={o.k} c={o.c} /></group>)}</group>;
}

/** A length of aso-oke that drifts behind the lettering for the whole story. */
function Cloth() {
  const ref = useRef<THREE.Mesh>(null);
  const geo = useMemo(() => new THREE.PlaneGeometry(1, 1, 150, 5), []);
  const mat = useMemo(() => { const map = asoOke().clone(); map.repeat.set(9, 1); return new THREE.MeshPhysicalMaterial({ map, roughness: 0.5, sheen: 1, sheenColor: new THREE.Color('#FFD5DD'), side: THREE.DoubleSide }); }, []);
  useFrame(({ clock }) => {
    const m = ref.current; if (!m) return;
    m.visible = stage.mode === 'site' && stage.p.theme < 1; if (!m.visible) return;
    const t = (stage.still ? 0 : clock.elapsedTime * 0.45) + stage.s * 9; const P = geo.attributes.position; const cols = 151;
    const open = ease(stage.s, 0.1, 0.32); const amp = lerp(0.55, 1.7, open); const cy = lerp(1.95, 2.3, open);
    for (let i = 0; i < cols; i++) {
      const x = (i / 150 - 0.5) * 30; const y = cy + Math.sin(x * 0.42 + t) * amp + Math.sin(x * 0.19 - t * 0.6) * lerp(0.3, 0.7, open); const z = -4.2 + Math.cos(x * 0.36 + t * 0.8) * 1.3;
      const roll = Math.sin(x * 0.3 + t * 0.7) * 0.95 + 0.2; const cs = Math.cos(roll); const sn = Math.sin(roll);
      for (let j = 0; j < 6; j++) { const w = (0.5 - j / 5) * 1.7; P.setXYZ(j * cols + i, x, y + w * cs, z + w * sn); }
    }
    P.needsUpdate = true; geo.computeVertexNormals();
    mat.map!.offset.x = -t * 0.1; m.position.y = stage.p.theme * 11;
  });
  return <mesh ref={ref} geometry={geo} material={mat} frustumCulled={false} />;
}

/* ---------------- the tree you dress ---------------- */
function Hung({ o, points, take }: { o: Orn; points: THREE.Vector2[]; take: (id: number) => void }) {
  const ref = useRef<THREE.Group>(null);
  const born = useRef(stage.intro);
  const top = o.k === 2 && o.v > 0.97;
  const at = useMemo(() => { const v = onOutline(points, o.u, o.v); const a = o.u * Math.PI * 2; const out = top ? 0 : ORN_SIZE[o.k] * 0.62; return v.add(new THREE.Vector3(Math.sin(a) * out, top ? 0.3 : -0.12, Math.cos(a) * out)); }, [o.u, o.v, points, top]);
  useFrame(() => {
    if (!ref.current) return;
    const grown = back(seg(stage.p.tree, 0.55 + o.v * 0.25, 0.8 + o.v * 0.2));
    const pop = stage.still ? 1 : back(seg(stage.intro - born.current, 0, 0.45));
    if (top) ref.current.rotation.y = -stage.spin + Math.sin(stage.intro * 0.6) * (stage.still ? 0 : 0.22); // the star always faces you
    ref.current.scale.setScalar(Math.max(1e-4, (top ? 0.4 : ORN_SIZE[o.k]) * grown * pop));
  });
  return (
    <group ref={ref} position={at} rotation-y={o.u * Math.PI * 2} onClick={(e) => { if (stage.p.make > 0.9 && stage.mode === 'site' && e.delta < 8) { e.stopPropagation(); take(o.id); } }}>
      <OrnamentShape k={o.k} c={o.c} />{top && <mesh position={[0, -1.05, 0]}><cylinderGeometry args={[0.07, 0.1, 1.1, 10]} /><meshStandardMaterial color="#E9ECF2" metalness={0.8} roughness={0.3} /></mesh>}
    </group>
  );
}
/** One shape drawn many times. Each copy grows in when its turn (`order`) comes. */
function Swarm({ shape, items, material }: { shape: THREE.BufferGeometry; items: Leaf[]; material: THREE.Material }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const grown = useRef(-1);
  const tmp = useMemo(() => ({ m: new THREE.Matrix4(), v: new THREE.Vector3() }), []);
  useLayoutEffect(() => {
    grown.current = -1;
    const c = new THREE.Color();
    items.forEach((l, i) => ref.current?.setColorAt(i, l.colour ? c.set(l.colour) : c.setScalar(0.72 + clamp(l.shade) * 0.28)));
    if (ref.current?.instanceColor) ref.current.instanceColor.needsUpdate = true;
  }, [items]);
  useFrame(() => {
    const g = stage.p.tree;
    if (!ref.current || grown.current === g) return;
    grown.current = g;
    items.forEach((l, i) => { const k = Math.max(1e-4, back(seg(g, l.order * 0.62, l.order * 0.62 + 0.3))); ref.current!.setMatrixAt(i, tmp.m.copy(l.m).scale(tmp.v.setScalar(k))); });
    ref.current.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[shape, material, items.length]} frustumCulled={false} raycast={() => null} />;
}

function Tree({ card, hang, take }: { card: Card; hang: (u: number, v: number) => void; take: (id: number) => void }) {
  const { tree, theme, orns } = card;
  const spin = useRef<THREE.Group>(null);
  const lights = useRef<THREE.InstancedMesh>(null);
  const core = useRef<THREE.Mesh>(null);
  const bark = useRef<THREE.Group>(null);
  const parts = useMemo(() => treeParts(tree), [tree]);
  const beads = useMemo(() => pearls(parts), [parts]);
  const lathe = useMemo(() => new THREE.LatheGeometry(parts.outline, 40), [parts]);
  const kit = useMemo(() => {
    const stripe = caneStripe(0).clone(); stripe.repeat.set(2, 5);
    return {
      leaf: new THREE.MeshStandardMaterial({ roughness: 0.42, vertexColors: true, side: THREE.DoubleSide, color: THEMES[theme].tree }),
      sweet: new THREE.MeshPhysicalMaterial({ ...gloss, vertexColors: true }),
      extra: new THREE.MeshStandardMaterial({ roughness: 0.38, vertexColors: true, side: THREE.DoubleSide }),
      dark: new THREE.MeshStandardMaterial({ roughness: 1 }),
      wood: new THREE.MeshStandardMaterial({ color: '#7A3B2C', roughness: 0.8 }),
      cane: new THREE.MeshPhysicalMaterial({ ...gloss, map: stripe }),
      to: new THREE.Color(), m: new THREE.Matrix4(),
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useFrame(({ clock }, dt) => {
    const g = stage.p.tree;
    if (!spin.current) return;
    spin.current.visible = g > 0; if (!g) return;
    spin.current.rotation.y = stage.spin;
    kit.leaf.color.lerp(kit.to.set(THEMES[theme].tree), damp(dt, 6));
    kit.extra.color.set(parts.extraColour === 'white' ? '#FFFFFF' : THEMES[theme].accent);
    kit.dark.color.copy(parts.striped ? kit.to.set('#8E1330') : kit.leaf.color).multiplyScalar(parts.striped ? 1 : 0.3);
    // The trunk rises out of the box first, then the dark middle fills in behind the leaves.
    bark.current?.scale.set(1, Math.max(1e-4, ease(g, 0, 0.4)), 1);
    if (core.current) { const k = Math.max(1e-4, ease(g, 0.3, 0.75)); core.current.scale.setScalar(k); core.current.position.y = 3.2 * (1 - k); }
    if (lights.current) {
      const t = stage.still ? 1 : clock.elapsedTime; const on = seg(g, 0.75, 1);
      for (let i = 0; i < BEADS; i++) { const b = beads[i]; const k = b ? Math.max(1e-4, seg(on * 1.3, b.v, b.v + 0.3) * (0.88 + 0.2 * Math.sin(t * 2.4 + i * 2.1))) : 0; kit.m.makeScale(k, k, k); if (b) kit.m.setPosition(b.at); lights.current.setMatrixAt(i, kit.m); }
      lights.current.instanceMatrix.needsUpdate = true;
    }
  });
  const click = (e: ThreeEvent<MouseEvent>) => { if (stage.p.make > 0.9 && stage.mode === 'site' && e.delta < 8 && e.uv) { e.stopPropagation(); hang(e.uv.x, e.uv.y); } };
  return (
    <group ref={spin}>
      <Swarm key={tree} shape={parts.leaf} items={parts.leaves} material={parts.striped ? kit.sweet : kit.leaf} />
      {parts.extra && <Swarm key={`${tree}+`} shape={parts.extra} items={parts.extras} material={kit.extra} />}
      <instancedMesh ref={lights} args={[undefined, undefined, BEADS]} frustumCulled={false} raycast={() => null}><sphereGeometry args={[0.047, 8, 6]} /><meshBasicMaterial color="#FFF6F8" toneMapped={false} /></instancedMesh>
      <group position-y={-1.1}><group ref={bark}><mesh geometry={parts.bark} material={parts.striped ? kit.cane : kit.wood} position-y={1.1} /></group></group>
      {parts.core && <mesh ref={core} geometry={parts.core} material={kit.dark} />}
      <mesh geometry={lathe} onClick={click}><meshBasicMaterial colorWrite={false} depthWrite={false} side={THREE.DoubleSide} /></mesh>
      {orns.map((o) => <Hung key={o.id} o={o} points={parts.outline} take={take} />)}
    </group>
  );
}

/* ---------------- ground, small gifts, snow ---------------- */
function Ground() {
  const mat = useMemo(() => {
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d')!;
    const g = x.createRadialGradient(128, 128, 10, 128, 128, 128); g.addColorStop(0, 'rgba(45,0,14,.62)'); g.addColorStop(0.45, 'rgba(45,0,14,.24)'); g.addColorStop(1, 'rgba(45,0,14,0)');
    x.fillStyle = g; x.fillRect(0, 0, 256, 256);
    return new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false });
  }, []);
  const small = useRef<THREE.Group>(null);
  useFrame(() => { small.current?.children.forEach((g, i) => { const k = stage.still ? 1 : back(seg(stage.intro, 0.7 + i * 0.12, 1.3 + i * 0.12)); g.scale.setScalar(Math.max(1e-4, k)); }); });
  const items: [number, number, number, number, number, number][] = [[0, 0, -2.05, 0.75, 0.42, 0.2], [1, 4, -1.5, 1.75, 0.3, 0.5], [5, 1, -2.75, -0.2, 0.46, 0.7], [0, 2, 1.25, 1.9, 0.26, 1]];
  return (
    <>
      <mesh material={mat} rotation-x={-Math.PI / 2} position={[0, -1.19, 0.1]}><planeGeometry args={[6.4, 5]} /></mesh>
      <group ref={small}>{items.map(([k, c, x, z, s, r], i) => <group key={i} position={[x, 0, z]}><group position-y={-1.2 + (k === 5 ? s * 1.0 : s)} scale={s} rotation={[0, r * 3, k === 5 ? 0 : r - 0.6]}><OrnamentShape k={k} c={c} /></group>
        <mesh material={mat} rotation-x={-Math.PI / 2} position={[0, -1.185, 0]}><planeGeometry args={[s * 3.6, s * 3]} /></mesh></group>)}</group>
    </>
  );
}
function Snow() {
  const ref = useRef<THREE.Points>(null);
  const [geo, mat] = useMemo(() => {
    const g = new THREE.BufferGeometry(); const a = new Float32Array(130 * 3);
    for (let i = 0; i < 130; i++) { a[i * 3] = (rnd(i) - 0.5) * 18; a[i * 3 + 1] = rnd(i + 40) * 14 - 3; a[i * 3 + 2] = rnd(i + 80) * 9 - 6; }
    g.setAttribute('position', new THREE.BufferAttribute(a, 3));
    const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d')!; x.fillStyle = '#fff'; x.beginPath(); x.arc(16, 16, 13, 0, 7); x.fill();
    return [g, new THREE.PointsMaterial({ size: 0.085, map: new THREE.CanvasTexture(c), transparent: true, opacity: 0.9, depthWrite: false })];
  }, []);
  useFrame(({ clock }, dt) => {
    if (stage.still) return; const p = geo.attributes.position; const t = clock.elapsedTime;
    for (let i = 0; i < 130; i++) { let y = p.getY(i) - Math.min(dt, 0.1) * (0.3 + rnd(i) * 0.5); if (y < -3) y += 14; p.setY(i, y); p.setX(i, p.getX(i) + Math.sin(t * 0.6 + i) * 0.002); }
    p.needsUpdate = true;
  });
  return <points ref={ref} geometry={geo} material={mat} frustumCulled={false} />;
}

export default function Scene({ card, hang, take, onPaint, onReady }: { card: Card; hang: (u: number, v: number) => void; take: (id: number) => void; onPaint: (css: string, dark: boolean) => void; onReady: () => void }) {
  return (
    <Canvas
      dpr={[0.8, 1.75]} camera={{ fov: 28, near: 1, far: 120, position: [0, 2, 20] }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance', toneMapping: THREE.NeutralToneMapping, toneMappingExposure: 1.05 }}
      style={{ touchAction: 'pan-y' }} onCreated={() => { stage.intro = 0; onReady(); }}
    >
      <Rig theme={card.theme} onPaint={onPaint} />
      <ambientLight intensity={0.55} />
      <directionalLight position={[4, 9, 7]} intensity={1.7} />
      <directionalLight position={[-7, 3, 2]} intensity={0.5} color="#FFC4D0" />
      <HeroWord /><TourWords /><CardGreeting text={card.greet} theme={card.theme} />
      <Cloth /><GiftBox theme={card.theme} /><Burst /><Tree card={card} hang={hang} take={take} /><Ground /><Snow />
    </Canvas>
  );
}
