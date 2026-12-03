import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import type { Rack } from '../data/types';
import { U_MM } from '../sim/model';
import { rail, shelfPlate } from './textures';

export const S = 0.01;
export const POST = 0.2;

const COAT = { color: '#17181b', metalness: 0.45, roughness: 0.62 } as const;

/** Bastidor abierto de cuatro postes: chapa negra, raíles con agujero cuadrado, tapa y base. */
export function Frame({ rack }: { rack: Rack }) {
  const W = rack.ext.w * S;
  const D = rack.ext.d * S;
  const H = rack.u * U_MM * S;
  const xs = [-(W / 2 - POST / 2), W / 2 - POST / 2];
  const zs = [-(D / 2 - POST / 2), D / 2 - POST / 2];
  const holes = rail(rack.u);
  return (
    <group>
      {xs.flatMap((x) =>
        zs.map((z) => (
          <mesh key={`${x}${z}`} position={[x, H / 2, z]}>
            <boxGeometry args={[POST, H, POST]} />
            <meshStandardMaterial {...COAT} />
          </mesh>
        )),
      )}
      {xs.map((x) => (
        <mesh key={x} position={[x, H / 2, D / 2 + 0.001]}>
          <planeGeometry args={[POST, H]} />
          <meshStandardMaterial map={holes} metalness={0.45} roughness={0.62} />
        </mesh>
      ))}
      <RoundedBox args={[W + 0.04, 0.12, D + 0.04]} radius={0.03} smoothness={3} position={[0, H + 0.06, 0]}>
        <meshStandardMaterial {...COAT} />
      </RoundedBox>
      <RoundedBox args={[W + 0.04, 0.12, D + 0.04]} radius={0.03} smoothness={3} position={[0, -0.1, 0]}>
        <meshStandardMaterial {...COAT} />
      </RoundedBox>
      {rack.id.startsWith('tecmojo') && (
        <group>
          {/* frontal superior liso (sin logotipo) */}
          <mesh position={[0, H + 0.34, D / 2 - 0.02]}>
            <boxGeometry args={[W + 0.04, 0.44, 0.04]} />
            <meshStandardMaterial {...COAT} />
          </mesh>
          {/* asas */}
          {[-1, 1].map((sx) => (
            <mesh key={sx} position={[sx * (W / 2 - 0.22), H + 0.12, -0.15]} rotation={[0, Math.PI / 2, 0]}>
              <torusGeometry args={[0.36, 0.035, 10, 28, Math.PI]} />
              <meshStandardMaterial {...COAT} />
            </mesh>
          ))}
          {/* paneles laterales ahumados */}
          {[-1, 1].map((sx) => (
            <mesh key={sx} position={[sx * (W / 2 + 0.006), H / 2, 0]}>
              <boxGeometry args={[0.012, H - 0.1, D - POST * 2 - 0.04]} />
              <meshStandardMaterial color="#5d6570" transparent opacity={0.22} roughness={0.15} metalness={0.2} depthWrite={false} />
            </mesh>
          ))}
        </group>
      )}
      {xs.flatMap((x) =>
        zs.map((z) => (
          <mesh key={`f${x}${z}`} position={[x, -0.19, z]}>
            <cylinderGeometry args={[0.09, 0.09, 0.06, 20]} />
            <meshStandardMaterial color="#0a0a0b" roughness={0.9} />
          </mesh>
        )),
      )}
    </group>
  );
}

/** Bandeja ranurada con orejas atornilladas a los raíles delanteros. */
export function Shelf({ rack }: { rack: Rack }) {
  const W = rack.ext.w * S;
  const D = rack.ext.d * S;
  const iw = W - POST * 2;
  const plate = shelfPlate();
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <planeGeometry args={[iw, D - 0.08]} />
        <meshStandardMaterial map={plate} alphaTest={0.5} side={THREE.DoubleSide} metalness={0.45} roughness={0.62} />
      </mesh>
      <mesh position={[0, 0.03, D / 2 - 0.03]}>
        <boxGeometry args={[iw, 0.06, 0.015]} />
        <meshStandardMaterial {...COAT} />
      </mesh>
      {[-1, 1].map((sx) => (
        <group key={sx} position={[sx * (W / 2 - POST / 2), 0.2, D / 2 + 0.01]}>
          <mesh>
            <boxGeometry args={[POST * 0.94, 0.4, 0.016]} />
            <meshStandardMaterial {...COAT} />
          </mesh>
          {[-0.11, 0.11].map((y) => (
            <mesh key={y} position={[0, y, 0.014]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.038, 0.038, 0.014, 20]} />
              <meshStandardMaterial color="#0b0b0c" metalness={0.8} roughness={0.35} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}
