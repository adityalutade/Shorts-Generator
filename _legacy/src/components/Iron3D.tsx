import React, {useMemo} from 'react';
import * as THREE from 'three';
import {IRON_SPEC} from '../characters/bible';
import {Emotion, MouthParams} from '../types';
import {getBlinkFactor} from '../utils';
import {Mouth3D} from './Mouth3D';

export type IronPose = 'walk' | 'idle' | 'panic' | 'flex' | 'jog';

interface Iron3DProps {
  t: number;
  position: [number, number, number];
  rotationY?: number;
  scale?: number;
  pose: IronPose;
  emotion: Emotion;
  mouth: MouthParams;
  hasBriefcase?: boolean;
  ropeWrap?: number;
  squashY?: number;
}

function makeOxygenTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 14;
  ctx.strokeRect(14, 14, 484, 228);
  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 88px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('OXYGEN', 256, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

function makeTube(pts: [number, number, number][], radius: number): THREE.TubeGeometry {
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 16, radius, 12, false);
}

/**
 * 3D Metallic Crimson/Steel CAPSULE Superhero driven exclusively by src/characters/bible.ts
 */
export const Iron3D: React.FC<Iron3DProps> = ({
  t,
  position,
  rotationY = 0,
  scale = 1,
  pose,
  emotion,
  mouth,
  hasBriefcase = true,
  ropeWrap = 0,
  squashY = 1,
}) => {
  const G = IRON_SPEC.geometry;
  const M = IRON_SPEC.materials;
  const blink = getBlinkFactor(t, 202);
  const cycle = t * (pose === 'jog' ? 12.0 : pose === 'walk' ? 8.5 : 4.5);
  const bob =
    pose === 'walk' || pose === 'jog'
      ? Math.abs(Math.sin(cycle)) * 0.14
      : pose === 'panic'
        ? Math.abs(Math.sin(t * 16)) * 0.10
        : Math.sin(t * 4.2) * 0.04;

  const oxygenTex = useMemo(() => makeOxygenTexture(), []);

  const capeGeo = useMemo(() => {
    const geo = new THREE.PlaneGeometry(G.capeWidth, G.capeHeight, 16, 20);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const halfH = G.capeHeight * 0.5;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const hang = (halfH - vy) / G.capeHeight;
      const flare = 1.0 + hang * 0.35;
      const waveZ = -hang * 0.42 + Math.sin(t * 5.8 - hang * 4.2 + vx * 1.4) * (0.18 * hang);
      pos.setX(i, vx * flare);
      pos.setZ(i, waveZ);
    }
    geo.computeVertexNormals();
    return geo;
  }, [G.capeHeight, G.capeWidth, t]);

  const leftArmGeo = useMemo(() => {
    if (pose === 'flex') return makeTube([[-0.56, 0.25, 0], [-1.02, 0.20, 0.18], [-0.88, 0.80, 0.32]], G.flexArmRadius);
    if (pose === 'panic') {
      const fl = Math.sin(t * 18) * 0.18;
      return makeTube([[-0.56, 0.24, 0], [-0.95, 0.56 + fl, 0.22], [-0.84, 0.98 - fl, 0.25]], G.armRadius);
    }
    const sw = pose === 'walk' || pose === 'jog' ? Math.sin(cycle) * 0.32 : 0;
    return makeTube([[-0.56, 0.22, 0], [-0.76, -0.14, sw], [-0.66, -0.50, sw * 1.4]], G.armRadius);
  }, [G.armRadius, G.flexArmRadius, pose, t, cycle]);

  const rightArmGeo = useMemo(() => {
    if (pose === 'flex') return makeTube([[0.56, 0.25, 0], [1.02, 0.20, 0.18], [0.88, 0.80, 0.32]], G.flexArmRadius);
    if (pose === 'panic') {
      const fl = Math.sin(t * 18 + 1.5) * 0.18;
      return makeTube([[0.56, 0.24, 0], [0.95, 0.56 + fl, 0.22], [0.84, 0.98 - fl, 0.25]], G.armRadius);
    }
    const sw = pose === 'walk' || pose === 'jog' ? -Math.sin(cycle) * 0.32 : 0;
    return makeTube([[0.56, 0.22, 0], [0.78, -0.14, sw], [0.68, -0.48, sw * 1.3]], G.armRadius);
  }, [G.armRadius, G.flexArmRadius, pose, t, cycle]);

  const legAngL = pose === 'walk' || pose === 'jog' ? Math.sin(cycle) * 0.52 : pose === 'panic' ? Math.sin(t * 20) * 0.24 : 0;
  const legAngR = pose === 'walk' || pose === 'jog' ? -Math.sin(cycle) * 0.52 : pose === 'panic' ? -Math.sin(t * 20) * 0.24 : 0;

  return (
    <group
      position={[position[0], position[1] + bob, position[2]]}
      rotation={[0, rotationY, pose === 'panic' ? Math.sin(t * 14) * 0.12 : 0]}
      scale={[scale * (1 / Math.sqrt(squashY)), scale * squashY, scale * (1 / Math.sqrt(squashY))]}
    >
      {/* Flowing 3D red cape */}
      <mesh geometry={capeGeo} position={G.capeOffset as [number, number, number]} castShadow receiveShadow>
        <meshStandardMaterial color={M.capeColor} emissive={M.capeEmissive} emissiveIntensity={0.22} roughness={0.55} side={THREE.DoubleSide} />
      </mesh>

      {/* Legs + metallic steel boots */}
      {[
        {x: -G.legOffsetX, ang: legAngL},
        {x: G.legOffsetX, ang: legAngR},
      ].map((leg, i) => (
        <group key={i} position={[leg.x, G.legOffsetY, 0]} rotation={[leg.ang, 0, 0]}>
          <mesh position={[0, -0.28, 0]} castShadow>
            <capsuleGeometry args={[G.legRadius, G.legLength, 10, 16]} />
            <meshStandardMaterial color={M.legColor} metalness={0.78} roughness={0.26} />
          </mesh>
          <mesh position={[0, -0.60, 0.12]} scale={[1.1, 0.65, 1.55]} castShadow>
            <sphereGeometry args={[0.145, 16, 12]} />
            <meshStandardMaterial color={M.bootColor} metalness={0.75} roughness={0.25} />
          </mesh>
        </group>
      ))}

      {/* Chamfered Dark Crimson-Metallic CAPSULE Superhero Body */}
      <mesh castShadow receiveShadow>
        <capsuleGeometry args={[G.torsoRadius, G.torsoLength, 18, 32]} />
        <meshStandardMaterial
          color={M.torsoColor}
          emissive={M.torsoEmissive}
          emissiveIntensity={M.torsoEmissiveIntensity}
          metalness={M.torsoMetalness}
          roughness={M.torsoRoughness}
        />
      </mesh>

      {/* Brushed steel waist belt & gold buckle */}
      <mesh position={[0, G.beltOffsetY, 0]}>
        <cylinderGeometry args={[G.beltRadiusTop, G.beltRadiusBottom, G.beltHeight, 32]} />
        <meshStandardMaterial color={M.steelColor} metalness={M.steelMetalness} roughness={M.steelRoughness} />
      </mesh>
      <mesh position={[0, G.beltOffsetY, 0.54]}>
        <boxGeometry args={[0.26, 0.18, 0.12]} />
        <meshStandardMaterial color={M.buckleColor} emissive={M.buckleEmissive} emissiveIntensity={0.4} metalness={0.8} roughness={0.2} />
      </mesh>

      {/* Glowing cyan arc core emblem on chest */}
      <mesh position={G.coreOffset as [number, number, number]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[G.coreRadius, G.coreRadius, 0.06, 24]} />
        <meshStandardMaterial color={M.coreColor} emissive={M.coreEmissive} emissiveIntensity={M.coreEmissiveIntensity} roughness={0.1} />
      </mesh>

      {/* Steel shoulder pauldrons */}
      {[-G.pauldronOffset[0], G.pauldronOffset[0]].map((sx, i) => (
        <mesh key={i} position={[sx, G.pauldronOffset[1], G.pauldronOffset[2]]} scale={[1.05, 0.85, 1.0]} castShadow>
          <sphereGeometry args={[G.pauldronRadius, 18, 14]} />
          <meshStandardMaterial color={M.pauldronColor} metalness={0.82} roughness={0.22} />
        </mesh>
      ))}

      {/* Arms */}
      <mesh geometry={leftArmGeo} castShadow>
        <meshStandardMaterial color={M.armColor} metalness={0.75} roughness={0.26} />
      </mesh>
      <mesh geometry={rightArmGeo} castShadow>
        <meshStandardMaterial color={M.armColor} metalness={0.75} roughness={0.26} />
      </mesh>

      {/* Glowing "OXYGEN" 3D Briefcase */}
      {hasBriefcase && pose !== 'flex' && pose !== 'panic' && (
        <group
          position={[
            G.briefcaseOffset[0],
            G.briefcaseOffset[1],
            pose === 'walk' || pose === 'jog' ? -Math.sin(cycle) * 0.40 : G.briefcaseOffset[2],
          ]}
        >
          <mesh castShadow>
            <boxGeometry args={G.briefcaseSize as [number, number, number]} />
            <meshStandardMaterial color="#1e293b" metalness={0.65} roughness={0.28} />
          </mesh>
          <mesh position={[0, 0, 0.105]}>
            <planeGeometry args={[0.56, 0.32]} />
            <meshStandardMaterial map={oxygenTex} emissive={M.coreColor} emissiveMap={oxygenTex} emissiveIntensity={0.65} />
          </mesh>
          <mesh position={[0, 0.26, 0]}>
            <torusGeometry args={[0.10, 0.025, 10, 18, Math.PI]} />
            <meshStandardMaterial color={M.coreColor} emissive={M.coreEmissive} emissiveIntensity={0.9} metalness={0.8} roughness={0.2} />
          </mesh>
        </group>
      )}

      {/* Expressive 3D Eyes & Furrowed Brows */}
      {[-G.eyeOffset[0], G.eyeOffset[0]].map((ex, i) => (
        <group key={i} position={[ex, G.eyeOffset[1], G.eyeOffset[2]]}>
          <mesh scale={[1, Math.max(0.12, (emotion === 'panicked' ? 1.24 : 1.0) * (1 - blink * 0.92)), 0.55]}>
            <sphereGeometry args={[G.eyeRadius, 16, 12]} />
            <meshStandardMaterial color={M.eyeColor} emissive={M.eyeEmissive} emissiveIntensity={0.28} roughness={0.14} />
          </mesh>
          {blink < 0.7 && (
            <mesh position={[0, 0, 0.056]}>
              <sphereGeometry args={[emotion === 'panicked' ? 0.042 : G.pupilRadius, 12, 10]} />
              <meshStandardMaterial color={M.pupilColor} roughness={0.12} />
            </mesh>
          )}
        </group>
      ))}
      <mesh
        position={[-G.browOffset[0], G.browOffset[1] + (emotion === 'panicked' ? 0.06 : 0), G.browOffset[2]]}
        rotation={[0, 0, emotion === 'annoyed' ? -0.42 : emotion === 'panicked' ? 0.36 : -0.14]}
      >
        <capsuleGeometry args={[G.browRadius, G.browLength, 6, 12]} />
        <meshStandardMaterial color={M.browColor} metalness={0.8} roughness={0.25} />
      </mesh>
      <mesh
        position={[G.browOffset[0], G.browOffset[1] + (emotion === 'panicked' ? 0.06 : 0), G.browOffset[2]]}
        rotation={[0, 0, emotion === 'annoyed' ? 0.42 : emotion === 'panicked' ? -0.36 : 0.14]}
      >
        <capsuleGeometry args={[G.browRadius, G.browLength, 6, 12]} />
        <meshStandardMaterial color={M.browColor} metalness={0.8} roughness={0.25} />
      </mesh>

      {/* Real 3D Rhubarb Lip-Sync Mouth */}
      <Mouth3D
        params={mouth}
        emotion={emotion}
        position={[G.mouthOffset[0], G.mouthOffset[1], G.mouthOffset[2]]}
        scale={G.mouthScale}
        lipColor={M.lipColor}
      />

      {/* Animated pulsing Tannins energy rings (brief wrap/pulse rather than static cage) */}
      {ropeWrap > 0.05 && (
        <group>
          {[-0.36, -0.10].map((ry, i) => {
            const pulse = 1 + Math.sin(t * 11 + i * 1.4) * 0.045;
            const alpha = Math.min(1, ropeWrap);
            return ropeWrap > i * 0.35 ? (
              <mesh
                key={i}
                position={[0, ry, 0]}
                rotation={[Math.PI / 2 + Math.sin(t * 10 + i) * 0.10, 0.12 * (i === 0 ? 1 : -1), 0]}
                scale={[pulse, pulse, pulse]}
              >
                <torusGeometry args={[G.ropeRadius, G.ropeTube * (0.7 + 0.3 * alpha), 12, 32]} />
                <meshStandardMaterial
                  color={M.ropeColor}
                  emissive={M.ropeEmissive}
                  emissiveIntensity={0.9 + alpha * 0.8}
                  transparent
                  opacity={alpha * 0.92}
                  roughness={0.32}
                />
              </mesh>
            ) : null;
          })}
        </group>
      )}
    </group>
  );
};
