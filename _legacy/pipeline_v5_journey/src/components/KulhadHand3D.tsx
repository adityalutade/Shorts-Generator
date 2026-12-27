import React, {useMemo} from 'react';
import * as THREE from 'three';
import {CHAI_SPEC} from '../../../src/characters/bible';
import {lerp, mulberry32} from '../../../src/utils';

interface KulhadHand3DProps {
  t: number;
  liftProgress: number; // 0 = resting near lunch table, 1 = raised toward mouth/torso
  position?: [number, number, number];
  showHand?: boolean;
  showLunchPlate?: boolean;
}

/**
 * Stylized 3D terracotta kulhad with steaming masala chai + cradling hand on a post-lunch table.
 * Purely deterministic from t and liftProgress.
 */
export const KulhadHand3D: React.FC<KulhadHand3DProps> = ({
  t,
  liftProgress,
  position = [0, 0, 0],
  showHand = true,
  showLunchPlate = true,
}) => {
  const M = CHAI_SPEC.materials;

  const kulhadGeo = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.0, -0.70),
      new THREE.Vector2(0.38, -0.70),
      new THREE.Vector2(0.42, -0.60),
      new THREE.Vector2(0.50, -0.10),
      new THREE.Vector2(0.62, 0.56),
      new THREE.Vector2(0.66, 0.68),
      new THREE.Vector2(0.58, 0.68),
      new THREE.Vector2(0.54, 0.56),
      new THREE.Vector2(0.43, -0.10),
      new THREE.Vector2(0.34, -0.58),
      new THREE.Vector2(0.0, -0.58),
    ];
    return new THREE.LatheGeometry(pts, 36);
  }, []);

  const steamSpecs = useMemo(() => {
    const r = mulberry32(515);
    return Array.from({length: 7}, (_, i) => ({
      phase: i / 7,
      ox: (r() - 0.5) * 0.42,
      oz: (r() - 0.5) * 0.36,
      rad: 0.11 + r() * 0.09,
    }));
  }, []);

  const kulhadY = lerp(-0.15, 0.95, liftProgress);
  const kulhadX = lerp(0.35, -0.15, liftProgress);
  const kulhadTilt = lerp(0.02, 0.28, liftProgress);

  return (
    <group position={position}>
      {/* Warm wooden café / dining tabletop */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.35, 0]} receiveShadow>
        <planeGeometry args={[18, 18]} />
        <meshStandardMaterial color="#3b2318" roughness={0.62} metalness={0.08} />
      </mesh>

      {/* Post-lunch brass thali rim / plate edge in foreground-left */}
      {showLunchPlate && (
        <group position={[-1.35, -1.28, 0.85]} rotation={[0.02, 0.2, 0]}>
          <mesh receiveShadow castShadow>
            <cylinderGeometry args={[1.45, 1.32, 0.08, 40]} />
            <meshStandardMaterial color="#ca8a04" metalness={0.78} roughness={0.26} />
          </mesh>
          <mesh position={[0, 0.05, 0]} receiveShadow>
            <cylinderGeometry args={[1.28, 1.28, 0.04, 40]} />
            <meshStandardMaterial color="#92400e" metalness={0.55} roughness={0.35} />
          </mesh>
          {/* Small empty katori bowls signaling finished lunch */}
          {[
            [-0.45, 0.14, 0.22, '#f59e0b'],
            [0.35, 0.14, -0.25, '#15803d'],
          ].map(([bx, by, bz, col], idx) => (
            <group key={idx} position={[bx as number, by as number, bz as number]}>
              <mesh castShadow>
                <cylinderGeometry args={[0.32, 0.24, 0.18, 24]} />
                <meshStandardMaterial color="#cbd5e1" metalness={0.82} roughness={0.22} />
              </mesh>
              <mesh position={[0, 0.06, 0]}>
                <cylinderGeometry args={[0.26, 0.24, 0.04, 24]} />
                <meshStandardMaterial color={col as string} roughness={0.45} />
              </mesh>
            </group>
          ))}
        </group>
      )}

      {/* Raised Hand + Terracotta Kulhad */}
      <group position={[kulhadX, kulhadY, 0.35]} rotation={[0.06, -0.18, kulhadTilt]}>
        {/* Terracotta Kulhad cup */}
        <mesh geometry={kulhadGeo} castShadow receiveShadow>
          <meshStandardMaterial color="#b4532a" roughness={0.74} metalness={0.04} />
        </mesh>
        {/* Decorative clay groove bands */}
        {[-0.22, 0.18, 0.44].map((ry, i) => (
          <mesh key={i} position={[0, ry, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.47 + i * 0.06, 0.018, 8, 32]} />
            <meshStandardMaterial color="#9a3e1c" roughness={0.8} />
          </mesh>
        ))}

        {/* Hot Amber Masala Chai inside */}
        <mesh position={[0, 0.05, 0]}>
          <cylinderGeometry args={[0.53, 0.38, 1.05, 32]} />
          <meshStandardMaterial
            color={M.teaColor}
            emissive={M.teaEmissive}
            emissiveIntensity={0.42}
            roughness={0.24}
          />
        </mesh>
        <mesh position={[0, 0.57, 0]}>
          <cylinderGeometry args={[0.54, 0.53, 0.06, 32]} />
          <meshStandardMaterial color={M.frothColor} roughness={0.5} />
        </mesh>

        {/* Rising Steam */}
        {steamSpecs.map((s, i) => {
          const p = (t * 0.52 + s.phase) % 1;
          const py = 0.72 + p * 1.25;
          const px = s.ox + Math.sin(t * 2.9 + i * 1.6) * 0.13;
          const sc = s.rad * (0.75 + p * 1.5);
          return (
            <mesh key={i} position={[px, py, s.oz]} scale={[sc, sc, sc]}>
              <sphereGeometry args={[1, 12, 10]} />
              <meshStandardMaterial color="#fffaf0" transparent opacity={Math.sin(p * Math.PI) * 0.46} roughness={0.95} />
            </mesh>
          );
        })}

        {/* Stylized 3D Hand cradling the kulhad */}
        {showHand && (
          <group position={[0.52, -0.22, -0.18]} rotation={[0.1, 0.15, -0.12]}>
            {/* Forearm + wrist */}
            <mesh position={[0.75, -0.35, -0.25]} rotation={[0.25, -0.2, 1.15]} castShadow>
              <capsuleGeometry args={[0.24, 1.15, 10, 18]} />
              <meshStandardMaterial color="#d99b66" roughness={0.52} />
            </mesh>
            {/* Palm */}
            <mesh position={[0.18, -0.02, 0.04]} scale={[0.85, 1.12, 0.65]} castShadow>
              <sphereGeometry args={[0.36, 16, 14]} />
              <meshStandardMaterial color="#d99b66" roughness={0.5} />
            </mesh>
            {/* Wrapped fingers */}
            {[-0.20, -0.04, 0.12, 0.27].map((fy, idx) => (
              <mesh
                key={idx}
                position={[-0.18, fy, 0.46 - idx * 0.03]}
                rotation={[0.12, 0.35, Math.PI / 2 - 0.18]}
                castShadow
              >
                <capsuleGeometry args={[0.070, 0.40, 8, 12]} />
                <meshStandardMaterial color="#d18e58" roughness={0.5} />
              </mesh>
            ))}
            {/* Thumb */}
            <mesh position={[-0.14, 0.30, -0.30]} rotation={[-0.35, -0.25, 0.8]} castShadow>
              <capsuleGeometry args={[0.078, 0.34, 8, 12]} />
              <meshStandardMaterial color="#d18e58" roughness={0.5} />
            </mesh>
          </group>
        )}
      </group>
    </group>
  );
};
