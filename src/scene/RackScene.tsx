import { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Edges, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { Rack } from '../data/types';
import { U_MM, type DeviceResult, type SimResult } from '../sim/model';
import { useStore } from '../store';

/** 1 unidad de escena = 100 mm. */
const S = 0.01;
const POST = 0.2;

const COLD = new THREE.Color('#3b82c4');
const WARM = new THREE.Color('#e0a020');
const HOT = new THREE.Color('#d6402b');

/** Color del aire según cuántos K por encima del ambiente está (0 → azul, 15 K → rojo). */
function airColor(deltaK: number): THREE.Color {
  const t = Math.min(1, Math.max(0, deltaK / 15));
  return t < 0.5 ? COLD.clone().lerp(WARM, t * 2) : WARM.clone().lerp(HOT, (t - 0.5) * 2);
}

function useLabel(text: string): THREE.CanvasTexture {
  return useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 96;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.font = '600 44px "IBM Plex Sans", system-ui, sans-serif';
    ctx.textBaseline = 'middle';
    let t = text;
    while (ctx.measureText(t).width > 492 && t.length > 4) t = `${t.slice(0, -2)}…`;
    ctx.fillText(t, 10, 50);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }, [text]);
}

const BODY: Record<string, string> = { minipc: '#2b3038', switch: '#27405c', sbc: '#1f6b47', nas: '#1b1d21' };

function DeviceMesh({ r, rack, on, ambientC }: { r: DeviceResult; rack: Rack; on: boolean; ambientC: number }) {
  const selected = useStore((s) => s.selected === r.uid);
  const select = useStore((s) => s.select);
  const d = r.device;
  const w = d.dims.w * S;
  const h = d.dims.h * S;
  const dp = d.dims.d * S;
  const uh = U_MM * S;
  const y0 = r.uStart * uh;
  const frontZ = (rack.ext.d * S) / 2 - 0.06;
  const label = useLabel(d.name);
  const isMac = d.id.startsWith('mac');
  const bad = r.widthFit === 'no' || r.thermal === 'fuera';
  const labelW = Math.min(w * 0.86, 1.9);
  const labelH = Math.min(h * 0.55, (labelW * 96) / 512);

  return (
    <group position={[0, y0, 0]}>
      {/* bandeja */}
      <mesh position={[0, 0.012, 0]}>
        <boxGeometry args={[rack.ext.w * S - POST * 2 - 0.02, 0.024, rack.ext.d * S - 0.1]} />
        <meshStandardMaterial color="#4a525e" metalness={0.5} roughness={0.6} />
      </mesh>
      <group position={[0, 0.024 + h / 2, frontZ - dp / 2]}>
        <mesh
          onClick={(e) => {
            e.stopPropagation();
            select(r.uid);
          }}
        >
          <boxGeometry args={[w, h, dp]} />
          <meshStandardMaterial color={isMac ? '#c9ccd1' : BODY[d.kind]} metalness={isMac ? 0.7 : 0.25} roughness={isMac ? 0.35 : 0.7} />
          <Edges threshold={15} color={selected ? '#f5a524' : bad ? '#e5484d' : '#0c0e11'} lineWidth={selected || bad ? 2.5 : 1} />
        </mesh>
        {/* serigrafía */}
        <mesh position={[-w / 2 + labelW / 2 + w * 0.05, d.kind === 'nas' ? h * 0.36 : 0, dp / 2 + 0.002]}>
          <planeGeometry args={[labelW, labelH]} />
          <meshBasicMaterial map={label} transparent opacity={isMac ? 0 : 1} depthWrite={false} />
        </mesh>
        {/* LED de encendido */}
        <mesh position={[w / 2 - Math.min(0.12, w * 0.12), -h / 2 + Math.min(0.08, h * 0.3), dp / 2 + 0.004]}>
          <circleGeometry args={[Math.min(0.028, h * 0.12), 16]} />
          <meshBasicMaterial color={on ? '#5cf08a' : '#3a4048'} />
        </mesh>
        {d.kind === 'nas' &&
          [0, 1, 2, 3, 4].map((i) => (
            <mesh key={i} position={[-w / 2 + (w * (i + 0.5)) / 5, -h * 0.08, dp / 2 + 0.003]}>
              <planeGeometry args={[(w / 5) * 0.86, h * 0.62]} />
              <meshStandardMaterial color={i < 3 ? '#2d3138' : '#15171a'} roughness={0.9} />
            </mesh>
          ))}
        {d.kind === 'switch' &&
          [0, 1, 2, 3, 4].map((i) => (
            <mesh key={i} position={[-w * 0.3 + i * w * 0.15, -h * 0.12, dp / 2 + 0.003]}>
              <planeGeometry args={[w * 0.11, h * 0.42]} />
              <meshBasicMaterial color="#0b0d10" />
            </mesh>
          ))}
      </group>
      {/* tira térmica: aire de entrada de este equipo */}
      <mesh position={[(rack.ext.w * S) / 2 + 0.05, (r.u * uh) / 2, (rack.ext.d * S) / 2 - POST / 2]}>
        <boxGeometry args={[0.06, r.u * uh - 0.03, POST * 0.8]} />
        <meshBasicMaterial color={on ? airColor(r.inletC - ambientC) : new THREE.Color('#7a828c')} />
      </mesh>
    </group>
  );
}

