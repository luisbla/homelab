import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { dellFront, diamond, kvmFront, nasFront, switchFront, switchPorts, switchRear, ventLid } from './textures';

/** Medidas ya en unidades de escena (1 = 100 mm). */
export interface Size {
  w: number;
  h: number;
  d: number;
}

const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

function Led({ position, r = 0.012, color, on }: { position: [number, number, number]; r?: number; color: string; on: boolean }) {
  return (
    <mesh position={position}>
      <circleGeometry args={[r, 16]} />
      <meshBasicMaterial color={on ? color : '#24272c'} toneMapped={false} />
    </mesh>
  );
}

/** Jonsbo N2: cubo de aluminio negro, puertos en la franja central y rejilla de lamas. */
export function Nas({ w, h, d, on }: Size & { on: boolean }) {
  const map = nasFront();
  return (
    <group>
      <RoundedBox args={[w, h, d]} radius={0.07} smoothness={5}>
        <meshStandardMaterial color="#1b1c1f" metalness={0.75} roughness={0.42} />
      </RoundedBox>
      <mesh position={[0, 0, d / 2 + 0.002]}>
        <planeGeometry args={[w - 0.14, h - 0.14]} />
        <meshStandardMaterial map={map} metalness={0.4} roughness={0.6} />
      </mesh>
      {/* aro del botón de encendido */}
      <mesh position={[(740 / 1024 - 0.5) * (w - 0.14), (0.5 - 507 / 1024) * (h - 0.14), d / 2 + 0.004]}>
        <ringGeometry args={[0.036, 0.046, 32]} />
        <meshBasicMaterial color={on ? '#dfe9ff' : '#3a3d43'} toneMapped={false} />
      </mesh>
      {[-1, 1].flatMap((sx) =>
        [-1, 1].map((sz) => (
          <mesh key={`${sx}${sz}`} position={[sx * (w / 2 - 0.25), -h / 2 - 0.02, sz * (d / 2 - 0.25)]}>
            <cylinderGeometry args={[0.12, 0.12, 0.04, 24]} />
            <meshStandardMaterial color="#0c0c0d" roughness={0.9} />
          </mesh>
        )),
      )}
    </group>
  );
}

/** OptiPlex Micro tumbado. */
export function Dell({ w, h, d, on }: Size & { on: boolean }) {
  const map = dellFront();
  return (
    <group>
      <RoundedBox args={[w, h, d]} radius={0.025} smoothness={4}>
        <meshStandardMaterial color="#15161a" metalness={0.35} roughness={0.55} />
      </RoundedBox>
      <mesh position={[0, 0, d / 2 + 0.002]}>
        <planeGeometry args={[w - 0.05, h - 0.05]} />
        <meshStandardMaterial map={map} metalness={0.3} roughness={0.45} />
      </mesh>
      <Led position={[(72 / 1024 - 0.5) * (w - 0.05), (0.5 - 141 / 204) * (h - 0.05), d / 2 + 0.004]} r={0.018} color="#f2f6ff" on={on} />
    </group>
  );
}

/**
 * Switch metálico de sobremesa. Va con los puertos hacia atrás, como se monta para llevar los cables por detrás.
 * `links` = bocas con algo enchufado (parpadean); el resto quedan apagadas.
 */
