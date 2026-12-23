import React from 'react';
import {Emotion, MouthParams} from '../types';

interface Mouth3DProps {
  params: MouthParams;
  emotion: Emotion;
  position: [number, number, number];
  scale?: number;
  lipColor?: string;
}

export const Mouth3D: React.FC<Mouth3DProps> = ({
  params,
  emotion,
  position,
  scale = 1,
  lipColor = '#3f1515',
}) => {
  const {open, width, round, teeth, tongue, lipThickness} = params;
  const cornerTilt = emotion === 'cocky' || emotion === 'heroic' || emotion === 'happy' ? 0.055 : emotion === 'annoyed' || emotion === 'panicked' ? -0.055 : 0;
  const isShock = emotion === 'shock';
  const effOpen = isShock ? Math.max(open, 0.80) : open;
  const effWidth = isShock ? 0.72 : width;
  const cavW = 0.23 * effWidth;
  const cavH = 0.02 + effOpen * 0.16;
  const lipR = 0.026 * lipThickness;

  return (
    <group position={position} scale={scale}>
      {/* Inner dark cavity */}
      <mesh position={[0, 0, -0.01]} scale={[cavW, cavH, 0.08]}>
        <sphereGeometry args={[1, 20, 14]} />
        <meshStandardMaterial color="#1f050a" roughness={0.95} />
      </mesh>
      {/* White upper 3D teeth bar */}
      {teeth > 0.08 && effOpen > 0.09 && (
        <mesh position={[0, cavH * 0.42, 0.024]} scale={[cavW * 0.82, Math.min(0.055, cavH * 0.44 * teeth), 0.03]}>
          <boxGeometry args={[1.65, 1, 1]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.16} metalness={0.05} />
        </mesh>
      )}
      {/* Rounded 3D pink tongue */}
      {effOpen > 0.15 && (
        <mesh position={[0, -cavH * 0.42 + tongue * 0.045, 0.018]} scale={[cavW * 0.62, Math.max(0.025, cavH * 0.40), 0.048]}>
          <sphereGeometry args={[1, 16, 12]} />
          <meshStandardMaterial color="#f46373" roughness={0.32} />
        </mesh>
      )}
      {/* Sculpted upper & lower rounded 3D lips */}
      <mesh
        position={[0, cavH * 0.62 + (round > 0.6 ? 0.01 : 0), 0.034]}
        rotation={[0, 0, Math.PI + (emotion === 'cocky' ? 0.12 : 0)]}
        scale={[effWidth * (1 - round * 0.26), 0.48 + effOpen * 0.22, 0.92]}
      >
        <torusGeometry args={[0.175, lipR, 12, 24, Math.PI]} />
        <meshStandardMaterial color={lipColor} roughness={0.35} metalness={0.08} />
      </mesh>
      <mesh
        position={[0, -cavH * 0.62 + cornerTilt * 0.3, 0.034]}
        scale={[effWidth * (1 - round * 0.28), 0.48 + effOpen * 0.24, 0.92]}
      >
        <torusGeometry args={[0.175, lipR * 1.05, 12, 24, Math.PI]} />
        <meshStandardMaterial color={lipColor} roughness={0.34} metalness={0.08} />
      </mesh>
    </group>
  );
};
