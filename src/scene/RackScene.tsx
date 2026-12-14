import { Canvas } from '@react-three/fiber';
import { ContactShadows, Edges, Environment, Html, Lightformer, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { Rack } from '../data/types';
import { U_MM, type DeviceResult, type SimResult, type SlotResult } from '../sim/model';
import { useStore } from '../store';
import { Cables, Desk, PowerStrip, RACK_Y } from './Bench';
import { deviceById } from '../data/catalog';
import { Dell, ExternalDisk, Fan, Kvm, MacMini, Nas, Pi, PiCase, Switch, UsbHub } from './Devices';
import { Frame, POST, S, Shelf } from './Frame';

const COLD = new THREE.Color('#3b82c4');
const WARM = new THREE.Color('#e0a020');
const HOT = new THREE.Color('#d6402b');

/** Color del aire según cuántos K por encima del ambiente está (0 → azul, 15 K → rojo). */
function airColor(deltaK: number): THREE.Color {
  const t = Math.min(1, Math.max(0, deltaK / 15));
  return t < 0.5 ? COLD.clone().lerp(WARM, t * 2) : WARM.clone().lerp(HOT, (t - 0.5) * 2);
}

/** Equipos que llevan cable de red al switch. */
const NETWORKED = new Set(['minipc', 'sbc', 'nas', 'kvm']);

/** Switch con tantas bocas encendidas como equipos de red hay en el rack, más la subida al router. */
function SwitchBody({ r, size }: { r: DeviceResult; size: { w: number; h: number; d: number } }) {
  const d = r.device;
  const ports = d.ports ?? 5;
  const links = useStore((s) => s.slots.flatMap((x) => (x.kind === 'gap' ? [] : x.kind === 'floor' ? [x.item] : x.items)).filter((p) => NETWORKED.has(deviceById(p.deviceId)?.kind ?? '')).length + 1);
  const label = d.id.startsWith('tl-') ? `TL-${d.id.slice(3).toUpperCase()}` : d.name;
  return <Switch {...size} on={r.live} label={label} ports={ports} silver={d.finish === 'silver'} links={Math.min(links, ports)} />;
}

function Body({ r }: { r: DeviceResult }) {
  const d = r.device;
  const size = { w: d.dims.w * S, h: d.dims.h * S, d: d.dims.d * S };
  if (d.kind === 'nas') return <Nas {...size} on={r.live} />;
  if (d.kind === 'switch') return <SwitchBody r={r} size={size} />;
  if (d.kind === 'kvm') return <Kvm {...size} on={r.live} />;
  if (d.kind === 'sbc') return d.id.endsWith('-caja') ? <PiCase {...size} on={r.live} /> : <Pi {...size} on={r.live} />;
  if (d.kind === 'usb') return d.id.startsWith('intenso') ? <ExternalDisk {...size} on={r.live} /> : <UsbHub {...size} on={r.live} />;
  return d.id.startsWith('mac') ? <MacMini {...size} on={r.live} /> : <Dell {...size} on={r.live} />;
}

function DeviceMesh({ r, rack, lift, bad }: { r: DeviceResult; rack: Rack; lift: number; bad: boolean }) {
  const selected = useStore((s) => s.selected === r.uid);
  const select = useStore((s) => s.select);
  const togglePlug = useStore((s) => s.togglePlug);
  const removeDevice = useStore((s) => s.removeDevice);
  const d = r.device;
  const w = d.dims.w * S;
  const h = d.dims.h * S;
  const dp = d.dims.d * S;
  const frontZ = (rack.ext.d * S) / 2 - 0.06;
  const alarm = bad || r.thermal === 'fuera';
  return (
    <group
      position={[r.xMm * S, lift + h / 2, frontZ - dp / 2]}
      onClick={(e) => {
        e.stopPropagation();
        select(r.uid);
      }}
    >
      <Body r={r} />
      {(selected || alarm) && (
        <mesh>
          <boxGeometry args={[w + 0.05, h + 0.05, dp + 0.05]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          <Edges color={selected ? '#f5a524' : '#e5484d'} lineWidth={2.5} />
        </mesh>
      )}
      {!r.plugged && !d.busPowered && !selected && (
        <Html position={[0, h / 2 + 0.12, dp / 2]} center zIndexRange={[4, 0]} style={{ pointerEvents: 'none' }}>
          <span className="badge3d">sin enchufar</span>
        </Html>
      )}
      {selected && (
        <Html position={[0, h / 2 + 0.3, dp / 2]} center zIndexRange={[6, 0]}>
          <div className="bar3d">
            <b>{d.name}</b>
            {!d.busPowered && <button onClick={() => togglePlug(r.uid)}>{r.plugged ? 'Desenchufar' : 'Enchufar'}</button>}
            <button className="danger" onClick={() => removeDevice(r.uid)}>
              Quitar
            </button>
          </div>
        </Html>
      )}
    </group>
  );
}

function SlotMesh({ slot, rack, on, ambientC, heat }: { slot: SlotResult; rack: Rack; on: boolean; ambientC: number; heat: boolean }) {
  const uh = U_MM * S;
  const W = rack.ext.w * S;
  const D = rack.ext.d * S;
  const color = on ? airColor(slot.inletC - ambientC) : new THREE.Color('#7a828c');
  return (
    <group position={[0, slot.uStart * uh, 0]}>
      {slot.kind === 'shelf' && <Shelf rack={rack} />}
      {slot.devices.map((r) => (
        // El NAS apoya sus patas en la base; el resto va en bandeja.
        <DeviceMesh key={r.uid} r={r} rack={rack} lift={slot.kind === 'shelf' ? 0.024 : 0.04} bad={slot.fit === 'no'} />
      ))}
      {/* tira térmica: aire que entra a esta altura */}
      <mesh position={[W / 2 + 0.06, (slot.u * uh) / 2, D / 2 - POST / 2]}>
        <boxGeometry args={[0.05, slot.u * uh - 0.03, POST * 0.8]} />
        <meshBasicMaterial color={color} toneMapped={false} />
      </mesh>
      {heat && (
        <mesh position={[0, (slot.u * uh) / 2, 0]}>
          <boxGeometry args={[W - POST * 2 - 0.04, slot.u * uh - 0.02, D - 0.04]} />
          <meshBasicMaterial color={color} transparent opacity={0.22} depthWrite={false} toneMapped={false} />
        </mesh>
      )}
    </group>
  );
}

export function RackScene({ rack, result, on, ambientC }: { rack: Rack; result: SimResult; on: boolean; ambientC: number }) {
  const select = useStore((s) => s.select);
  const fanCount = useStore((s) => s.fanCount);
  const outlets = useStore((s) => s.outlets);
  const heat = useStore((s) => s.heat);
  const cables = useStore((s) => s.cables);
  const H = rack.u * U_MM * S;
  const dist = Math.max(11.5, H * 2.9);
  const cy = RACK_Y + H / 2;
  return (
    <Canvas
      key={rack.id}
      camera={{ position: [0.4 + dist * 0.52, cy + H * 0.22, dist * 0.82], fov: 34 }}
      dpr={[1, 2]}
      gl={{ alpha: true, antialias: true }}
      onPointerMissed={() => select(null)}
      aria-label="Vista 3D del rack"
    >
      <ambientLight intensity={0.4} />
      <directionalLight position={[6, 10, 8]} intensity={1.5} />
      <directionalLight position={[-7, 3, 5]} intensity={0.55} />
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

      <Desk rack={rack} />
      <PowerStrip rack={rack} outlets={outlets} on={on} />
      {cables && <Cables rack={rack} result={result} />}
      <group position={[0, RACK_Y, 0]}>
        <Frame rack={rack} />
        {result.slots.map((s) => (
          <SlotMesh key={s.uid} slot={s} rack={rack} on={on} ambientC={ambientC} heat={heat} />
        ))}
        {Array.from({ length: fanCount }, (_, i) => (
          <Fan key={i} position={[(i - (fanCount - 1) / 2) * 1.3, H + 0.245, 0]} rpm={result.fan.count ? result.fan.rpm : 0} />
        ))}
      </group>
      <ContactShadows position={[0.4, 0.018, 0]} scale={16} blur={2.2} far={8} opacity={0.55} resolution={512} />
      <OrbitControls target={[0.4, cy, 0]} enablePan={false} minDistance={dist * 0.3} maxDistance={dist * 1.6} minPolarAngle={0.25} maxPolarAngle={1.5} />
    </Canvas>
  );
}
