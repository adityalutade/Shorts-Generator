import React, {useMemo} from 'react';
import * as THREE from 'three';
import {CHAI_SPEC, clampToSafeClearance} from '../../../src/characters/bible';
import {Mouth3D} from '../../../src/components/Mouth3D';
import {Emotion, MouthParams} from '../../../src/types';
import {getBlinkFactor, mulberry32} from '../../../src/utils';

export type ChaiComedyPose = 'swagger' | 'shades_adjust' | 'villain' | 'shock' | 'watch' | 'thumbs_up';

interface ChaiComedy3DProps {
  t: number;
  position: [number, number, number];
  rotationY?: number;
  scale?: number;
  pose: ChaiComedyPose;
  emotion: Emotion;
  mouth: MouthParams;
  shadesDrop?: number; // 0 = normal, 1 = lowered to peek over rim with smirk
  squashY?: number;
}

function makeTube(pts: [number, number, number][], radius: number): THREE.TubeGeometry {
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 18, radius, 12, false);
}

/**
 * Reference-matched Chai — Overconfident Mumbai Tapori Villain:
 * - Tapered transparent cutting-chai glass, rich brown tea + froth bubbles + steam
 * - Oversized black sunglasses (adjustable peek pose!), expressive eyes & brows
 * - White cartoon gloves & dark/white sneakers
 */
