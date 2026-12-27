import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Mouth3D} from '../../../src/components/Mouth3D';
import {Emotion, MouthParams} from '../../../src/types';
import {getBlinkFactor} from '../../../src/utils';

export type IronNuggetPose = 'push' | 'facepalm' | 'tantrum' | 'flex' | 'point' | 'happy';

interface IronNugget3DProps {
  t: number;
  position: [number, number, number];
  rotationY?: number;
  scale?: number;
  pose: IronNuggetPose;
  emotion: Emotion;
  mouth: MouthParams;
  squashY?: number;
}

function makeFeBadgeTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.arc(128, 128, 118, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 14;
  ctx.strokeStyle = '#e2e8f0';
  ctx.stroke();
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 132px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Fe', 128, 134);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

function makeTube(pts: [number, number, number][], radius: number): THREE.TubeGeometry {
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 16, radius, 12, false);
}

/**
 * Reference-matched Iron — Frustrated Hardworking Hero:
 * - Compact faceted metallic silver iron nugget body (shiny silver finish, never a capsule or clothes iron)
 * - Bold "Fe" emblem on chest
 * - Thick dark eyebrows, large expressive eyes, red gloves, red-and-white sneakers
 */
export const IronNugget3D: React.FC<IronNugget3DProps> = ({
  t,
  position,
  rotationY = 0,
  scale = 1,
  pose,
  emotion,
  mouth,
  squashY = 1,
}) => {
  const blink = getBlinkFactor(t, 212);
  const feTex = useMemo(() => makeFeBadgeTexture(), []);

  const hop =
    pose === 'tantrum'
      ? Math.abs(Math.sin(t * 14)) * 0.22
      : pose === 'push'
        ? Math.abs(Math.sin(t * 7)) * 0.08
        : Math.sin(t * 4.0) * 0.04;

  const leanZ = pose === 'push' ? -0.16 : pose === 'tantrum' ? Math.sin(t * 18) * 0.10 : 0;

  const leftHandPos: [number, number, number] = useMemo(() => {
    if (pose === 'facepalm') return [-0.22, 0.34, 0.72];
    if (pose === 'tantrum') return [-0.92, 0.65 + Math.sin(t * 18) * 0.18, 0.32];
    if (pose === 'flex') return [-0.88, 0.62, 0.28];
    if (pose === 'push') return [-0.62, 0.05, 0.76];
    if (pose === 'point') return [-0.72, -0.22, 0.26];
    return [-0.78, -0.16, 0.28];
  }, [pose, t]);

  const rightHandPos: [number, number, number] = useMemo(() => {
    if (pose === 'facepalm') return [0.76, -0.20, 0.24];
    if (pose === 'tantrum') return [0.92, 0.65 + Math.cos(t * 18) * 0.18, 0.32];
    if (pose === 'flex') return [0.88, 0.62, 0.28];
    if (pose === 'push') return [0.62, 0.05, 0.76];
    if (pose === 'point') return [0.88, 0.36, 0.56];
    return [0.78, -0.16, 0.28];
  }, [pose, t]);

  const leftArmGeo = useMemo(
    () => makeTube([[-0.56, 0.06, 0.05], [-0.74, -0.05, 0.32], leftHandPos], 0.075),
    [leftHandPos],
  );
  const rightArmGeo = useMemo(
    () => makeTube([[0.56, 0.06, 0.05], [0.74, -0.05, 0.32], rightHandPos], 0.075),
    [rightHandPos],
  );

  return (
    <group
      position={[position[0], position[1] + hop, position[2]]}
      rotation={[0, rotationY, leanZ]}
      scale={[scale * (1 / Math.sqrt(squashY)), scale * squashY, scale * (1 / Math.sqrt(squashY))]}
    >
      {/* Legs + Red/White Sneakers */}
      {[-0.24, 0.24].map((lx, i) => {
        const step = pose === 'push' || pose === 'tantrum' ? Math.sin(t * 12 + i * Math.PI) * 0.36 : 0;
        return (
          <group key={i} position={[lx, -0.62, 0]} rotation={[step, 0, 0]}>
            <mesh position={[0, -0.22, 0]} castShadow>
              <capsuleGeometry args={[0.082, 0.32, 8, 12]} />
              <meshStandardMaterial color="#475569" metalness={0.78} roughness={0.28} />
            </mesh>
            <mesh position={[0, -0.44, 0.10]} scale={[1.1, 0.7, 1.55]} castShadow>
              <sphereGeometry args={[0.145, 14, 12]} />
              <meshStandardMaterial color="#dc2626" roughness={0.32} />
            </mesh>
            <mesh position={[0, -0.50, 0.12]} scale={[1.14, 0.28, 1.62]}>
              <sphereGeometry args={[0.145, 14, 10]} />
              <meshStandardMaterial color="#f8fafc" roughness={0.28} />
            </mesh>
          </group>
        );
      })}

      {/* Compact Faceted Metallic Silver Iron Nugget Body */}
      <mesh scale={[1.05, 1.12, 0.70]} rotation={[0.0, 0.0, 0.0]} castShadow receiveShadow>
        <dodecahedronGeometry args={[0.68, 1]} />
        <meshStandardMaterial
          color="#94a3b8"
          emissive="#1e293b"
          emissiveIntensity={0.22}
          metalness={0.78}
          roughness={0.34}
          flatShading={true}
        />
      </mesh>

      {/* Bold "Fe" Chest Emblem */}
      <mesh position={[0, -0.28, 0.50]}>
        <circleGeometry args={[0.20, 24]} />
        <meshStandardMaterial map={feTex} metalness={0.45} roughness={0.28} />
      </mesh>

      {/* Arms + Bright Red Cartoon Gloves */}
      <mesh geometry={leftArmGeo} castShadow>
        <meshStandardMaterial color="#64748b" metalness={0.78} roughness={0.28} />
      </mesh>
      <mesh position={leftHandPos} castShadow>
        <sphereGeometry args={[0.145, 14, 12]} />
        <meshStandardMaterial color="#dc2626" roughness={0.32} />
      </mesh>

      <mesh geometry={rightArmGeo} castShadow>
        <meshStandardMaterial color="#64748b" metalness={0.78} roughness={0.28} />
      </mesh>
      <mesh position={rightHandPos} castShadow>
        <sphereGeometry args={[0.145, 14, 12]} />
        <meshStandardMaterial color="#dc2626" roughness={0.32} />
      </mesh>

      {/* Large Expressive Eyes & Thick Dark Eyebrows */}
      {[-0.20, 0.20].map((ex, i) => (
        <group key={i} position={[ex, 0.22, 0.54]}>
          <mesh scale={[1.05, Math.max(0.12, (emotion === 'panicked' ? 1.25 : 1.0) * (1 - blink * 0.9)), 0.55]}>
            <sphereGeometry args={[0.128, 16, 12]} />
            <meshStandardMaterial color="#ffffff" roughness={0.14} />
          </mesh>
          {blink < 0.7 && (
            <mesh position={[0, 0, 0.06]}>
              <sphereGeometry args={[emotion === 'panicked' ? 0.045 : 0.058, 12, 10]} />
              <meshStandardMaterial color="#0f172a" roughness={0.12} />
            </mesh>
          )}
        </group>
      ))}
      <mesh
        position={[-0.21, 0.41 + (emotion === 'panicked' ? 0.05 : 0), 0.58]}
        rotation={[0, 0, emotion === 'annoyed' ? -0.42 : emotion === 'panicked' ? 0.32 : -0.14]}
      >
        <capsuleGeometry args={[0.045, 0.22, 6, 10]} />
        <meshStandardMaterial color="#1e293b" roughness={0.45} />
      </mesh>
      <mesh
        position={[0.21, 0.41 + (emotion === 'panicked' ? 0.05 : 0), 0.58]}
        rotation={[0, 0, emotion === 'annoyed' ? 0.42 : emotion === 'panicked' ? -0.32 : 0.14]}
      >
        <capsuleGeometry args={[0.045, 0.22, 6, 10]} />
        <meshStandardMaterial color="#1e293b" roughness={0.45} />
      </mesh>

      <Mouth3D
        params={mouth}
        emotion={emotion}
        position={[0, -0.02, 0.56]}
        scale={0.98}
        lipColor="#1e293b"
      />
    </group>
  );
};
