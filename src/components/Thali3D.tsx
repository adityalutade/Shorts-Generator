import React from 'react';
import {IRON_SPEC} from '../characters/bible';
import {easeOutCubic, lerp, clamp} from '../utils';

interface Thali3DProps {
  t: number;
  lt: number; // local beat time
}

/**
 * Beat 3 real 3D Indian Thali: brass plate, golden Dal bowl, vibrant green Palak Paneer bowl,
 * puffed Rotis, 3 clean 3D mini-capsule Iron heroes, and rolling amber Chai wave!
 */
export const Thali3D: React.FC<Thali3DProps> = ({t, lt}) => {
  const waveX = lerp(4.8, 1.55, easeOutCubic(clamp((lt - 0.1) / 1.1)));
  const M = IRON_SPEC.materials;

  const miniSlots: [number, number][] = [
    [-1.05, -0.45],
    [-0.90, 0.85],
    [0.52, 0.10],
  ];

  return (
    <group position={[0, -0.55, 0]}>
      {/* Warm wooden/studio table */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.98, 0]} receiveShadow>
        <planeGeometry args={[24, 24]} />
        <meshStandardMaterial color="#3b1d2e" roughness={0.45} metalness={0.12} />
      </mesh>

      {/* Brass metallic Indian thali plate */}
      <mesh position={[-0.25, -0.82, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[2.35, 2.15, 0.22, 48]} />
        <meshStandardMaterial color="#d4a028" metalness={0.82} roughness={0.26} />
      </mesh>
      <mesh position={[-0.25, -0.69, 0]} receiveShadow>
        <cylinderGeometry args={[2.18, 2.18, 0.04, 48]} />
        <meshStandardMaterial color="#fde68a" metalness={0.55} roughness={0.35} />
      </mesh>

      {/* Golden Dal bowl */}
      <group position={[-1.05, -0.45, -0.55]}>
        <mesh castShadow receiveShadow>
          <cylinderGeometry args={[0.68, 0.52, 0.44, 32]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.85} roughness={0.22} />
        </mesh>
        <mesh position={[0, 0.20, 0]}>
          <cylinderGeometry args={[0.62, 0.62, 0.06, 32]} />
          <meshStandardMaterial color="#facc15" emissive="#ca8a04" emissiveIntensity={0.22} roughness={0.3} />
        </mesh>
        <mesh position={[0.12, 0.25, 0.08]} rotation={[0, 0.4, Math.PI / 2]}>
          <capsuleGeometry args={[0.04, 0.24, 6, 10]} />
          <meshStandardMaterial color="#ef4444" roughness={0.35} />
        </mesh>
      </group>

      {/* Green Palak Paneer bowl */}
      <group position={[-0.90, -0.45, 0.85]}>
        <mesh castShadow receiveShadow>
          <cylinderGeometry args={[0.72, 0.56, 0.44, 32]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.85} roughness={0.22} />
        </mesh>
        <mesh position={[0, 0.20, 0]}>
          <cylinderGeometry args={[0.65, 0.65, 0.06, 32]} />
          <meshStandardMaterial color="#16a34a" emissive="#14532d" emissiveIntensity={0.2} roughness={0.36} />
        </mesh>
        {[[-0.18, 0.26, -0.1], [0.16, 0.26, 0.14], [0.05, 0.26, -0.22]].map((p, i) => (
          <mesh key={i} position={p as [number, number, number]} rotation={[0.1, i * 0.6, 0.05]}>
            <boxGeometry args={[0.20, 0.14, 0.18]} />
            <meshStandardMaterial color="#fef9c3" roughness={0.45} />
          </mesh>
        ))}
      </group>

      {/* Puffed golden Rotis */}
      {[0, 1].map((i) => (
        <mesh key={i} position={[0.55 + i * 0.08, -0.58 + i * 0.16, 0.08 - i * 0.12]} scale={[1.0, 0.18, 1.0]} castShadow receiveShadow>
          <sphereGeometry args={[0.78, 28, 16]} />
          <meshStandardMaterial color={i === 0 ? '#d97706' : '#f59e0b'} roughness={0.78} />
        </mesh>
      ))}

      {/* Translucent rolling amber 3D Chai wave sweeping in from right */}
      <mesh position={[waveX, -0.04 + Math.sin(t * 5) * 0.06, 0.15]} rotation={[0, 0, 0.35]} scale={[1.35, 1.25, 2.0]} castShadow>
        <sphereGeometry args={[0.98, 28, 20]} />
        <meshPhysicalMaterial
          color="#b45309"
          emissive="#78350f"
          emissiveIntensity={0.32}
          transmission={0.58}
          transparent
          opacity={0.78}
          roughness={0.18}
          ior={1.36}
        />
      </mesh>

      {/* 3 clean 3D mini-capsule Iron heroes bobbing gently above Dal, Palak & Roti */}
      {miniSlots.map(([sx, sz], i) => {
        const trapped = lt > 0.75 + i * 0.25;
        const bx = sx + Math.sin(t * 2.2 + i * 1.4) * 0.08;
        const by = trapped ? 0.02 + Math.sin(t * 2.8 + i) * 0.10 : -0.18;
        return (
          <group key={i} position={[bx, by, sz]}>
            <mesh rotation={[trapped ? Math.sin(t * 1.8 + i) * 0.25 : 0, i * 0.7, trapped ? Math.cos(t * 2 + i) * 0.2 : 0]}>
              <capsuleGeometry args={[0.11, 0.16, 10, 14]} />
              <meshStandardMaterial color={M.torsoColor} metalness={M.torsoMetalness} roughness={M.torsoRoughness} />
            </mesh>
            <mesh position={[0, 0, 0.11]}>
              <sphereGeometry args={[0.036, 8, 8]} />
              <meshStandardMaterial color={M.coreColor} emissive={M.coreEmissive} emissiveIntensity={M.coreEmissiveIntensity} />
            </mesh>
            {trapped && (
              <mesh>
                <sphereGeometry args={[0.24, 18, 14]} />
                <meshPhysicalMaterial
                  color="#d97706"
                  transmission={0.72}
                  transparent
                  opacity={0.44}
                  roughness={0.08}
                  clearcoat={1}
                />
              </mesh>
            )}
          </group>
        );
      })}
    </group>
  );
};
