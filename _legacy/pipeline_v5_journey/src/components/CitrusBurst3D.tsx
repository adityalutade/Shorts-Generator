import React, {useMemo} from 'react';
import {clamp, lerp, mulberry32} from '../../../src/utils';

interface CitrusBurst3DProps {
  t: number;
  origin: [number, number, number];
  progress: number; // 0..1 burst expansion
}

/**
 * Golden Vitamin C citrus shockwave ring & 16 radial droplets on Beat 4 Nimbu rescue.
 */
export const CitrusBurst3D: React.FC<CitrusBurst3DProps> = ({t, origin, progress}) => {
  const droplets = useMemo(() => {
    const r = mulberry32(314);
    return Array.from({length: 16}, (_, i) => ({
      ang: (i / 16) * Math.PI * 2 + (r() - 0.5) * 0.25,
      elev: (r() - 0.5) * 1.2,
      speed: 2.2 + r() * 1.6,
      rad: 0.08 + r() * 0.07,
    }));
  }, []);

  const p = clamp(progress);
  if (p <= 0.01 || p >= 0.99) return null;

  const ringRadius = lerp(0.25, 3.6, p);
  const alpha = Math.sin(p * Math.PI);

  return (
    <group position={origin}>
      {/* Expanding shockwave torus */}
      <mesh rotation={[0.18, 0.1, t * 2.5]}>
        <torusGeometry args={[ringRadius, 0.09 * (1 - p * 0.5), 12, 36]} />
        <meshStandardMaterial
          color="#fef08a"
          emissive="#f59e0b"
          emissiveIntensity={2.6}
          transparent
          opacity={alpha * 0.9}
        />
      </mesh>

      {/* Secondary vertical pulse ring */}
      <mesh rotation={[Math.PI / 2, 0.2, 0]}>
        <torusGeometry args={[ringRadius * 0.78, 0.06, 10, 32]} />
        <meshStandardMaterial
          color="#fde047"
          emissive="#eab308"
          emissiveIntensity={2.0}
          transparent
          opacity={alpha * 0.7}
        />
      </mesh>

      {/* Radial golden citrus droplets */}
      {droplets.map((d, i) => {
        const dist = p * d.speed;
        const dx = Math.cos(d.ang) * dist;
        const dy = Math.sin(d.ang) * dist * 0.7 + d.elev * p;
        const dz = Math.sin(d.ang * 2) * dist * 0.35;
        return (
          <mesh key={i} position={[dx, dy, dz]} scale={[d.rad, d.rad * 1.35, d.rad]}>
            <octahedronGeometry args={[1, 0]} />
            <meshStandardMaterial
              color="#ffffff"
              emissive="#ffd43b"
              emissiveIntensity={2.8}
              transparent
              opacity={alpha}
            />
          </mesh>
        );
      })}
    </group>
  );
};
