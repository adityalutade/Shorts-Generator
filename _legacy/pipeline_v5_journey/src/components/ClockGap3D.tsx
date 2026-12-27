import React from 'react';
import {clamp, easeOutCubic} from '../../../src/utils';

interface ClockGap3DProps {
  t: number;
  position: [number, number, number];
  sweepProgress: number; // 0..1 sweeps minute hand full 1-hour rotation
  scale?: number;
}

/**
 * 3D Analog + Glowing 1-Hour Gap Clock rendered beside the outside kulhad in Beat 5.
 */
export const ClockGap3D: React.FC<ClockGap3DProps> = ({t, position, sweepProgress, scale = 1}) => {
  const p = easeOutCubic(clamp(sweepProgress));
  const minuteAngle = -p * Math.PI * 2;
  const hourAngle = -p * (Math.PI / 6);
  const floatY = Math.sin(t * 3.5) * 0.06;

  return (
    <group position={[position[0], position[1] + floatY, position[2]]} rotation={[0.05, 0.24, 0]} scale={[scale, scale, scale]}>
      {/* Brushed steel outer bezel */}
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.05, 1.05, 0.22, 36]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.22} />
      </mesh>
      {/* Glowing green 1-hour arc bezel */}
      <mesh position={[0, 0, 0.08]}>
        <torusGeometry args={[1.06, 0.065, 12, 40]} />
        <meshStandardMaterial color="#34d399" emissive="#10b981" emissiveIntensity={1.6} />
      </mesh>
      {/* Clock dial face */}
      <mesh position={[0, 0, 0.115]}>
        <circleGeometry args={[0.92, 36]} />
        <meshStandardMaterial color="#0f172a" roughness={0.25} />
      </mesh>
      {/* 12 hour tick marks */}
      {Array.from({length: 12}, (_, i) => {
        const ang = (i / 12) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.sin(ang) * 0.76, Math.cos(ang) * 0.76, 0.125]} rotation={[0, 0, -ang]}>
            <boxGeometry args={[i % 3 === 0 ? 0.065 : 0.035, i % 3 === 0 ? 0.14 : 0.08, 0.02]} />
            <meshStandardMaterial color={i === 0 ? '#22c55e' : '#e2e8f0'} emissive={i === 0 ? '#22c55e' : '#000000'} emissiveIntensity={0.8} />
          </mesh>
        );
      })}
      {/* Minute hand */}
      <group position={[0, 0, 0.14]} rotation={[0, 0, minuteAngle]}>
        <mesh position={[0, 0.28, 0]}>
          <boxGeometry args={[0.055, 0.56, 0.03]} />
          <meshStandardMaterial color="#ffd43b" emissive="#f59e0b" emissiveIntensity={1.2} />
        </mesh>
      </group>
      {/* Hour hand */}
      <group position={[0, 0, 0.16]} rotation={[0, 0, hourAngle]}>
        <mesh position={[0, 0.19, 0]}>
          <boxGeometry args={[0.075, 0.38, 0.03]} />
          <meshStandardMaterial color="#38bdf8" emissive="#0ea5e9" emissiveIntensity={1.0} />
        </mesh>
      </group>
      {/* Center cap */}
      <mesh position={[0, 0, 0.18]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.07, 0.07, 0.04, 16]} />
        <meshStandardMaterial color="#22c55e" emissive="#10b981" emissiveIntensity={1.4} />
      </mesh>
    </group>
  );
};
