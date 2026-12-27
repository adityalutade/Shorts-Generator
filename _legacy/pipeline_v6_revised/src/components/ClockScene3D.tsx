import React from 'react';
import {clamp, easeOutCubic} from '../../../src/utils';

interface ClockScene3DProps {
  t: number;
  position: [number, number, number];
  sweepProgress: number;
  scale?: number;
}

/**
 * Cinematic 3D 1-Hour Gap Clock with smooth moving hands and warm gold/emerald accents.
 */
export const ClockScene3D: React.FC<ClockScene3DProps> = ({
  t,
  position,
  sweepProgress,
  scale = 1,
}) => {
  const p = easeOutCubic(clamp(sweepProgress));
  const minuteAngle = -p * Math.PI * 2;
  const hourAngle = -p * (Math.PI / 6);
  const floatY = Math.sin(t * 2.8) * 0.05;

  return (
    <group position={[position[0], position[1] + floatY, position[2]]} rotation={[0.04, 0.14, 0]} scale={[scale, scale, scale]}>
      {/* Metallic outer frame */}
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.06, 1.06, 0.24, 40]} />
        <meshStandardMaterial color="#e2e8f0" metalness={0.85} roughness={0.2} />
      </mesh>
      {/* Warm golden 1-hour rim */}
      <mesh position={[0, 0, 0.09]}>
        <torusGeometry args={[1.06, 0.06, 12, 40]} />
        <meshStandardMaterial color="#ffd43b" emissive="#f59e0b" emissiveIntensity={1.25} />
      </mesh>
      {/* Dark dial face */}
      <mesh position={[0, 0, 0.125]}>
        <circleGeometry args={[0.92, 40]} />
        <meshStandardMaterial color="#0f172a" roughness={0.25} />
      </mesh>
      {/* 12 hour markers */}
      {Array.from({length: 12}, (_, i) => {
        const ang = (i / 12) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.sin(ang) * 0.76, Math.cos(ang) * 0.76, 0.135]} rotation={[0, 0, -ang]}>
            <boxGeometry args={[i % 3 === 0 ? 0.065 : 0.032, i % 3 === 0 ? 0.14 : 0.08, 0.02]} />
            <meshStandardMaterial color={i === 0 ? '#ffd43b' : '#f8fafc'} emissive={i === 0 ? '#f59e0b' : '#000000'} emissiveIntensity={0.9} />
          </mesh>
        );
      })}
      {/* Minute hand */}
      <group position={[0, 0, 0.15]} rotation={[0, 0, minuteAngle]}>
        <mesh position={[0, 0.29, 0]}>
          <boxGeometry args={[0.055, 0.58, 0.03]} />
          <meshStandardMaterial color="#ffd43b" emissive="#f59e0b" emissiveIntensity={1.1} />
        </mesh>
      </group>
      {/* Hour hand */}
      <group position={[0, 0, 0.17]} rotation={[0, 0, hourAngle]}>
        <mesh position={[0, 0.20, 0]}>
          <boxGeometry args={[0.072, 0.40, 0.03]} />
          <meshStandardMaterial color="#38bdf8" emissive="#0ea5e9" emissiveIntensity={0.95} />
        </mesh>
      </group>
      <mesh position={[0, 0, 0.19]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.07, 0.07, 0.04, 16]} />
        <meshStandardMaterial color="#ffd43b" emissive="#f59e0b" emissiveIntensity={1.2} />
      </mesh>
    </group>
  );
};
