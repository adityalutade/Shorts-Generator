import React, {useMemo} from 'react';
import * as THREE from 'three';
import {NIMBU_SPEC} from '../../../src/characters/bible';
import {Mouth3D} from '../../../src/components/Mouth3D';
import {Emotion, MouthParams} from '../../../src/types';
import {getBlinkFactor, mulberry32} from '../../../src/utils';

export type VitCPose = 'fly' | 'hero_land' | 'victory';

interface VitaminCHero3DProps {
  t: number;
  position: [number, number, number];
  rotationY?: number;
  scale?: number;
  pose: VitCPose;
  emotion: Emotion;
  mouth: MouthParams;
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

function makeCEmblemTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#16a34a';
  ctx.beginPath();
  ctx.arc(128, 128, 118, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 14;
  ctx.strokeStyle = '#facc15';
  ctx.stroke();
  ctx.fillStyle = '#fef08a';
  ctx.font = 'bold 156px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('C', 128, 134);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Reference-matched Vitamin C — The Dramatic Superhero:
 * - Bright yellow lemon body with green leaf/tip
 * - Flowing green superhero cape + green-and-gold "C" chest emblem
 * - Red/white sneakers & golden aura sparkles
 */
export const VitaminCHero3D: React.FC<VitaminCHero3DProps> = ({
  t,
  position,
  rotationY = 0,
  scale = 1,
  pose,
  emotion,
  mouth,
  squashY = 1,
}) => {
  const G = NIMBU_SPEC.geometry;
  const M = NIMBU_SPEC.materials;
  const blink = getBlinkFactor(t, 313);
  const bump = useMemo(() => makeLemonBump(), []);
  const cTex = useMemo(() => makeCEmblemTexture(), []);

  const bounce = pose === 'fly' ? Math.sin(t * 7.5) * 0.14 : Math.abs(Math.sin(t * 5.5)) * 0.08;

  const capeGeo = useMemo(() => {
    const geo = new THREE.PlaneGeometry(1.32, 1.48, 16, 18);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const hang = (0.74 - vy) / 1.48;
      pos.setX(i, vx * (1 + hang * 0.42));
      pos.setZ(i, -hang * 0.48 + Math.sin(t * 7.5 - hang * 4.5 + vx * 1.4) * (0.20 * hang));
    }
    geo.computeVertexNormals();
    return geo;
  }, [t]);

  const sparkles = useMemo(() => {
    const r = mulberry32(717);
    return Array.from({length: 10}, (_, i) => ({
      phase: i / 10,
      ox: (r() - 0.5) * 1.8,
      oy: (r() - 0.5) * 1.2,
      oz: (r() - 0.5) * 0.6,
      rad: 0.055 + r() * 0.045,
    }));
  }, []);

  return (
    <group
      position={[position[0], position[1] + bounce, position[2]]}
      rotation={[pose === 'fly' ? 0.18 : 0, rotationY, Math.sin(t * 4.5) * 0.04]}
      scale={[scale * (1 / Math.sqrt(squashY)), scale * squashY, scale * (1 / Math.sqrt(squashY))]}
    >
      {/* Flowing Green Superhero Cape */}
      <mesh geometry={capeGeo} position={[0, -0.05, -0.46]} castShadow>
        <meshStandardMaterial color="#16a34a" emissive="#14532d" emissiveIntensity={0.28} roughness={0.45} side={THREE.DoubleSide} />
      </mesh>

      {/* Dimpled bright-yellow lemon body + top lemon tip */}
      <mesh scale={[1.04, 1.12, 0.96]} castShadow receiveShadow>
        <sphereGeometry args={[0.62, 30, 24]} />
        <meshStandardMaterial
          color={M.bodyColor}
          bumpMap={bump}
          bumpScale={M.bodyBumpScale}
          roughness={M.bodyRoughness}
        />
      </mesh>
      <mesh position={[0, 0.68, 0]} scale={[0.9, 1.1, 0.9]} castShadow>
        <sphereGeometry args={[0.16, 14, 12]} />
        <meshStandardMaterial color="#eab308" roughness={0.35} />
      </mesh>
      {/* Glossy green stem & leaf */}
      <group position={[0, 0.78, 0]} rotation={[0, 0, 0.22 + Math.sin(t * 8) * 0.10]}>
        <mesh position={[0, 0.06, 0]}>
          <cylinderGeometry args={[0.04, 0.05, 0.18, 10]} />
          <meshStandardMaterial color="#15803d" roughness={0.4} />
        </mesh>
        <mesh position={[0.18, 0.08, 0]} rotation={[0, 0, -0.45]} scale={[1.25, 0.22, 0.65]}>
          <sphereGeometry args={[0.16, 14, 10]} />
          <meshPhysicalMaterial color="#22c55e" roughness={0.22} clearcoat={0.75} />
        </mesh>
      </group>

      {/* Green & Gold "C" Chest Emblem */}
      <mesh position={[0, -0.34, 0.56]}>
        <circleGeometry args={[0.19, 24]} />
        <meshStandardMaterial map={cTex} emissive="#22c55e" emissiveIntensity={0.25} roughness={0.25} />
      </mesh>

      {/* Legs + Red/White Superhero Sneakers */}
      {[-0.22, 0.22].map((lx, i) => (
        <group key={i} position={[lx, -0.62, 0]}>
          <mesh position={[0, -0.18, 0]} castShadow>
            <capsuleGeometry args={[0.072, 0.28, 8, 12]} />
            <meshStandardMaterial color="#ca8a04" roughness={0.4} />
          </mesh>
          <mesh position={[0, -0.36, 0.10]} scale={[1.1, 0.68, 1.5]} castShadow>
            <sphereGeometry args={[0.135, 14, 12]} />
            <meshStandardMaterial color="#dc2626" roughness={0.3} />
          </mesh>
          <mesh position={[0, -0.41, 0.11]} scale={[1.14, 0.28, 1.58]}>
            <sphereGeometry args={[0.135, 14, 10]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.25} />
          </mesh>
        </group>
      ))}

      {/* Superhero Arms (raised victory fist / flying pose) */}
      <mesh position={[-0.72, pose === 'victory' ? 0.34 : 0.08, 0.18]} rotation={[0, 0, pose === 'victory' ? 0.6 : -0.5]} castShadow>
        <capsuleGeometry args={[0.072, 0.42, 8, 12]} />
        <meshStandardMaterial color="#eab308" roughness={0.34} />
      </mesh>
      <mesh position={[0.72, pose === 'victory' || pose === 'hero_land' ? 0.38 : 0.12, 0.22]} rotation={[0, 0, -0.65]} castShadow>
        <capsuleGeometry args={[0.072, 0.42, 8, 12]} />
        <meshStandardMaterial color="#eab308" roughness={0.34} />
      </mesh>

      {/* Golden Sparkles */}
      {sparkles.map((s, i) => {
        const p = (t * 0.9 + s.phase) % 1;
        const sc = s.rad * Math.sin(p * Math.PI) * 1.4;
        return (
          <mesh key={i} position={[s.ox, s.oy + p * 0.4, s.oz]} scale={[sc, sc, sc]}>
            <octahedronGeometry args={[1, 0]} />
            <meshStandardMaterial color="#ffffff" emissive="#ffd43b" emissiveIntensity={2.5} />
          </mesh>
        );
      })}

      {/* Expressive Eyes & Brows */}
      {[-0.20, 0.20].map((ex, i) => (
        <group key={i} position={[ex, 0.20, 0.54]}>
          <mesh scale={[1.05, Math.max(0.12, 1 - blink * 0.9), 0.55]}>
            <sphereGeometry args={[0.115, 16, 12]} />
            <meshStandardMaterial color="#ffffff" roughness={0.14} />
          </mesh>
          {blink < 0.7 && (
            <mesh position={[0, 0, 0.055]}>
              <sphereGeometry args={[0.054, 12, 10]} />
              <meshStandardMaterial color="#422006" roughness={0.12} />
            </mesh>
          )}
        </group>
      ))}
      <mesh position={[-0.20, 0.36, 0.56]} rotation={[0, 0, 0.22]}>
        <capsuleGeometry args={[0.032, 0.16, 6, 10]} />
        <meshStandardMaterial color="#422006" roughness={0.4} />
      </mesh>
      <mesh position={[0.20, 0.36, 0.56]} rotation={[0, 0, -0.22]}>
        <capsuleGeometry args={[0.032, 0.16, 6, 10]} />
        <meshStandardMaterial color="#422006" roughness={0.4} />
      </mesh>

      <Mouth3D
        params={mouth}
        emotion={emotion}
        position={[0, -0.04, 0.58]}
        scale={0.90}
        lipColor="#422006"
      />
    </group>
  );
};
