import React, {useMemo} from 'react';
import * as THREE from 'three';
import {clamp, lerp} from '../../../src/utils';

interface TanninStrands3DProps {
  t: number;
  sourcePos: [number, number, number];
  briefcasePos: [number, number, number];
  wrapStrength: number; // 0..1 coiling onto Iron's briefcase
  shatterProgress?: number; // 0..1 radial burst break on Beat 4 Nimbu rescue
}

/**
 * Glowing amber-orange Tannin polymer strands coiling from Chai onto Iron's OXYGEN briefcase,
 * then shattering radially when Nimbu's Vitamin C burst hits.
 */
export const TanninStrands3D: React.FC<TanninStrands3DProps> = ({
  t,
  sourcePos,
  briefcasePos,
  wrapStrength,
  shatterProgress = 0,
}) => {
  const tetherGeos = useMemo(() => {
    const out: THREE.TubeGeometry[] = [];
    for (let k = 0; k < 3; k++) {
      const midX = (sourcePos[0] + briefcasePos[0]) * 0.5;
      const midY = (sourcePos[1] + briefcasePos[1]) * 0.5 + (k - 1) * 0.36 + Math.sin(t * 5 + k) * 0.12;
      const midZ = (sourcePos[2] + briefcasePos[2]) * 0.5 + 0.25;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(...sourcePos),
        new THREE.Vector3(midX, midY, midZ),
        new THREE.Vector3(...briefcasePos),
      ]);
      out.push(new THREE.TubeGeometry(curve, 20, 0.036, 10, false));
    }
    return out;
  }, [briefcasePos, sourcePos, t]);

  if (wrapStrength <= 0.02 && shatterProgress >= 0.98) return null;

  const activeAlpha = clamp(wrapStrength) * (1 - clamp(shatterProgress));

  return (
    <group>
      {/* Tethers connecting Chai to Iron's briefcase */}
      {activeAlpha > 0.04 && tetherGeos.map((geo, i) => (
        <mesh key={i} geometry={geo}>
          <meshStandardMaterial
            color="#f59e0b"
            emissive="#ea580c"
            emissiveIntensity={1.4 * activeAlpha}
            transparent
            opacity={activeAlpha * 0.92}
          />
        </mesh>
      ))}

      {/* Tight spiral lock rings around the briefcase */}
      {activeAlpha > 0.05 && [0, 1, 2].map((ri) => {
        const pulse = 1 + Math.sin(t * 10 + ri * 1.4) * 0.06;
        return (
          <mesh
            key={ri}
            position={briefcasePos}
            rotation={[0.4 + ri * 0.8 + t * 1.6, 0.3 * ri, Math.sin(t * 6 + ri) * 0.25]}
            scale={[pulse, pulse, pulse]}
          >
            <torusGeometry args={[0.46 + ri * 0.05, 0.045, 10, 28]} />
            <meshStandardMaterial
              color="#ff7a18"
              emissive="#ea580c"
              emissiveIntensity={1.7}
              transparent
              opacity={activeAlpha}
            />
          </mesh>
        );
      })}

      {/* Shatter fragments flying outward during Beat 4 Citrus Burst */}
      {shatterProgress > 0.02 && shatterProgress < 0.98 && Array.from({length: 12}, (_, i) => {
        const ang = (i / 12) * Math.PI * 2;
        const dist = lerp(0.2, 3.2, shatterProgress);
        const fx = briefcasePos[0] + Math.cos(ang) * dist;
        const fy = briefcasePos[1] + Math.sin(ang) * dist + Math.sin(shatterProgress * Math.PI) * 0.6;
        const fz = briefcasePos[2] + Math.sin(ang * 2) * dist * 0.5;
        return (
          <mesh key={i} position={[fx, fy, fz]} rotation={[t * 10 + i, t * 8, 0]} scale={[1 - shatterProgress, 1 - shatterProgress, 1 - shatterProgress]}>
            <octahedronGeometry args={[0.14, 0]} />
            <meshStandardMaterial color="#fb923c" emissive="#ea580c" emissiveIntensity={1.8} transparent opacity={1 - shatterProgress} />
          </mesh>
        );
      })}
    </group>
  );
};
