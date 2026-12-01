import { Canvas } from '@react-three/fiber';
import { ContactShadows, Edges, Environment, Html, Lightformer, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { Rack } from '../data/types';
import { U_MM, type DeviceResult, type SimResult } from '../sim/model';
import { useStore } from '../store';
import { Dell, Fan, MacMini, Nas, Pi, Switch } from './Devices';
import { Frame, POST, S, Shelf } from './Frame';

const COLD = new THREE.Color('#3b82c4');
const WARM = new THREE.Color('#e0a020');
const HOT = new THREE.Color('#d6402b');

/** Color del aire según cuántos K por encima del ambiente está (0 → azul, 15 K → rojo). */
function airColor(deltaK: number): THREE.Color {
  const t = Math.min(1, Math.max(0, deltaK / 15));
  return t < 0.5 ? COLD.clone().lerp(WARM, t * 2) : WARM.clone().lerp(HOT, (t - 0.5) * 2);
}

function Body({ r, on }: { r: DeviceResult; on: boolean }) {
  const d = r.device;
  const size = { w: d.dims.w * S, h: d.dims.h * S, d: d.dims.d * S };
  if (d.kind === 'nas') return <Nas {...size} on={on} />;
  if (d.kind === 'switch') return <Switch {...size} on={on} />;
  if (d.kind === 'sbc') return <Pi {...size} on={on} />;
  return d.id.startsWith('mac') ? <MacMini {...size} on={on} /> : <Dell {...size} on={on} />;
}

function DeviceMesh({ r, rack, on, ambientC }: { r: DeviceResult; rack: Rack; on: boolean; ambientC: number }) {
  const selected = useStore((s) => s.selected === r.uid);
  const select = useStore((s) => s.select);
  const d = r.device;
  const w = d.dims.w * S;
  const h = d.dims.h * S;
  const dp = d.dims.d * S;
  const uh = U_MM * S;
  const frontZ = (rack.ext.d * S) / 2 - 0.06;
  const bad = r.widthFit === 'no' || r.thermal === 'fuera';
  // El NAS apoya sus patas en la base; el resto va en bandeja.
  const onShelf = d.kind !== 'nas';
  const lift = onShelf ? 0.024 : 0.04;

  return (
    <group position={[0, r.uStart * uh, 0]}>
      {onShelf && <Shelf rack={rack} />}
      <group
        position={[0, lift + h / 2, frontZ - dp / 2]}
        onClick={(e) => {
          e.stopPropagation();
          select(r.uid);
        }}
      >
        <Body r={r} on={on} />
        {(selected || bad) && (
          <mesh>
            <boxGeometry args={[w + 0.05, h + 0.05, dp + 0.05]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
            <Edges color={selected ? '#f5a524' : '#e5484d'} lineWidth={2.5} />
          </mesh>
        )}
        {selected && (
          <Html position={[0, h / 2 + 0.18, dp / 2]} center zIndexRange={[5, 0]} style={{ pointerEvents: 'none' }}>
            <span className="tag3d">{d.name}</span>
          </Html>
        )}
      </group>
      {/* tira térmica: aire de entrada de este equipo */}
      <mesh position={[(rack.ext.w * S) / 2 + 0.06, (r.u * uh) / 2, (rack.ext.d * S) / 2 - POST / 2]}>
        <boxGeometry args={[0.05, r.u * uh - 0.03, POST * 0.8]} />
        <meshBasicMaterial color={on ? airColor(r.inletC - ambientC) : new THREE.Color('#7a828c')} toneMapped={false} />
      </mesh>
    </group>
  );
}

export function RackScene({ rack, result, on, ambientC }: { rack: Rack; result: SimResult; on: boolean; ambientC: number }) {
  const select = useStore((s) => s.select);
  const fanCount = useStore((s) => s.fanCount);
  const H = rack.u * U_MM * S;
  const dist = Math.max(11, H * 2.7);
  return (
    <Canvas
      camera={{ position: [dist * 0.5, H * 0.18, dist * 0.84], fov: 34 }}
      dpr={[1, 2]}
      gl={{ alpha: true, antialias: true }}
      onPointerMissed={() => select(null)}
      aria-label="Vista 3D del rack"
    >
      <ambientLight intensity={0.35} />
      <directionalLight position={[6, 10, 8]} intensity={1.5} />
      <directionalLight position={[-7, 3, 5]} intensity={0.6} />
      {/* Entorno de estudio generado en local: da reflejos al metal sin descargar ningún HDR. */}
      <Environment resolution={256} frames={1}>
        <mesh scale={60}>
          <sphereGeometry args={[1, 16, 16]} />
          <meshBasicMaterial color="#3a3e46" side={THREE.BackSide} />
        </mesh>
        <Lightformer form="rect" intensity={4} position={[0, 9, 5]} scale={[14, 5, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={2.2} position={[-9, 2, 4]} scale={[6, 9, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={1.6} position={[9, 1, -3]} scale={[6, 9, 1]} target={[0, 0, 0]} color="#c8d8ff" />
        <Lightformer form="rect" intensity={1.2} position={[0, 0, 12]} scale={[10, 6, 1]} target={[0, 0, 0]} />
      </Environment>
      <group position={[0, -H / 2, 0]}>
        <Frame rack={rack} />
        {result.devices.map((r) => (
          <DeviceMesh key={r.uid} r={r} rack={rack} on={on} ambientC={ambientC} />
        ))}
        {Array.from({ length: fanCount }, (_, i) => (
          <Fan key={i} position={[(i - (fanCount - 1) / 2) * 1.3, H + 0.245, 0]} rpm={result.fan.count ? result.fan.rpm : 0} />
        ))}
        <ContactShadows position={[0, -0.22, 0]} scale={14} blur={2.4} far={7} opacity={0.5} resolution={512} />
      </group>
      <OrbitControls enablePan={false} minDistance={dist * 0.35} maxDistance={dist * 1.8} minPolarAngle={0.3} maxPolarAngle={1.75} />
    </Canvas>
  );
}
