import React, {useMemo} from 'react';
import * as THREE from 'three';
import {NIMBU_SPEC} from '../characters/bible';
import {Emotion, MouthParams} from '../types';
import {getBlinkFactor, mulberry32} from '../utils';
import {Mouth3D} from './Mouth3D';

interface Nimbu3DProps {
  t: number;
  position: [number, number, number];
  rotationY?: number;
  scale?: number;
  emotion: Emotion;
  mouth: MouthParams;
  beamOn?: number;
  squashY?: number;
}

function makeLemonBump(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 8; y < 256; y += 16) {
    for (let x = 8; x < 256; x += 16) {
      const ox = ((y / 16) % 2) * 8;
      ctx.fillStyle = '#555555';
      ctx.beginPath();
      ctx.arc((x + ox) % 256, y, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  return tex;
}

/**
 * 3D Dimpled Bright-Yellow Lemon Sidekick driven exclusively by src/characters/bible.ts:
 * glossy dimpled yellow body, rosy cheek blush, tilted green leaf cap, expressive brows,
 * and golden Vitamin C sparkle trail + laser beam.
 */
export const Nimbu3D: React.FC<Nimbu3DProps> = ({
  t,
  position,
  rotationY = 0,
  scale = 1,
  emotion,
  mouth,
  beamOn = 0,
  squashY = 1,
}) => {
  const G = NIMBU_SPEC.geometry;
  const M = NIMBU_SPEC.materials;
  const blink = getBlinkFactor(t, 303);
  const bump = useMemo(() => makeLemonBump(), []);
  const bounce = Math.abs(Math.sin(t * 6.0)) * 0.14;

  const sparkles = useMemo(() => {
    const r = mulberry32(707);
    return Array.from({length: G.sparkleCount}, (_, i) => ({
      phase: i / G.sparkleCount,
      oy: (r() - 0.5) * 0.55,
      oz: (r() - 0.5) * 0.45,
      rad: 0.045 + r() * 0.045,
    }));
  }, [G.sparkleCount]);

  return (
    <group
      position={[position[0], position[1] + bounce, position[2]]}
      rotation={[0, rotationY, Math.sin(t * 4.5) * 0.05]}
      scale={[scale * (1 / Math.sqrt(squashY)), scale * squashY, scale * (1 / Math.sqrt(squashY))]}
    >
      {/* Dimpled bright-yellow 3D oval lemon body */}
      <mesh scale={G.bodyScale as [number, number, number]} castShadow receiveShadow>
        <sphereGeometry args={[G.bodyRadius, 32, 24]} />
        <meshStandardMaterial
          color={M.bodyColor}
          bumpMap={bump}
          bumpScale={M.bodyBumpScale}
          roughness={M.bodyRoughness}
          metalness={M.bodyMetalness}
        />
      </mesh>
      {/* Lemon tips left & right */}
      {[-G.tipOffsetX, G.tipOffsetX].map((tx, i) => (
        <mesh key={i} position={[tx, 0, 0]} scale={G.tipScale as [number, number, number]} castShadow>
          <sphereGeometry args={[G.tipRadius, 14, 12]} />
          <meshStandardMaterial color={M.tipColor} roughness={0.35} />
        </mesh>
      ))}

      {/* Rosy cheek blush */}
      {[-G.cheekOffset[0], G.cheekOffset[0]].map((cx, i) => (
        <mesh
          key={i}
          position={[cx, G.cheekOffset[1], G.cheekOffset[2]]}
          scale={G.cheekScale as [number, number, number]}
        >
          <sphereGeometry args={[G.cheekRadius, 14, 10]} />
          <meshStandardMaterial
            color={M.cheekColor}
            emissive={M.cheekEmissive}
            emissiveIntensity={M.cheekEmissiveIntensity}
            roughness={0.45}
            transparent
            opacity={0.78}
          />
        </mesh>
      ))}

      {/* Tilted glossy green 3D leaf cap + stem on top */}
      <group position={[0, G.leafCapOffsetY, 0]} rotation={[0, 0, G.leafTiltZ + Math.sin(t * 8.0) * 0.12]}>
        <mesh position={[0, 0.08, 0]} castShadow>
          <cylinderGeometry args={[0.04, 0.05, 0.22, 10]} />
          <meshStandardMaterial color={M.stemColor} roughness={0.4} />
        </mesh>
        <mesh position={[-0.22, 0.12, 0]} rotation={[0.15, 0.2, 0.45]} scale={[1.4, 0.22, 0.72]} castShadow>
          <sphereGeometry args={[0.20, 16, 12]} />
          <meshPhysicalMaterial color={M.leafPrimaryColor} roughness={0.22} clearcoat={M.leafClearcoat} />
        </mesh>
        <mesh position={[0.20, 0.11, 0.08]} rotation={[-0.1, -0.3, -0.45]} scale={[1.1, 0.20, 0.62]} castShadow>
          <sphereGeometry args={[0.17, 16, 12]} />
          <meshPhysicalMaterial color={M.leafSecondaryColor} roughness={0.24} clearcoat={M.leafClearcoat} />
        </mesh>
      </group>

      {/* Cute bouncy legs */}
      {[-G.legOffsetX, G.legOffsetX].map((lx, i) => (
        <mesh key={i} position={[lx, G.legOffsetY, 0]} castShadow>
          <capsuleGeometry args={[G.legRadius, G.legLength, 8, 12]} />
          <meshStandardMaterial color={M.legColor} roughness={0.42} />
        </mesh>
      ))}

      {/* Outstretched firing arm */}
      <mesh position={[0.72, -0.02, 0.20]} rotation={[0, 0, Math.PI / 2 - 0.12]} castShadow>
        <capsuleGeometry args={[G.armRadius, G.armLength, 8, 12]} />
        <meshStandardMaterial color={M.tipColor} roughness={0.35} />
      </mesh>

      {/* Golden Vitamin C sparkle trail */}
      {sparkles.map((s, i) => {
        const p = (t * 0.95 + s.phase) % 1;
        const sx = beamOn > 0.05 ? 0.95 + p * 2.2 * beamOn : -0.35 - p * 0.85;
        const sy = s.oy + Math.sin(t * 7 + i) * 0.09;
        const sc = s.rad * Math.sin(p * Math.PI) * 1.4;
        return (
          <mesh key={i} position={[sx, sy, s.oz]} scale={[sc, sc, sc]}>
            <octahedronGeometry args={[1, 0]} />
            <meshStandardMaterial color={M.beamCoreColor} emissive={M.beamAuraColor} emissiveIntensity={2.4} />
          </mesh>
        );
      })}

      {/* Glowing golden Vitamin C 3D laser beam */}
      {beamOn > 0.05 && (
        <group position={[1.02, 0.04, 0.24]}>
          <mesh>
            <sphereGeometry args={[0.22 + Math.sin(t * 28) * 0.05, 16, 12]} />
            <meshStandardMaterial color="#fef9c3" emissive={M.beamAuraColor} emissiveIntensity={3.0} />
          </mesh>
          <mesh position={[1.2 * beamOn, 0.04, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.065, 0.095, 2.4 * beamOn, 16]} />
            <meshStandardMaterial color={M.beamCoreColor} emissive={M.beamCoreEmissive} emissiveIntensity={3.2} />
          </mesh>
          <mesh position={[1.2 * beamOn, 0.04, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.19, 0.24, 2.4 * beamOn, 16]} />
            <meshStandardMaterial color={M.beamAuraColor} emissive={M.beamAuraEmissive} emissiveIntensity={2.0} transparent opacity={0.42} />
          </mesh>
        </group>
      )}

      {/* Sparkling 3D Eyes & Expressive Brows */}
      {[-G.eyeOffset[0], G.eyeOffset[0]].map((ex, i) => (
        <group key={i} position={[ex, G.eyeOffset[1], G.eyeOffset[2]]}>
          <mesh scale={[1, Math.max(0.12, 1 - blink * 0.92), 0.55]}>
            <sphereGeometry args={[G.eyeRadius, 16, 12]} />
            <meshStandardMaterial color={M.eyeColor} roughness={0.14} />
          </mesh>
          {blink < 0.7 && (
            <mesh position={[0.02, 0, 0.052]}>
              <sphereGeometry args={[G.pupilRadius, 12, 10]} />
              <meshStandardMaterial color={M.pupilColor} roughness={0.12} />
            </mesh>
          )}
        </group>
      ))}
      <mesh
        position={[-G.browOffset[0], G.browOffset[1] + (emotion === 'heroic' ? 0.03 : 0), G.browOffset[2]]}
        rotation={[0, 0, emotion === 'heroic' ? 0.28 : -0.22]}
      >
        <capsuleGeometry args={[G.browRadius, G.browLength, 6, 10]} />
        <meshStandardMaterial color={M.browColor} roughness={0.4} />
      </mesh>
      <mesh
        position={[G.browOffset[0], G.browOffset[1] + (emotion === 'heroic' ? 0.03 : 0), G.browOffset[2]]}
        rotation={[0, 0, emotion === 'heroic' ? -0.28 : 0.22]}
      >
        <capsuleGeometry args={[G.browRadius, G.browLength, 6, 10]} />
        <meshStandardMaterial color={M.browColor} roughness={0.4} />
      </mesh>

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
