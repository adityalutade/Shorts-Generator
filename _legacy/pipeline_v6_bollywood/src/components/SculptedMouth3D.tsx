import React, { useMemo } from 'react';
import * as THREE from 'three';
import type { Emotion, MouthParams } from '../../../src/types';

interface SculptedMouthProps {
  params: MouthParams;
  emotion: Emotion;
  position: [number, number, number];
  scale?: number;
  cavityColor?: string;
  teethColor?: string;
  tongueColor?: string;
  creaseColor?: string;
  defaultGrin?: boolean;
}

function makeFilledGrinGeo(w: number, h: number): {
  cavityGeo: THREE.ExtrudeGeometry;
  teethGeo: THREE.ExtrudeGeometry;
} {
  // Classic D-shaped Pixar grin (flat-curved top lip, deep smiling bottom curve)
  const cs = new THREE.Shape();
  cs.moveTo(-w, 0.018);
  cs.quadraticCurveTo(0, -0.008, w, 0.018);
  cs.quadraticCurveTo(0, -h, -w, 0.018);
  const cavityGeo = new THREE.ExtrudeGeometry(cs, {
    depth: 0.018,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.006,
    bevelSegments: 2,
  });

  const ts = new THREE.Shape();
  ts.moveTo(-w * 0.90, 0.014);
  ts.quadraticCurveTo(0, -0.006, w * 0.90, 0.014);
  ts.quadraticCurveTo(0, -h * 0.78, -w * 0.90, 0.014);
  const teethGeo = new THREE.ExtrudeGeometry(ts, {
    depth: 0.016,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 2,
  });

  return { cavityGeo, teethGeo };
}

/**
 * Clean Pixar-style inset cartoon mouth without oversized protruding torus borders.
 * Renders a filled D-shaped toothy grin or frown when closed, and recessed dark cavity + teeth + tongue when speaking.
 */
export const SculptedMouth3D: React.FC<SculptedMouthProps> = ({
  params,
  emotion,
  position,
  scale = 1,
  cavityColor = '#3b0d0c',
  teethColor = '#f8fafc',
  tongueColor = '#e11d48',
  creaseColor = '#271306',
  defaultGrin = false,
}) => {
  const grinGeos = useMemo(() => makeFilledGrinGeo(0.185, 0.145), []);
  const open = Math.max(0, Math.min(1, params.open));
  const width = Math.max(0.55, Math.min(1.4, params.width));
  const isClosed = open < 0.08;

  if (isClosed) {
    const isSmile =
      defaultGrin || emotion === 'happy' || emotion === 'cocky' || emotion === 'heroic';
    const isFrown = emotion === 'annoyed' || emotion === 'panicked';

    if (isSmile) {
      return (
        <group position={position} scale={[scale * width, scale, scale]}>
          {/* Dark outer mouth pocket */}
          <mesh geometry={grinGeos.cavityGeo} position={[0, 0.01, -0.008]}>
            <meshStandardMaterial color={cavityColor} roughness={0.65} />
          </mesh>
          {/* Crisp filled white tooth row inside smile */}
          <mesh geometry={grinGeos.teethGeo} position={[0, 0.01, 0.002]}>
            <meshStandardMaterial color={teethColor} roughness={0.18} />
          </mesh>
          {/* Subtle upper/cheek smile creases */}
          {[-0.185, 0.185].map((cx, i) => (
            <mesh key={i} position={[cx, 0.022, 0.008]} rotation={[0, 0, i === 0 ? 0.55 : -0.55]}>
              <capsuleGeometry args={[0.008, 0.032, 6, 8]} />
              <meshStandardMaterial color={creaseColor} roughness={0.55} />
            </mesh>
          ))}
        </group>
      );
    }

    // Tight grimace / frown / neutral slit (Iron-style curved scowl)
    const curveDir = isFrown ? 0 : Math.PI;
    return (
      <group position={position} scale={[scale * width, scale, scale]}>
        <mesh rotation={[0, 0, curveDir]} scale={[1.0, 0.36, 0.55]}>
          <torusGeometry args={[0.155, 0.017, 8, 22, Math.PI]} />
          <meshStandardMaterial color={creaseColor} roughness={0.55} />
        </mesh>
      </group>
    );
  }

  // Open speaking / shocked / laughing cavity
  const hScale = 0.28 + open * 0.52;
  return (
    <group position={position} scale={[scale * width, scale, scale]}>
      <mesh scale={[1.0, hScale, 0.42]}>
        <sphereGeometry args={[0.155, 18, 14]} />
        <meshStandardMaterial color={cavityColor} roughness={0.82} />
      </mesh>
      <mesh position={[0, 0.075 * hScale, 0.032]} scale={[0.92, 0.28, 0.32]}>
        <boxGeometry args={[0.19, 0.11, 0.07]} />
        <meshStandardMaterial color={teethColor} roughness={0.16} />
      </mesh>
      <mesh position={[0, -0.072 * hScale, 0.032]} scale={[0.72, 0.30, 0.34]}>
        <sphereGeometry args={[0.09, 12, 10]} />
        <meshStandardMaterial color={tongueColor} roughness={0.42} />
      </mesh>
      <mesh position={[0, 0, 0.012]} scale={[1.02, hScale * 1.02, 0.38]}>
        <torusGeometry args={[0.152, 0.011, 8, 24]} />
        <meshStandardMaterial color={creaseColor} roughness={0.55} />
      </mesh>
    </group>
  );
};
