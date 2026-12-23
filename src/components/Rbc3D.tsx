import React, {useMemo} from 'react';
import * as THREE from 'three';
import {RBC_SPEC} from '../characters/bible';
import {Emotion, MouthParams} from '../types';
import {getBlinkFactor} from '../utils';
import {Mouth3D} from './Mouth3D';

interface Rbc3DProps {
  t: number;
  position: [number, number, number];
  rotationY?: number;
  scale?: number;
  emotion: Emotion;
  mouth: MouthParams;
  carryCargo?: boolean;
  squashY?: number;
}

/**
 * 3D Red Blood Cell (RBC) driven exclusively by src/characters/bible.ts:
 * - Biconcave 3D disc via LatheGeometry
 * - Expressive 3D eyes, brows & Rhubarb Mouth3D
 * - Subtle rim light & glowing cyan O2 cargo-orb carry state
 */
export const Rbc3D: React.FC<Rbc3DProps> = ({
  t,
  position,
  rotationY = 0,
  scale = 1,
  emotion,
  mouth,
  carryCargo = false,
  squashY = 1,
}) => {
  const G = RBC_SPEC.geometry;
  const M = RBC_SPEC.materials;
  const blink = getBlinkFactor(t, 404);
  const floatY = Math.sin(t * 4.4) * 0.08;

  // Biconcave disc profile rotated around Y, then tilted forward to face camera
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
      rotation={[0, rotationY, Math.sin(t * 3.1) * 0.04]}
      scale={[scale * (1 / Math.sqrt(squashY)), scale * squashY, scale * (1 / Math.sqrt(squashY))]}
    >
      {/* Subtle rim light */}
      <pointLight position={[-0.6, 0.8, -0.9]} intensity={1.1} distance={2.6} color={M.rimLightColor} />

      {/* Biconcave 3D disc rotated upright */}
      <mesh geometry={discGeo} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
        <meshPhysicalMaterial
          color={M.bodyColor}
          emissive={M.bodyEmissive}
          emissiveIntensity={M.bodyEmissiveIntensity}
          roughness={M.bodyRoughness}
          clearcoat={M.bodyClearcoat}
          clearcoatRoughness={0.22}
        />
      </mesh>

      {/* Cute legs */}
      {[-G.legOffsetX, G.legOffsetX].map((lx, i) => (
        <mesh key={i} position={[lx, G.legOffsetY, 0]} castShadow>
          <capsuleGeometry args={[0.065, 0.28, 8, 12]} />
          <meshStandardMaterial color={M.bodyColor} roughness={0.38} />
        </mesh>
      ))}

      {/* Arms (raised to hold cargo orb when carryCargo=true) */}
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          position={[side * 0.62, carryCargo ? 0.34 : -0.06, carryCargo ? 0.16 : 0.06]}
          rotation={[carryCargo ? -0.45 : 0, 0, side * (carryCargo ? -0.55 : 0.38)]}
          castShadow
        >
          <capsuleGeometry args={[0.062, 0.32, 8, 12]} />
          <meshStandardMaterial color={M.bodyColor} roughness={0.38} />
        </mesh>
      ))}

      {/* Glowing O2 Cargo Orb */}
      {carryCargo && (
        <group position={[G.cargoOrbOffset[0], G.cargoOrbOffset[1] + Math.sin(t * 5.5) * 0.04, G.cargoOrbOffset[2]]}>
          <mesh castShadow>
            <sphereGeometry args={[G.cargoOrbRadius, 20, 16]} />
            <meshPhysicalMaterial
              color={M.cargoColor}
              emissive={M.cargoEmissive}
              emissiveIntensity={M.cargoEmissiveIntensity}
              roughness={0.14}
              clearcoat={1.0}
            />
          </mesh>
          <mesh rotation={[Math.PI / 3, t * 1.4, 0]}>
            <torusGeometry args={[G.cargoOrbRadius * 1.32, 0.018, 8, 24]} />
            <meshStandardMaterial color="#bae6fd" emissive="#38bdf8" emissiveIntensity={1.4} />
          </mesh>
        </group>
      )}

      {/* Expressive Eyes & Brows */}
      {[-G.eyeOffset[0], G.eyeOffset[0]].map((ex, i) => (
        <group key={i} position={[ex, G.eyeOffset[1], G.eyeOffset[2]]}>
          <mesh scale={[1, Math.max(0.12, 1 - blink * 0.92), 0.55]}>
            <sphereGeometry args={[G.eyeRadius, 16, 12]} />
            <meshStandardMaterial color={M.eyeColor} roughness={0.15} />
          </mesh>
          {blink < 0.7 && (
            <mesh position={[0, 0, 0.048]}>
              <sphereGeometry args={[G.pupilRadius, 12, 10]} />
              <meshStandardMaterial color={M.pupilColor} roughness={0.12} />
            </mesh>
          )}
        </group>
      ))}
      <mesh position={[-G.browOffset[0], G.browOffset[1], G.browOffset[2]]} rotation={[0, 0, emotion === 'annoyed' ? -0.3 : 0.16]}>
        <capsuleGeometry args={[0.026, 0.14, 6, 10]} />
        <meshStandardMaterial color={M.lipColor} roughness={0.4} />
      </mesh>
      <mesh position={[G.browOffset[0], G.browOffset[1], G.browOffset[2]]} rotation={[0, 0, emotion === 'annoyed' ? 0.3 : -0.16]}>
        <capsuleGeometry args={[0.026, 0.14, 6, 10]} />
        <meshStandardMaterial color={M.lipColor} roughness={0.4} />
      </mesh>

      {/* Rhubarb Mouth */}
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