export const ChaiComedy3D: React.FC<ChaiComedy3DProps> = ({
  t,
  position,
  rotationY = 0,
  scale = 1,
  pose,
  emotion,
  mouth,
  shadesDrop = 0,
  squashY = 1,
}) => {
  const G = CHAI_SPEC.geometry;
  const M = CHAI_SPEC.materials;
  const blink = getBlinkFactor(t, 111);
  const swaggerBob = pose === 'swagger' ? Math.abs(Math.sin(t * 7.5)) * 0.11 : Math.sin(t * 4.5) * 0.045;
  const swaggerTilt = pose === 'swagger' ? Math.sin(t * 3.8) * 0.06 : pose === 'villain' ? Math.sin(t * 6.5) * 0.07 : 0;

  // Tapered smooth cutting-chai glass profile matching reference photo
  const glassGeo = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.0, -0.78),
      new THREE.Vector2(0.45, -0.78),
      new THREE.Vector2(0.49, -0.68),
      new THREE.Vector2(0.56, -0.20),
      new THREE.Vector2(0.63, 0.30),
      new THREE.Vector2(0.69, 0.76),
      new THREE.Vector2(0.64, 0.76),
      new THREE.Vector2(0.58, 0.30),
      new THREE.Vector2(0.45, -0.66),
      new THREE.Vector2(0.0, -0.66),
    ];
    return new THREE.LatheGeometry(pts, 40);
  }, []);

  const leftHandPos: [number, number, number] = useMemo(() => {
    if (pose === 'shades_adjust') return clampToSafeClearance([-0.56, 0.18 - shadesDrop * 0.14, 0.64], G.faceClearanceRadius, 0.62);
    if (pose === 'villain') return [-0.95, 0.42 + Math.sin(t * 8) * 0.14, 0.32];
    if (pose === 'shock') return [-0.92, 0.55, 0.35];
    if (pose === 'watch') return clampToSafeClearance([-0.46, -0.14, 0.84], G.faceClearanceRadius, 0.80);
    if (pose === 'thumbs_up') return [-0.88, 0.38, 0.38];
    return [-0.82, -0.18, 0.28];
  }, [G.faceClearanceRadius, pose, shadesDrop, t]);

  const rightHandPos: [number, number, number] = useMemo(() => {
    if (pose === 'shades_adjust') return [0.76, -0.24, 0.24];
    if (pose === 'villain') return [0.95, 0.42 + Math.cos(t * 8) * 0.14, 0.32];
    if (pose === 'shock') return [0.92, 0.55, 0.35];
    if (pose === 'thumbs_up') return [0.88, 0.35, 0.42];
    if (pose === 'watch') return [0.82, -0.35, 0.24];
    return [0.84, -0.14, 0.34];
  }, [pose, t]);

  const leftArmGeo = useMemo(() => {
    const sh = [-0.58, 0.06, 0.12] as [number, number, number];
    const mid: [number, number, number] = [
      (sh[0] + leftHandPos[0]) * 0.5 - 0.18,
      (sh[1] + leftHandPos[1]) * 0.5 - 0.08,
      Math.max(sh[2], leftHandPos[2]) + 0.12,
    ];
    return makeTube([sh, mid, leftHandPos], 0.072);
  }, [leftHandPos]);

  const rightArmGeo = useMemo(() => {
    const sh = [0.58, 0.06, 0.12] as [number, number, number];
    const mid: [number, number, number] = [
      (sh[0] + rightHandPos[0]) * 0.5 + 0.18,
      (sh[1] + rightHandPos[1]) * 0.5 - 0.08,
      Math.max(sh[2], rightHandPos[2]) + 0.12,
    ];
    return makeTube([sh, mid, rightHandPos], 0.072);
  }, [rightHandPos]);

  const steamSpecs = useMemo(() => {
    const r = mulberry32(414);
    return Array.from({length: 6}, (_, i) => ({
      phase: i / 6,
      ox: (r() - 0.5) * 0.42,
      oz: (r() - 0.5) * 0.32,
      rad: 0.11 + r() * 0.10,
    }));
  }, []);

  const legTap = pose === 'watch' ? Math.max(0, Math.sin(t * 8.5)) * 0.14 : pose === 'swagger' ? Math.sin(t * 7.5) * 0.25 : 0;

  return (
    <group
      position={[position[0], position[1] + swaggerBob, position[2]]}
      rotation={[0, rotationY, swaggerTilt]}
      scale={[scale * (1 / Math.sqrt(squashY)), scale * squashY, scale * (1 / Math.sqrt(squashY))]}
    >
      {/* Legs + Dark/White Sneakers matching reference */}
      {[-0.24, 0.24].map((lx, i) => (
        <group key={i} position={[lx, -0.78, 0]} rotation={[i === 0 ? legTap : -legTap * 0.6, 0, 0]}>
          <mesh position={[0, -0.28, 0]} castShadow>
            <capsuleGeometry args={[0.078, 0.44, 8, 14]} />
            <meshStandardMaterial color="#451a03" roughness={0.5} />
          </mesh>
          {/* Sneaker upper + white sole & toe cap */}
          <mesh position={[0, -0.56, 0.10]} scale={[1.08, 0.68, 1.55]} castShadow>
            <sphereGeometry args={[0.14, 14, 12]} />
            <meshStandardMaterial color="#1e293b" roughness={0.35} />
          </mesh>
          <mesh position={[0, -0.62, 0.12]} scale={[1.12, 0.28, 1.62]}>
            <sphereGeometry args={[0.14, 14, 10]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.28} />
          </mesh>
        </group>
      ))}

      {/* Rich brown masala tea liquid + froth rim */}
      <group position={[0, -0.06, 0]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.57, 0.44, 1.18, 32]} />
          <meshStandardMaterial color="#c2631e" emissive="#9a3412" emissiveIntensity={0.28} roughness={0.24} />
        </mesh>
        <mesh position={[0, 0.60, 0]}>
          <cylinderGeometry args={[0.58, 0.57, 0.08, 32]} />
          <meshStandardMaterial color="#f7dfc2" roughness={0.52} />
        </mesh>
      </group>

      {/* Transparent cutting-chai glass */}
      <mesh geometry={glassGeo} castShadow receiveShadow>
        <meshPhysicalMaterial
          color="#f8fcff"
          transmission={0.68}
          transparent
          opacity={0.88}
          roughness={0.14}
          ior={1.48}
          thickness={0.35}
          clearcoat={1.0}
        />
      </mesh>

      {/* Rising steam */}
      {steamSpecs.map((s, i) => {
        const p = (t * 0.48 + s.phase) % 1;
        return (
          <mesh key={i} position={[s.ox + Math.sin(t * 2.8 + i) * 0.12, 0.85 + p * 1.1, s.oz]} scale={[s.rad * (0.7 + p * 1.4), s.rad * (0.7 + p * 1.4), s.rad * (0.7 + p * 1.4)]}>
            <sphereGeometry args={[1, 10, 8]} />
            <meshStandardMaterial color="#fffaf0" transparent opacity={Math.sin(p * Math.PI) * 0.38} roughness={0.95} />
          </mesh>
        );
      })}

      {/* Arms + White Cartoon Gloves */}
      <mesh geometry={leftArmGeo} castShadow>
        <meshStandardMaterial color="#451a03" roughness={0.45} />
      </mesh>
      <mesh position={leftHandPos} castShadow>
        <sphereGeometry args={[0.14, 14, 12]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.32} />
      </mesh>

      <mesh geometry={rightArmGeo} castShadow>
        <meshStandardMaterial color="#451a03" roughness={0.45} />
      </mesh>
      <mesh position={rightHandPos} castShadow>
        <sphereGeometry args={[0.14, 14, 12]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.32} />
      </mesh>
      {pose === 'thumbs_up' && (
        <mesh position={[rightHandPos[0], rightHandPos[1] + 0.14, rightHandPos[2]]}>
          <capsuleGeometry args={[0.045, 0.14, 6, 10]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.3} />
        </mesh>
      )}

      {/* Silver wristwatch on watch check pose */}
      {pose === 'watch' && (
        <group position={leftHandPos}>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.10, 0.10, 0.055, 18]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.2} />
          </mesh>
        </group>
      )}

      {/* Expressive Eyes & Movable Eyebrows */}
      {[-0.21, 0.21].map((ex, i) => (
        <group key={i} position={[ex, 0.26, 0.56]}>
          <mesh scale={[1.05, Math.max(0.12, (pose === 'shock' ? 1.28 : 1.0) * (1 - blink * 0.9)), 0.55]}>
            <sphereGeometry args={[0.125, 16, 12]} />
            <meshStandardMaterial color="#ffffff" roughness={0.16} />
          </mesh>
          {blink < 0.7 && (
            <mesh position={[0, 0, 0.06]}>
              <sphereGeometry args={[pose === 'shock' ? 0.045 : 0.058, 12, 10]} />
              <meshStandardMaterial color="#2b1206" roughness={0.14} />
            </mesh>
          )}
        </group>
      ))}
      {/* Raised cheeky eyebrow on left, angled smirk brow on right */}
      <mesh position={[-0.21, 0.45 + (pose === 'shades_adjust' || pose === 'shock' ? 0.08 : 0), 0.58]} rotation={[0, 0, pose === 'shock' ? 0.35 : 0.22]}>
        <capsuleGeometry args={[0.036, 0.20, 6, 10]} />
        <meshStandardMaterial color="#1f0d05" roughness={0.45} />
      </mesh>
      <mesh position={[0.21, 0.44 + (pose === 'shock' ? 0.08 : 0), 0.58]} rotation={[0, 0, pose === 'shock' ? -0.35 : -0.18]}>
        <capsuleGeometry args={[0.036, 0.20, 6, 10]} />
        <meshStandardMaterial color="#1f0d05" roughness={0.45} />
      </mesh>

      {/* Oversized Black Sunglasses (adjustable drop so eyes peek above rim!) */}
      <group
        position={[0, 0.23 - shadesDrop * 0.20, 0.24]}
        rotation={[shadesDrop * 0.14, 0, shadesDrop * -0.07]}
      >
        <mesh position={[0, 0.08, 0.42]}>
          <boxGeometry args={[1.05, 0.06, 0.06]} />
          <meshPhysicalMaterial color="#0b1020" roughness={0.12} metalness={0.4} clearcoat={1} />
        </mesh>
        {[-0.25, 0.25].map((lx, i) => (
          <mesh key={i} position={[lx, 0.0, 0.43]} scale={[1.28, 0.94, 0.28]} castShadow>
            <sphereGeometry args={[0.19, 18, 14]} />
            <meshPhysicalMaterial color="#060b18" metalness={0.68} roughness={0.08} clearcoat={1} />
          </mesh>
        ))}
      </group>

      <Mouth3D
        params={mouth}
        emotion={emotion}
        position={[0, -0.18, 0.57]}
        scale={1.12}
        lipColor={M.lipColor}
      />
    </group>
  );
};