export function Switch({ w, h, d, on, label = 'TL-SG105S', ports = 5, silver = false, links = 3 }: Size & { on: boolean; label?: string; ports?: number; silver?: boolean; links?: number }) {
  const map = switchFront(label, ports, silver);
  const mats = useRef<(THREE.MeshBasicMaterial | null)[]>([]);
  const still = useMemo(reducedMotion, []);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    mats.current.forEach((m, i) => {
      if (!m) return;
      const link = on && i < links;
      const lit = link && (still || Math.sin(t * (7 + i * 3.1) + i) > -0.35);
      m.color.set(lit ? '#5cf08a' : '#1a2a20');
    });
  });
  const fw = w - 0.03;
  const fh = h - 0.03;
  const rear = switchRear(silver);
  const { start, step, pw } = switchPorts(ports);
  return (
    <group rotation={[0, Math.PI, 0]}>
      <mesh position={[0, 0, -d / 2 - 0.002]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[fw, fh]} />
        <meshStandardMaterial map={rear} metalness={0.5} roughness={0.5} />
      </mesh>
      <mesh position={[(0.5 - 150 / 1024) * fw, (0.5 - 136 / 256) * fh, -d / 2 - 0.004]} rotation={[0, Math.PI, 0]}>
        <circleGeometry args={[0.014, 16]} />
        <meshBasicMaterial color={on ? '#5cf08a' : '#24272c'} toneMapped={false} />
      </mesh>
      <RoundedBox args={[w, h, d]} radius={0.012} smoothness={3}>
        <meshStandardMaterial color={silver ? '#b9bcc1' : '#22252a'} metalness={0.8} roughness={silver ? 0.35 : 0.45} />
      </RoundedBox>
      <mesh position={[0, 0, d / 2 + 0.002]}>
        <planeGeometry args={[fw, fh]} />
        <meshStandardMaterial map={map} metalness={0.5} roughness={0.5} />
      </mesh>
      <Led position={[(60 / 1024 - 0.5) * fw, (0.5 - 150 / 256) * fh, d / 2 + 0.004]} r={0.01} color="#5cf08a" on={on} />
      {Array.from({ length: ports }, (_, i) => (
        <mesh key={i} position={[((start + i * step + pw * 0.11) / 1024 - 0.5) * fw, (0.5 - 84 / 256) * fh, d / 2 + 0.004]}>
          <planeGeometry args={[0.016, 0.01]} />
          <meshBasicMaterial ref={(m) => (mats.current[i] = m)} color="#1a2a20" toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

/** KVM por IP: cajita de aluminio claro con RJ45, USB-C y HDMI delante y un LED de estado. */
export function Kvm({ w, h, d, on }: Size & { on: boolean }) {
  const map = kvmFront();
  return (
    <group>
      <RoundedBox args={[w, h, d]} radius={0.02} smoothness={4}>
        <meshStandardMaterial color="#cfd2d6" metalness={0.85} roughness={0.32} />
      </RoundedBox>
      <mesh position={[0, 0, d / 2 + 0.002]}>
        <planeGeometry args={[w - 0.04, h - 0.04]} />
        <meshStandardMaterial map={map} metalness={0.5} roughness={0.45} />
      </mesh>
      <Led position={[w / 2 - 0.035, h / 2 - 0.035, d / 2 + 0.004]} r={0.008} color="#4aa3ff" on={on} />
    </group>
  );
}

const SILVER = { color: '#c5c8cd', metalness: 0.95, roughness: 0.28 } as const;

function Part({ p, s, ...mat }: { p: [number, number, number]; s: [number, number, number]; color: string; metalness?: number; roughness?: number }) {
  return (
    <mesh position={p}>
      <boxGeometry args={s} />
      <meshStandardMaterial {...mat} />
    </mesh>
  );
}

/** Raspberry Pi modelo B como placa desnuda sobre separadores. Los componentes están donde van, a tamaño aproximado. */
export function Pi({ h, on }: Size & { on: boolean }) {
  const y0 = -h / 2;
  const yT = y0 + 0.046;
  return (
    <group>
      {[-1, 1].flatMap((sx) =>
        [-1, 1].map((sz) => (
          <mesh key={`${sx}${sz}`} position={[sx * 0.39, y0 + 0.015, sz * 0.245]}>
            <cylinderGeometry args={[0.028, 0.028, 0.03, 12]} />
            <meshStandardMaterial color="#b08d3c" metalness={0.9} roughness={0.35} />
          </mesh>
        )),
      )}
      <Part p={[0, y0 + 0.038, 0]} s={[0.85, 0.016, 0.56]} color="#0c6a3b" roughness={0.55} metalness={0.1} />
      {/* Ethernet y dos bloques USB dobles en el canto derecho */}
      <Part p={[0.34, yT + 0.0675, -0.1775]} s={[0.21, 0.135, 0.16]} {...SILVER} />
      <Part p={[0.36, yT + 0.08, 0.01]} s={[0.17, 0.16, 0.132]} {...SILVER} />
      <Part p={[0.36, yT + 0.08, 0.19]} s={[0.17, 0.16, 0.132]} {...SILVER} />
      {/* cabecera GPIO de 40 pines */}
      <Part p={[-0.1, yT + 0.0425, -0.245]} s={[0.51, 0.085, 0.05]} color="#0b0b0c" roughness={0.8} />
      {/* SoC y chip de red/USB */}
      <Part p={[-0.13, yT + 0.007, 0.02]} s={[0.14, 0.014, 0.14]} {...SILVER} />
      <Part p={[0.12, yT + 0.005, 0.03]} s={[0.09, 0.01, 0.09]} color="#101012" roughness={0.6} />
      {/* HDMI, alimentación y audio en el canto delantero */}
      <Part p={[-0.105, yT + 0.0325, 0.2325]} s={[0.15, 0.065, 0.115]} {...SILVER} />
      <Part p={[-0.319, yT + 0.015, 0.26]} s={[0.08, 0.03, 0.06]} {...SILVER} />
      <mesh position={[0.11, yT + 0.03, 0.24]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.03, 0.03, 0.12, 16]} />
        <meshStandardMaterial color="#0b0b0c" roughness={0.7} />
      </mesh>
      <mesh position={[-0.4, yT + 0.004, -0.2]}>
        <boxGeometry args={[0.014, 0.008, 0.022]} />
        <meshBasicMaterial color={on ? '#ff4d3d' : '#3a1512'} toneMapped={false} />
      </mesh>
      <mesh position={[-0.4, yT + 0.004, -0.16]}>
        <boxGeometry args={[0.014, 0.008, 0.022]} />
        <meshBasicMaterial color={on ? '#5cf08a' : '#12301c'} toneMapped={false} />
      </mesh>
    </group>
  );
}

/** Mac mini: bloque de aluminio de esquinas muy redondeadas. Sin logotipo. */
export function MacMini({ w, h, d, on }: Size & { on: boolean }) {
  const geo = useMemo(() => {
    const r = Math.min(w, d) * 0.22;
    const b = 0.03;
    const x = w / 2 - b;
    const z = d / 2 - b;
    const s = new THREE.Shape();
    s.moveTo(-x + r, -z);
    s.lineTo(x - r, -z);
    s.quadraticCurveTo(x, -z, x, -z + r);
    s.lineTo(x, z - r);
    s.quadraticCurveTo(x, z, x - r, z);
    s.lineTo(-x + r, z);
    s.quadraticCurveTo(-x, z, -x, z - r);
    s.lineTo(-x, -z + r);
    s.quadraticCurveTo(-x, -z, -x + r, -z);
    const g = new THREE.ExtrudeGeometry(s, { depth: h - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 5, curveSegments: 24 });
    g.rotateX(-Math.PI / 2);
    g.center();
    return g;
  }, [w, h, d]);
  return (
    <group>
      <mesh geometry={geo}>
        <meshStandardMaterial color="#d3d5d9" metalness={0.92} roughness={0.3} />
      </mesh>
      {[-0.3, -0.17].map((x) => (
        <mesh key={x} position={[x, -0.02, d / 2 + 0.002]}>
          <planeGeometry args={[0.085, 0.028]} />
          <meshBasicMaterial color="#17181a" />
        </mesh>
      ))}
      <mesh position={[-0.05, -0.02, d / 2 + 0.002]}>
        <circleGeometry args={[0.018, 16]} />
        <meshBasicMaterial color="#17181a" />
      </mesh>
      <Led position={[0.36, -0.02, d / 2 + 0.003]} r={0.008} color="#ffffff" on={on} />
    </group>
  );
}

/** Ventilador de 120 mm en los colores del NF-A12x25: marco beige, rotor marrón de 9 palas. */
export function Fan({ position, rpm }: { position: [number, number, number]; rpm: number }) {
  const rotor = useRef<THREE.Group>(null);
  const still = useMemo(reducedMotion, []);
  const { frame, blade } = useMemo(() => {
    const a = 0.6;
    const r = 0.09;
    const s = new THREE.Shape();
    s.moveTo(-a + r, -a);
    s.lineTo(a - r, -a);
    s.quadraticCurveTo(a, -a, a, -a + r);
    s.lineTo(a, a - r);
    s.quadraticCurveTo(a, a, a - r, a);
    s.lineTo(-a + r, a);
    s.quadraticCurveTo(-a, a, -a, a - r);
    s.lineTo(-a, -a + r);
    s.quadraticCurveTo(-a, -a, -a + r, -a);
    const hole = new THREE.Path();
    hole.absarc(0, 0, 0.575, 0, Math.PI * 2, true);
    s.holes.push(hole);
    const frame = new THREE.ExtrudeGeometry(s, { depth: 0.25, bevelEnabled: false, curveSegments: 48 });
    frame.rotateX(-Math.PI / 2);
    frame.center();
    const b = new THREE.Shape();
    b.moveTo(0.17, -0.06);
    b.quadraticCurveTo(0.42, -0.24, 0.56, -0.03);
    b.quadraticCurveTo(0.5, 0.2, 0.19, 0.1);
    b.lineTo(0.17, -0.06);
    const blade = new THREE.ExtrudeGeometry(b, { depth: 0.012, bevelEnabled: false, curveSegments: 12 });
    blade.rotateX(-Math.PI / 2);
    return { frame, blade };
  }, []);
  useFrame((_, dt) => {
    // Giro ralentizado ×0,06: se lee la diferencia de velocidad sin efecto estroboscópico.
    if (rotor.current && !still) rotor.current.rotation.y -= ((rpm * 2 * Math.PI) / 60) * 0.06 * dt;
  });
  return (
    <group position={position}>
      <mesh geometry={frame}>
        <meshStandardMaterial color="#dcc8a9" roughness={0.6} />
      </mesh>
      {[-1, 1].flatMap((sx) =>
        [-1, 1].map((sz) => (
          <mesh key={`${sx}${sz}`} position={[sx * 0.53, 0, sz * 0.53]}>
            <boxGeometry args={[0.15, 0.27, 0.15]} />
            <meshStandardMaterial color="#6d3b2b" roughness={0.75} />
          </mesh>
        )),
      )}
      <group ref={rotor}>
        {Array.from({ length: 9 }, (_, i) => (
          <group key={i} rotation={[0, (i * Math.PI * 2) / 9, 0]}>
            <mesh geometry={blade} rotation={[0.36, 0, 0]}>
              <meshStandardMaterial color="#6d3b2b" roughness={0.5} side={THREE.DoubleSide} />
            </mesh>
          </group>
        ))}
        <mesh>
          <cylinderGeometry args={[0.2, 0.2, 0.2, 32]} />
          <meshStandardMaterial color="#6d3b2b" roughness={0.5} />
        </mesh>
      </group>
    </group>
  );
}

/** Raspberry Pi dentro de una caja de plástico con tapa ranurada. */
export function PiCase({ w, h, d, on }: Size & { on: boolean }) {
  const lid = ventLid();
  return (
    <group>
      <RoundedBox args={[w, h, d]} radius={0.035} smoothness={4}>
        <meshStandardMaterial color="#1b1c1f" roughness={0.75} metalness={0.05} />
      </RoundedBox>
      <mesh position={[0, h / 2 + 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[w - 0.09, d - 0.09]} />
        <meshStandardMaterial map={lid} roughness={0.8} />
      </mesh>
      {/* junta entre las dos mitades de la caja */}
      <mesh position={[0, -h * 0.12, 0]}>
        <boxGeometry args={[w + 0.004, 0.008, d + 0.004]} />
        <meshStandardMaterial color="#0b0b0c" roughness={0.9} />
      </mesh>
      <Led position={[-w / 2 + 0.07, -h * 0.28, d / 2 + 0.003]} r={0.008} color="#ff4d3d" on={on} />
    </group>
  );
}

/** Disco externo de 2,5″ con tapa en relieve y etiqueta. */
export function ExternalDisk({ w, h, d, on }: Size & { on: boolean }) {
  const top = diamond();
  return (
    <group>
      <RoundedBox args={[w, h, d]} radius={0.02} smoothness={4}>
        <meshStandardMaterial color="#18191c" roughness={0.7} />
      </RoundedBox>
      <mesh position={[0, h / 2 + 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[w - 0.06, d - 0.06]} />
        <meshStandardMaterial map={top} roughness={0.75} />
      </mesh>
      <mesh position={[0, h / 2 + 0.003, d / 2 - 0.2]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[w * 0.72, 0.14]} />
        <meshStandardMaterial color="#e9eaec" roughness={0.6} />
      </mesh>
      <Led position={[0, 0, d / 2 + 0.003]} r={0.008} color="#5cf08a" on={on} />
    </group>
  );
}

/** Hub USB de cuatro puertos en fila, cada uno con su botón y su LED. */
export function UsbHub({ w, h, d, on }: Size & { on: boolean }) {
  return (
    <group>
      <RoundedBox args={[w, h, d]} radius={0.03} smoothness={4}>
        <meshStandardMaterial color="#141518" roughness={0.55} />
      </RoundedBox>
      {[0, 1, 2, 3].map((i) => {
        const z = d / 2 - 0.16 - i * ((d - 0.3) / 3);
        return (
          <group key={i} position={[0, h / 2 + 0.002, z]} rotation={[-Math.PI / 2, 0, 0]}>
            <mesh position={[-w * 0.14, 0, 0]}>
              <planeGeometry args={[w * 0.34, 0.07]} />
              <meshBasicMaterial color="#1f4f9c" />
            </mesh>
            <mesh position={[w * 0.24, 0, 0.001]}>
              <circleGeometry args={[0.035, 20]} />
              <meshStandardMaterial color="#2a2c31" roughness={0.5} />
            </mesh>
            <mesh position={[w * 0.24, 0, 0.002]}>
              <circleGeometry args={[0.012, 12]} />
              <meshBasicMaterial color={on ? '#4aa3ff' : '#1a2535'} toneMapped={false} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}
