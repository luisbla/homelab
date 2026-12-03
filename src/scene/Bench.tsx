import { useMemo } from 'react';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import type { Rack } from '../data/types';
import { U_MM, type SimResult } from '../sim/model';
import { S } from './Frame';
import { wood } from './textures';

/** Altura a la que queda el origen del rack sobre la mesa (patas incluidas). */
export const RACK_Y = 0.22;
const PITCH = 0.3;

/** Mesa de trabajo con un tapete oscuro bajo el rack. */
export function Desk({ rack }: { rack: Rack }) {
  const map = wood();
  return (
    <group>
      <mesh position={[0.6, -0.2, -0.3]}>
        <boxGeometry args={[20, 0.4, 12]} />
        <meshStandardMaterial map={map} roughness={0.62} metalness={0.02} />
      </mesh>
      <mesh position={[0.5, 0.008, 0]}>
        <boxGeometry args={[rack.ext.w * S + 4.2, 0.016, rack.ext.d * S + 2.8]} />
        <meshStandardMaterial color="#262a31" roughness={0.95} />
      </mesh>
    </group>
  );
}

const stripX = (rack: Rack) => (rack.ext.w * S) / 2 + 0.95;
const outletZ = (rack: Rack, i: number) => (rack.ext.d * S) / 2 - 0.35 - i * PITCH;

/** Regleta genérica tumbada a la derecha del rack. */
export function PowerStrip({ rack, outlets, on }: { rack: Rack; outlets: number; on: boolean }) {
  const len = outlets * PITCH + 0.55;
  const zc = (outletZ(rack, 0) + outletZ(rack, outlets - 1)) / 2 + 0.12;
  const x = stripX(rack);
  return (
    <group>
      <RoundedBox args={[0.46, 0.13, len]} radius={0.04} smoothness={4} position={[x, 0.08, zc]}>
        <meshStandardMaterial color="#e6e7ea" roughness={0.45} />
      </RoundedBox>
      {Array.from({ length: outlets }, (_, i) => (
        <mesh key={i} position={[x, 0.147, outletZ(rack, i)]}>
          <cylinderGeometry args={[0.105, 0.105, 0.012, 28]} />
          <meshStandardMaterial color="#2a2c30" roughness={0.6} />
        </mesh>
      ))}
      <mesh position={[x, 0.152, outletZ(rack, 0) + 0.27]}>
        <boxGeometry args={[0.16, 0.03, 0.1]} />
        <meshBasicMaterial color={on ? '#ff5a44' : '#5a2019'} toneMapped={false} />
      </mesh>
      {/* cable de la regleta hacia el fondo de la mesa */}
      <mesh position={[x, 0.04, outletZ(rack, outlets - 1) - 2.2]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.028, 0.028, 4, 8]} />
        <meshStandardMaterial color="#d8d9dc" roughness={0.6} />
      </mesh>
    </group>
  );
}

/** Un cable de alimentación por equipo enchufado, de su trasera a su enchufe. */
export function Cables({ rack, result }: { rack: Rack; result: SimResult }) {
  const tubes = useMemo(() => {
    const D = rack.ext.d * S;
    const W = rack.ext.w * S;
    const uh = U_MM * S;
    const frontZ = D / 2 - 0.06;
    let i = 0;
    const out: { key: string; geo: THREE.TubeGeometry; plug: [number, number, number] }[] = [];
    for (const slot of result.slots)
      for (const d of slot.devices) {
        if (!d.plugged) continue;
        const h = d.device.dims.h * S;
        const x = d.xMm * S;
        const y = RACK_Y + slot.uStart * uh + 0.03 + h / 2;
        const zRear = frontZ - d.device.dims.d * S;
        const zb = Math.min(zRear, -D / 2) - 0.2;
        const sx = stripX(rack);
        const sz = outletZ(rack, i++);
        const curve = new THREE.CatmullRomCurve3(
          [
            new THREE.Vector3(x, y, zRear),
            new THREE.Vector3(x, y - 0.02, zb),
            new THREE.Vector3(W / 2 + 0.28, Math.max(0.3, y * 0.45), zb + 0.1),
            new THREE.Vector3(sx, 0.42, sz),
            new THREE.Vector3(sx, 0.2, sz),
          ],
          false,
          'catmullrom',
          0.4,
        );
        out.push({ key: d.uid, geo: new THREE.TubeGeometry(curve, 40, 0.017, 6), plug: [sx, 0.2, sz] });
      }
    return out;
  }, [rack, result.slots]);
  return (
    <group>
      {tubes.map((t) => (
        <group key={t.key}>
          <mesh geometry={t.geo}>
            <meshStandardMaterial color="#111214" roughness={0.7} />
          </mesh>
          <mesh position={t.plug}>
            <cylinderGeometry args={[0.085, 0.095, 0.1, 20]} />
            <meshStandardMaterial color="#17181b" roughness={0.6} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