function Frame({ rack }: { rack: Rack }) {
  const W = rack.ext.w * S;
  const D = rack.ext.d * S;
  const H = rack.u * U_MM * S;
  const uh = U_MM * S;
  const xs = [-(W / 2 - POST / 2), W / 2 - POST / 2];
  const zs = [-(D / 2 - POST / 2), D / 2 - POST / 2];
  return (
    <group>
      {xs.flatMap((x) =>
        zs.map((z) => (
          <mesh key={`${x}${z}`} position={[x, H / 2, z]}>
            <boxGeometry args={[POST, H, POST]} />
            <meshStandardMaterial color="#343a44" metalness={0.6} roughness={0.5} />
          </mesh>
        )),
      )}
      {[-0.05, H + 0.05].map((y) => (
        <mesh key={y} position={[0, y, 0]}>
          <boxGeometry args={[W, 0.1, D]} />
          <meshStandardMaterial color="#2a2f37" metalness={0.6} roughness={0.5} />
        </mesh>
      ))}
      {/* marcas de U en los raíles delanteros */}
      {Array.from({ length: rack.u + 1 }, (_, i) =>
        xs.map((x) => (
          <mesh key={`${i}${x}`} position={[x, i * uh, D / 2 + 0.002]}>
            <planeGeometry args={[POST * 0.7, 0.012]} />
            <meshBasicMaterial color="#aeb6c2" />
          </mesh>
        )),
      )}
    </group>
  );
}

function Fan({ x, y, rpm }: { x: number; y: number; rpm: number }) {
  const ref = useRef<THREE.Group>(null);
  const still = useMemo(() => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches, []);
  useFrame((_, dt) => {
    // Giro ralentizado ×0,06 para que se lea la diferencia de velocidad sin estroboscopio.
    if (ref.current && !still) ref.current.rotation.y -= ((rpm * 2 * Math.PI) / 60) * 0.06 * dt;
  });
  return (
    <group position={[x, y, 0]}>
      <mesh>
        <boxGeometry args={[1.2, 0.25, 1.2]} />
        <meshStandardMaterial color="#b5a48a" roughness={0.8} transparent opacity={0.35} />
      </mesh>
      <group ref={ref}>
        {Array.from({ length: 9 }, (_, i) => (
          <mesh key={i} rotation={[0.35, (i * Math.PI * 2) / 9, 0]} position={[Math.cos((-i * Math.PI * 2) / 9) * 0.3, 0, Math.sin((-i * Math.PI * 2) / 9) * 0.3]}>
            <boxGeometry args={[0.5, 0.02, 0.2]} />
            <meshStandardMaterial color="#7a4a36" roughness={0.6} />
          </mesh>
        ))}
        <mesh>
          <cylinderGeometry args={[0.17, 0.17, 0.2, 24]} />
          <meshStandardMaterial color="#7a4a36" roughness={0.6} />
        </mesh>
      </group>
    </group>
  );
}

export function RackScene({ rack, result, on, ambientC }: { rack: Rack; result: SimResult; on: boolean; ambientC: number }) {
  const select = useStore((s) => s.select);
  const H = rack.u * U_MM * S;
  const dist = Math.max(11, H * 2.7);
  const n = result.fan.count || 0;
  const fanCount = useStore((s) => s.fanCount);
  return (
    <Canvas
      camera={{ position: [dist * 0.5, H * 0.18, dist * 0.84], fov: 34 }}
      dpr={[1, 2]}
      gl={{ alpha: true, antialias: true }}
      onPointerMissed={() => select(null)}
      aria-label="Vista 3D del rack"
    >
      <ambientLight intensity={0.9} />
      <directionalLight position={[6, 10, 8]} intensity={1.6} />
      <directionalLight position={[-6, 4, -4]} intensity={0.5} />
      <group position={[0, -H / 2, 0]}>
        <Frame rack={rack} />
        {result.devices.map((r) => (
          <DeviceMesh key={r.uid} r={r} rack={rack} on={on} ambientC={ambientC} />
        ))}
        {Array.from({ length: fanCount }, (_, i) => (
          <Fan key={i} x={(i - (fanCount - 1) / 2) * 1.3} y={H + 0.23} rpm={n ? result.fan.rpm : 0} />
        ))}
      </group>
      <OrbitControls enablePan={false} minDistance={dist * 0.5} maxDistance={dist * 1.8} minPolarAngle={0.3} maxPolarAngle={1.75} />
    </Canvas>
  );
}
