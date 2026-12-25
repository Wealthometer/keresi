'use client';
import { useMemo } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { COLOURS } from '@/lib/card';
import { ankara, asoOke, caneStripe } from './kit';

/* Shapes are built once and shared by every decoration in the scene. */
let shapes: Record<string, THREE.BufferGeometry> | null = null;
function geo() {
  if (shapes) return shapes;
  const star = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.5 : 1; const a = Math.PI / 2 + (i * Math.PI) / 5; star[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  star.closePath();
  const starGeo = new THREE.ExtrudeGeometry(star, { depth: 0.14, bevelEnabled: true, bevelThickness: 0.22, bevelSize: 0.16, bevelSegments: 5 });
  starGeo.center();
  const bell = new THREE.LatheGeometry([[0.001, 0.95], [0.3, 0.92], [0.52, 0.7], [0.58, 0.2], [0.68, -0.3], [0.98, -0.68], [1, -0.78], [0.9, -0.82], [0.001, -0.7]].map(([x, y]) => new THREE.Vector2(x, y)), 28);
  const hook = new THREE.CatmullRomCurve3([[-0.4, -1.2], [-0.4, -0.4], [-0.4, 0.5], [-0.3, 0.9], [0, 1.08], [0.32, 0.9], [0.42, 0.52]].map(([x, y]) => new THREE.Vector3(x, y, 0)));
  shapes = {
    ball: new THREE.SphereGeometry(1, 32, 22),
    cap: new THREE.CylinderGeometry(0.24, 0.27, 0.26, 16),
    loop: new THREE.TorusGeometry(0.15, 0.04, 8, 16),
    star: starGeo, bell, clapper: new THREE.SphereGeometry(0.22, 14, 10),
    cane: new THREE.TubeGeometry(hook, 36, 0.2, 12), end: new THREE.SphereGeometry(0.2, 12, 10),
    box: new RoundedBoxGeometry(1.6, 1.3, 1.6, 3, 0.1), lid: new RoundedBoxGeometry(1.76, 0.4, 1.76, 3, 0.1),
    strap: new THREE.BoxGeometry(0.36, 1.74, 1.8), bow: new THREE.TorusGeometry(0.3, 0.11, 10, 20),
  };
  return shapes;
}
const mats = new Map<string, THREE.Material>();
function mat(key: string, make: () => THREE.MeshPhysicalMaterialParameters) {
  let m = mats.get(key);
  if (!m) { m = new THREE.MeshPhysicalMaterial({ roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.12, ...make() }); mats.set(key, m); }
  return m;
}
const paint = (c: number) => mat(`p${c}`, () => ({ color: COLOURS[c].hex }));
const silver = () => mat('silver', () => ({ color: '#E9ECF2', metalness: 0.9, roughness: 0.25 }));

/** One decoration, about one unit in radius. */
export function OrnamentShape({ k, c }: { k: number; c: number }) {
  const g = useMemo(geo, []);
  if (k === 0 || k === 1) return (
    <group>
      <mesh geometry={g.ball} material={k ? mat(`a${c}`, () => ({ map: ankara(c) })) : paint(c)} />
      <mesh geometry={g.cap} material={silver()} position-y={1.05} />
      <mesh geometry={g.loop} material={silver()} position-y={1.3} />
    </group>
  );
  if (k === 2) return <mesh geometry={g.star} material={paint(c)} />;
  if (k === 3) return (
    <group><mesh geometry={g.bell} material={paint(c)} /><mesh geometry={g.clapper} material={silver()} position-y={-0.86} /><mesh geometry={g.loop} material={silver()} position-y={1.05} /></group>
  );
  if (k === 4) return (
    <group rotation-z={0.12}>
      <mesh geometry={g.cane} material={mat(`c${c}`, () => ({ map: caneStripe(c) }))} />
      <mesh geometry={g.end} material={paint(2)} position={[-0.4, -1.2, 0]} /><mesh geometry={g.end} material={paint(2)} position={[0.42, 0.52, 0]} />
    </group>
  );
  return (
    <group position-y={-0.1}>
      <mesh geometry={g.box} material={paint(c)} position-y={-0.25} /><mesh geometry={g.lid} material={paint(c)} position-y={0.5} />
      <mesh geometry={g.strap} material={mat('strap', () => ({ map: asoOke() }))} position-y={-0.1} scale={[1, 0.98, 1.0]} />
      <mesh geometry={g.bow} material={paint(c === 0 ? 2 : 0)} position={[-0.28, 0.92, 0]} rotation-z={0.5} /><mesh geometry={g.bow} material={paint(c === 0 ? 2 : 0)} position={[0.28, 0.92, 0]} rotation-z={-0.5} />
    </group>
  );
}
/** Real-world sizes, so a cane and a ball look right side by side. */
export const ORN_SIZE = [0.23, 0.25, 0.25, 0.22, 0.24, 0.2];
