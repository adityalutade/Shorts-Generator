import React, {useMemo} from 'react';
import * as THREE from 'three';
import {CHAI_SPEC, clampToSafeClearance} from '../characters/bible';
import {Emotion, MouthParams} from '../types';
import {getBlinkFactor, mulberry32} from '../utils';
import {Mouth3D} from './Mouth3D';

export type ChaiPose = 'crossed' | 'lasso' | 'shrug' | 'shock' | 'watch' | 'wave';

interface Chai3DProps {
  t: number;
  position: [number, number, number];
  rotationY?: number;
  scale?: number;
  pose: ChaiPose;
  emotion: Emotion;
  mouth: MouthParams;
  shadesDrop?: number;
  squashY?: number;
}

function makeTube(pts: [number, number, number][], radius: number): THREE.TubeGeometry {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
  return new THREE.TubeGeometry(curve, 18, radius, 12, false);
}

/**
 * 3D Cutting-Chai Glass driven exclusively by src/characters/bible.ts:
 * - Ribbed translucent glass + wobbling amber tea + steam puffs
 * - Hinged arm/watch pivots with safe-clearance clamp so raised arm/watch never clips into face
 */
export const Chai3D: React.FC<Chai3DProps> = ({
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
  const blink = getBlinkFactor(t, 101);
  const bob = Math.sin(t * 4.8) * 0.05;
  const wobble = Math.sin(t * 6.2) * (pose === 'shock' ? 0.14 : 0.045);

  const glassGeo = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.00, -0.78),
      new THREE.Vector2(0.46, -0.78),
      new THREE.Vector2(0.50, -0.68),
      new THREE.Vector2(0.56, -0.25),
      new THREE.Vector2(0.62, 0.25),
      new THREE.Vector2(0.67, 0.72),
      new THREE.Vector2(0.68, 0.78),
      new THREE.Vector2(0.63, 0.78),
      new THREE.Vector2(0.58, 0.25),
      new THREE.Vector2(0.46, -0.68),
      new THREE.Vector2(0.00, -0.68),
    ];
    return new THREE.LatheGeometry(pts, 40);
  }, []);

  const handleGeo = useMemo(
    () =>
      makeTube(
        [
          [0.62, 0.42, 0],
          [0.95, 0.30, 0],
          [0.97, -0.05, 0],
          [0.86, -0.36, 0],
          [0.54, -0.44, 0],
        ],
        0.072,
      ),
    [],
  );

  // Clamped watch wrist & elbow pivots from bible.ts so watch never clips into glass or face
  const watchWrist = useMemo(
    () => clampToSafeClearance(G.watchWristPivot as [number, number, number], G.faceClearanceRadius, 0.80),
    [G.faceClearanceRadius, G.watchWristPivot],
  );
  const watchElbow = useMemo(
    () => clampToSafeClearance(G.watchElbowPivot as [number, number, number], G.faceClearanceRadius, 0.54),
    [G.faceClearanceRadius, G.watchElbowPivot],
  );

  const leftArmGeo = useMemo(() => {
    const sh = G.shoulderPivotLeft as [number, number, number];
    if (pose === 'crossed') {
      return makeTube([sh, [-0.52, -0.22, 0.74], [0.22, -0.14, 0.82]], G.armRadius);
    }
    if (pose === 'lasso') {
      const a = t * 7.5;
      return makeTube([sh, [-0.94, 0.45, 0.32], [-0.82 + Math.cos(a) * 0.18, 0.92 + Math.sin(a) * 0.16, 0.38]], G.armRadius);
    }
    if (pose === 'shrug') {
      const sv = Math.sin(t * 4.5) * 0.06;
      return makeTube([sh, [-0.95, -0.05 + sv, 0.25], [-1.05, 0.30 + sv, 0.32]], G.armRadius);
    }
    if (pose === 'shock') {
      const wrist = clampToSafeClearance([-0.54, 0.24 - shadesDrop * 0.24, 0.80], G.faceClearanceRadius, 0.78);
      return makeTube([sh, [-0.86, 0.16, 0.46], wrist], G.armRadius);
    }
    if (pose === 'watch') {
      return makeTube([sh, watchElbow, watchWrist], G.armRadius);
    }
    return makeTube([sh, [-0.84, -0.24, 0.22], [-0.74, -0.58, 0.22]], G.armRadius);
  }, [G.armRadius, G.faceClearanceRadius, G.shoulderPivotLeft, pose, t, shadesDrop, watchElbow, watchWrist]);

  const rightArmGeo = useMemo(() => {
    const sh = G.shoulderPivotRight as [number, number, number];
    if (pose === 'crossed') {
      return makeTube([sh, [0.52, -0.28, 0.76], [-0.26, -0.20, 0.82]], G.armRadius);
    }
    if (pose === 'shrug') {
      const sv = Math.sin(t * 4.5) * 0.06;
      return makeTube([sh, [0.95, -0.05 + sv, 0.25], [1.05, 0.30 + sv, 0.32]], G.armRadius);
    }
    if (pose === 'watch' || pose === 'wave') {
      // Hinged wave outside safe-clearance radius so raised arm never clips glass rim or shades
      const wv = Math.sin(t * 9.5) * 0.16;
      const elbow = clampToSafeClearance([0.96, 0.36, 0.26], G.safeClearanceRadius, 0.24);
      const wrist = clampToSafeClearance([0.98 + wv, 0.82, 0.28], G.safeClearanceRadius, 0.24);
      return makeTube([sh, elbow, wrist], G.armRadius);
    }
    return makeTube([sh, [0.86, -0.22, 0.25], [0.76, -0.54, 0.30]], G.armRadius);
  }, [G.armRadius, G.safeClearanceRadius, G.shoulderPivotRight, pose, t]);

  const shadeBarGeo = useMemo(
    () =>
      makeTube(
        [
          [-0.64, 0.08, 0.12],
          [-0.58, 0.08, 0.42],
          [0, 0.08, 0.52],
          [0.58, 0.08, 0.42],
          [0.64, 0.08, 0.12],
        ],
        0.042,
      ),
    [],
  );

  const steamSpecs = useMemo(() => {
    const r = mulberry32(404);
    return Array.from({length: G.steamCount}, (_, i) => ({
      phase: i / G.steamCount,
      ox: (r() - 0.5) * 0.45,
      oz: (r() - 0.5) * 0.35,
      rad: 0.12 + r() * 0.11,
    }));
  }, [G.steamCount]);

  const legTap = pose === 'crossed' ? Math.max(0, Math.sin(t * 7.5)) * 0.10 : 0;

  return (
    <group
      position={[position[0], position[1] + bob, position[2]]}
      rotation={[0, rotationY, pose === 'shock' ? Math.sin(t * 22) * 0.04 : 0]}
      scale={[scale * (1 / Math.sqrt(squashY)), scale * squashY, scale * (1 / Math.sqrt(squashY))]}
    >
      {/* Bendable legs + rounded shoes */}
      <group position={[-G.legOffsetX, G.legOffsetY, 0]}>
        <mesh position={[0, -0.32, 0]} castShadow>
          <capsuleGeometry args={[0.085, 0.50, 10, 16]} />
          <meshStandardMaterial color={M.legColor} roughness={0.45} />
        </mesh>
        <mesh position={[0, -0.66, 0.14]} scale={[1.1, 0.65, 1.55]} castShadow>
          <sphereGeometry args={[0.14, 16, 12]} />
          <meshStandardMaterial color={M.limbColor} roughness={0.32} metalness={0.1} />
        </mesh>
      </group>
      <group position={[G.legOffsetX, G.legOffsetY, 0]} rotation={[-legTap * 1.4, 0, 0]}>
        <mesh position={[0, -0.32, 0]} castShadow>
          <capsuleGeometry args={[0.085, 0.50, 10, 16]} />
          <meshStandardMaterial color={M.legColor} roughness={0.45} />
        </mesh>
        <mesh position={[0, -0.66, 0.14]} scale={[1.1, 0.65, 1.55]} castShadow>
          <sphereGeometry args={[0.14, 16, 12]} />
          <meshStandardMaterial color={M.limbColor} roughness={0.32} metalness={0.1} />
        </mesh>
      </group>

      {/* Glowing amber masala tea liquid mesh inside with slight surface wobble */}
      <group position={[0, -0.08, 0]} rotation={[wobble * 0.6, 0, wobble]}>
        <mesh castShadow>
          <cylinderGeometry args={[G.teaTopRadius, G.teaBottomRadius, G.teaHeight, 32]} />
          <meshStandardMaterial
            color={M.teaColor}
            emissive={M.teaEmissive}
            emissiveIntensity={M.teaEmissiveIntensity}
            roughness={0.28}
            metalness={0.05}
          />
        </mesh>
        <mesh position={[0, 0.60, 0]}>
          <cylinderGeometry args={[G.teaTopRadius + 0.01, G.teaTopRadius, 0.08, 32]} />
          <meshStandardMaterial color={M.frothColor} roughness={0.55} />
        </mesh>
      </group>

      {/* Translucent ribbed cutting-chai glass */}
      <mesh geometry={glassGeo} castShadow receiveShadow>
        <meshPhysicalMaterial
          color={M.glassColor}
          transmission={M.glassTransmission}
          transparent
          opacity={M.glassOpacity}
          roughness={M.glassRoughness}
          metalness={0.04}
          ior={M.glassIor}
          thickness={0.38}
          clearcoat={1.0}
          clearcoatRoughness={0.08}
        />
      </mesh>
      <mesh geometry={handleGeo} castShadow>
        <meshPhysicalMaterial color="#f0f9ff" transmission={0.68} transparent opacity={0.85} roughness={0.14} ior={M.glassIor} />
      </mesh>
      {Array.from({length: G.ribCount}, (_, i) => {
        const ang = (i / G.ribCount) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.sin(ang) * 0.59, -0.02, Math.cos(ang) * 0.59]} rotation={[0, ang, 0]}>
            <cylinderGeometry args={[0.022, 0.018, 1.38, 8]} />
            <meshPhysicalMaterial color="#ffffff" transparent opacity={0.22} roughness={0.1} metalness={0.1} />
          </mesh>
        );
      })}

      {/* Rising 3D white steam puffs */}
      {steamSpecs.map((s, i) => {
        const p = (t * 0.45 + s.phase) % 1;
        const py = 0.85 + p * 1.15;
        const px = s.ox + Math.sin(t * 2.8 + i * 1.7) * 0.14;
        const sc = s.rad * (0.7 + p * 1.6);
        return (
          <mesh key={i} position={[px, py, s.oz]} scale={[sc, sc, sc]}>
            <sphereGeometry args={[1, 12, 10]} />
            <meshStandardMaterial color={M.steamColor} transparent opacity={Math.sin(p * Math.PI) * 0.42} roughness={0.95} />
          </mesh>
        );
      })}

      {/* Bendable 3D Tube Arms */}
      <mesh geometry={leftArmGeo} castShadow>
        <meshStandardMaterial color={M.limbColor} roughness={0.38} />
      </mesh>
      <mesh geometry={rightArmGeo} castShadow>
        <meshStandardMaterial color={M.limbColor} roughness={0.38} />
      </mesh>

      {/* 3D Silver wristwatch clamped cleanly outside face/glass radius */}
      {pose === 'watch' && (
        <group position={watchWrist} rotation={[-0.22, 0.25, 0]}>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[G.watchRadius, G.watchRadius, 0.055, 20]} />
            <meshStandardMaterial color={M.watchBandColor} metalness={0.85} roughness={0.2} />
          </mesh>
          <mesh position={[0, 0, 0.042]}>
            <circleGeometry args={[G.watchRadius * 0.74, 20]} />
            <meshStandardMaterial color={M.watchDialColor} emissive={M.watchDialEmissive} emissiveIntensity={0.55} />
          </mesh>
        </group>
      )}

      {/* Expressive 3D Eyes */}
      {[-G.eyeOffset[0], G.eyeOffset[0]].map((ex, i) => (
        <group key={i} position={[ex, G.eyeOffset[1], G.eyeOffset[2]]}>
          <mesh scale={[1, Math.max(0.12, (pose === 'shock' ? 1.25 : 1.0) * (1 - blink * 0.92)), 0.55]}>
            <sphereGeometry args={[G.eyeRadius, 16, 12]} />
            <meshStandardMaterial color={M.eyeColor} roughness={0.18} />
          </mesh>
          {blink < 0.7 && (
            <mesh position={[0, 0, 0.055]}>
              <sphereGeometry args={[pose === 'shock' ? 0.042 : G.pupilRadius, 12, 10]} />
              <meshStandardMaterial color={M.pupilColor} roughness={0.15} />
            </mesh>
          )}
        </group>
      ))}

      {/* Bold 3D Eyebrows tied to emotion */}
      <mesh position={[-G.browOffset[0], G.browOffset[1] + (pose === 'shock' ? 0.09 : 0), G.browOffset[2]]} rotation={[0, 0, pose === 'shock' ? 0.35 : -0.22]}>
        <capsuleGeometry args={[0.036, 0.20, 6, 10]} />
        <meshStandardMaterial color={M.browColor} roughness={0.5} />
      </mesh>
      <mesh position={[G.browOffset[0], G.browOffset[1] + (pose === 'shock' ? 0.09 : 0), G.browOffset[2]]} rotation={[0, 0, pose === 'shock' ? -0.35 : 0.26]}>
        <capsuleGeometry args={[0.036, 0.20, 6, 10]} />
        <meshStandardMaterial color={M.browColor} roughness={0.5} />
      </mesh>

      {/* Glossy Black 3D Wrap-Around Sunglasses */}
      <group
        position={[G.shadesOffset[0], G.shadesOffset[1] - shadesDrop * 0.26, G.shadesOffset[2]]}
        rotation={[shadesDrop * 0.12, 0, shadesDrop * -0.06]}
      >
        <mesh geometry={shadeBarGeo} castShadow>
          <meshPhysicalMaterial color={M.shadesFrameColor} roughness={0.12} metalness={0.4} clearcoat={1} />
        </mesh>
        {[-0.24, 0.24].map((lx, i) => (
          <mesh key={i} position={[lx, 0.02, 0.40]} scale={[1.18, 0.85, 0.28]} castShadow>
            <sphereGeometry args={[0.19, 18, 14]} />
            <meshPhysicalMaterial color={M.shadesLensColor} metalness={0.65} roughness={0.08} clearcoat={1} />
          </mesh>
        ))}
      </group>

      {/* Real 3D Rhubarb Lip-Sync Mouth */}
      <Mouth3D
        params={mouth}
        emotion={emotion}
        position={[G.mouthOffset[0], G.mouthOffset[1], G.mouthOffset[2]]}
        scale={G.mouthScale}
        lipColor={M.lipColor}
      />
    </group>
  );
};
