import React, {useMemo} from 'react';
import * as THREE from 'three';
import {RBC_SPEC} from '../../../src/characters/bible';
import {Mouth3D} from '../../../src/components/Mouth3D';
import {Emotion, MouthParams} from '../../../src/types';
import {getBlinkFactor} from '../../../src/utils';

export type RbcPose = 'confused' | 'cheerful' | 'cheer';

interface RbcSidekick3DProps {
  t: number;
  position: [number, number, number];
  rotationY?: number;
  scale?: number;
  pose: RbcPose;
  emotion: Emotion;
  mouth: MouthParams;
  carryCargo?: boolean;
  squashY?: number;
}

/**
 * Reference-matched RBC — The Confused Comic Sidekick (Red Blood Cell):
 * - Biconcave 3D red disc, big curious eyes, red gloves & red/white sneakers
 * - Breaks 4th wall with confused/cheerful reactions; clearly distinct from Iron nugget
 */
export const RbcSidekick3D: React.FC<RbcSidekick3DProps> = ({
  t,
  position,
  rotationY = 0,
  scale = 1,
  pose,
  emotion,
  mouth,
  carryCargo = false,
  squashY = 1,
}) => {
  const G = RBC_SPEC.geometry;
  const M = RBC_SPEC.materials;
  const blink = getBlinkFactor(t, 414);
  const floatY = Math.sin(t * 4.5) * 0.08;

  const discGeo = useMemo(() => {
    const r = G.discRadius;
    const c = G.centerDimpleThickness * 0.5;
    const rim = G.rimThickness * 0.5;
    const pts = [
      new THREE.Vector2(0.0, c),
      new THREE.Vector2(r * 0.28, c * 1.15),
      new THREE.Vector2(r * 0.65, rim),
      new THREE.Vector2(r * 0.92, rim * 0.85),
      new THREE.Vector2(r, 0.0),
      new THREE.Vector2(r * 0.92, -rim * 0.85),
      new THREE.Vector2(r * 0.65, -rim),
      new THREE.Vector2(r * 0.28, -c * 1.15),
      new THREE.Vector2(0.0, -c),
    ];
    return new THREE.LatheGeometry(pts, 36);
  }, [G.centerDimpleThickness, G.discRadius, G.rimThickness]);

  return (
    <group
      position={[position[0], position[1] + floatY, position[2]]}
      rotation={[0, rotationY, pose === 'confused' ? 0.09 : Math.sin(t * 3.2) * 0.04]}
      scale={[scale * (1 / Math.sqrt(squashY)), scale * squashY, scale * (1 / Math.sqrt(squashY))]}
    >
      <mesh geometry={discGeo} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
        <meshPhysicalMaterial
          color={M.bodyColor}
          emissive={M.bodyEmissive}
          emissiveIntensity={M.bodyEmissiveIntensity}
          roughness={M.bodyRoughness}
          clearcoat={M.bodyClearcoat}
        />
      </mesh>

      {/* Legs + Red/White Sneakers */}
      {[-0.20, 0.20].map((lx, i) => (
        <group key={i} position={[lx, -0.54, 0]}>
          <mesh position={[0, -0.14, 0]} castShadow>
            <capsuleGeometry args={[0.062, 0.22, 8, 12]} />
            <meshStandardMaterial color={M.bodyColor} roughness={0.38} />
          </mesh>
          <mesh position={[0, -0.28, 0.08]} scale={[1.1, 0.7, 1.45]} castShadow>
            <sphereGeometry args={[0.12, 12, 10]} />
            <meshStandardMaterial color="#b91c1c" roughness={0.32} />
          </mesh>
          <mesh position={[0, -0.33, 0.09]} scale={[1.14, 0.28, 1.52]}>
            <sphereGeometry args={[0.12, 12, 10]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.28} />
          </mesh>
        </group>
      ))}

      {/* Arms + Cute Red Gloves */}
      <mesh position={[-0.62, pose === 'cheer' ? 0.22 : -0.05, 0.12]} rotation={[0, 0, pose === 'cheer' ? 0.75 : 0.38]} castShadow>
        <capsuleGeometry args={[0.058, 0.28, 8, 12]} />
        <meshStandardMaterial color={M.bodyColor} roughness={0.38} />
      </mesh>
      <mesh position={[0.62, pose === 'confused' ? 0.24 : pose === 'cheer' ? 0.22 : -0.05, 0.16]} rotation={[0, 0, pose === 'confused' || pose === 'cheer' ? -0.75 : -0.38]} castShadow>
        <capsuleGeometry args={[0.058, 0.28, 8, 12]} />
        <meshStandardMaterial color={M.bodyColor} roughness={0.38} />
      </mesh>

      {/* Optional glowing O2 cargo orb in healthy circulation */}
      {carryCargo && (
        <group position={[0, 0.65 + Math.sin(t * 5.5) * 0.04, 0.18]}>
          <mesh castShadow>
            <sphereGeometry args={[0.20, 18, 14]} />
            <meshPhysicalMaterial color={M.cargoColor} emissive={M.cargoEmissive} emissiveIntensity={1.55} roughness={0.14} clearcoat={1} />
          </mesh>
          <mesh rotation={[Math.PI / 3, t * 1.4, 0]}>
            <torusGeometry args={[0.27, 0.018, 8, 24]} />
            <meshStandardMaterial color="#bae6fd" emissive="#38bdf8" emissiveIntensity={1.3} />
          </mesh>
        </group>
      )}

      {/* Big Curious Eyes & Brows */}
      {[-0.19, 0.19].map((ex, i) => (
        <group key={i} position={[ex, 0.12, 0.24]}>
          <mesh scale={[1.05, Math.max(0.12, 1 - blink * 0.9), 0.55]}>
            <sphereGeometry args={[0.115, 16, 12]} />
            <meshStandardMaterial color="#ffffff" roughness={0.14} />
          </mesh>
          {blink < 0.7 && (
            <mesh position={[0, 0, 0.052]}>
              <sphereGeometry args={[0.052, 12, 10]} />
              <meshStandardMaterial color="#1e090c" roughness={0.12} />
            </mesh>
          )}
        </group>
      ))}
      <mesh position={[-0.19, 0.29 + (pose === 'confused' ? 0.05 : 0), 0.26]} rotation={[0, 0, pose === 'confused' ? 0.35 : 0.16]}>
        <capsuleGeometry args={[0.026, 0.14, 6, 10]} />
        <meshStandardMaterial color="#450a0a" roughness={0.4} />
      </mesh>
      <mesh position={[0.19, 0.28, 0.26]} rotation={[0, 0, pose === 'confused' ? 0.12 : -0.16]}>
        <capsuleGeometry args={[0.026, 0.14, 6, 10]} />
        <meshStandardMaterial color="#450a0a" roughness={0.4} />
      </mesh>

      <Mouth3D
        params={mouth}
        emotion={emotion}
        position={[0, -0.14, 0.24]}
        scale={0.82}
        lipColor="#450a0a"
      />
    </group>
  );
};
