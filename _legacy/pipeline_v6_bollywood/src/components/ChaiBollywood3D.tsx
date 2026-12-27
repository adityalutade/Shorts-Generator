import React, { useCallback, useEffect } from 'react';
import * as THREE from 'three';
import type { Emotion, MouthParams } from '../../../src/types';
import { clamp } from '../../../src/utils';
import { SculptedMouth3D } from './SculptedMouth3D';
import { useBlenderCastGlb } from './useBlenderCastGlb';

export type ChaiPoseV6 = 'swagger' | 'slide_shades' | 'rope_lean' | 'shock_drop' | 'watch_shrug';

interface Props {
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
  time: number;
  emotion: Emotion;
  mouthParams: MouthParams;
  isSpeaking: boolean;
  blink: number;
  pose?: ChaiPoseV6;
  shadesDrop?: number;
}

export const ChaiBollywood3D: React.FC<Props> = ({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  time,
  emotion,
  mouthParams,
  isSpeaking,
  blink,
  pose = 'swagger',
  shadesDrop = 0,
}) => {
  const configure = useCallback((root: THREE.Object3D) => {
    const chaiRoot = root.getObjectByName('Chai_Root');
    if (chaiRoot) chaiRoot.rotation.set(0, 0, 0);

    // Hide static baked mouth so live Rhubarb lip-sync drives SculptedMouth3D
    for (const nm of ['Chai_SmileCavity', 'Chai_SmileTeeth']) {
      const m = root.getObjectByName(nm);
      if (m) m.visible = false;
    }

    // Optimize transparent materials for fast, crisp ANGLE WebGL rendering
    root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const mat of mats) {
          if (mat instanceof THREE.MeshPhysicalMaterial || mat instanceof THREE.MeshStandardMaterial) {
            if (mat.name.startsWith('Chai_Glass')) {
              mat.transparent = true;
              mat.opacity = 0.28;
              mat.roughness = 0.08;
              mat.metalness = 0.06;
              mat.depthWrite = false;
              if ('transmission' in mat) mat.transmission = 0;
              mesh.castShadow = false;
            } else if (mat.name.startsWith('Chai_Lens')) {
              mat.transparent = true;
              mat.opacity = 0.88;
              mat.roughness = 0.06;
              if ('transmission' in mat) mat.transmission = 0;
            } else if (mat.name.startsWith('Chai_SteamSoft')) {
              mat.transparent = true;
              mat.opacity = 0.20;
              mat.depthWrite = false;
              mesh.castShadow = false;
            } else if (mat.name.startsWith('Chai_Tea')) {
              mat.color.set('#9e4714');
              mat.roughness = 0.22;
            } else if (mat.name.startsWith('Chai_Skin')) {
              mat.color.set('#b86832');
              mat.roughness = 0.36;
            } else if (mat.name.startsWith('Chai_Wayfarer')) {
              mat.color.set('#0b0f17');
            }
          }
        }
      }
    });
  }, []);

  const model = useBlenderCastGlb('models/chai.glb', configure);

  const speakBounce = isSpeaking ? Math.sin(time * 13) * 0.022 : 0;
  const idleBob = Math.sin(time * 3.1) * 0.026;
  const swaggerTilt = pose === 'swagger' ? Math.sin(time * 2.4) * 0.05 : pose === 'rope_lean' ? -0.05 : 0;

  const autoDrop =
    pose === 'slide_shades' ? 0.05 + 0.015 * Math.sin(time * 4) : pose === 'shock_drop' ? 0.16 : 0;
  const dropY = clamp(Math.max(shadesDrop, autoDrop), 0, 0.18);
  const eyeOpen = Math.max(0.10, 1 - blink * 0.92);

  useEffect(() => {
    if (!model) return;
    const shades = model.getObjectByName('Chai_ShadesGrp');
    if (shades) {
      shades.position.y = 0.61 - dropY;
      shades.rotation.x = dropY * 0.45;
    }
    const steam1 = model.getObjectByName('Chai_Steam1');
    const steam2 = model.getObjectByName('Chai_Steam2');
    if (steam1) steam1.position.y = Math.sin(time * 2.2) * 0.03;
    if (steam2) steam2.position.y = Math.cos(time * 2.5) * 0.03;
  }, [model, dropY, time]);

  return (
    <group position={position} rotation={[rotation[0], rotation[1], rotation[2] + swaggerTilt]} scale={scale}>
      <group position={[0, idleBob + speakBounce, 0]}>
        {model && <primitive object={model} />}

        {/* Expressive Eyes visible above dropped shades on slide_shades / shock_drop */}
        {dropY > 0.03 &&
          [-0.17, 0.17].map((ex, i) => (
            <group key={i} position={[ex, 0.64, 0.50]} scale={[1, eyeOpen, 0.6]}>
              <mesh>
                <sphereGeometry args={[0.092, 14, 14]} />
                <meshStandardMaterial color="#ffffff" roughness={0.14} />
              </mesh>
              {blink < 0.7 && (
                <>
                  <mesh position={[0, 0, 0.078]}>
                    <sphereGeometry args={[0.048, 12, 12]} />
                    <meshStandardMaterial color="#1c1917" roughness={0.14} />
                  </mesh>
                  <mesh position={[0.016, 0.022, 0.112]}>
                    <sphereGeometry args={[0.015, 8, 8]} />
                    <meshBasicMaterial color="#ffffff" />
                  </mesh>
                </>
              )}
            </group>
          ))}

        {/* Live Rhubarb Lip-Synced Pixar Smile */}
        <SculptedMouth3D
          params={mouthParams}
          emotion={emotion}
          position={[0, 0.25, 0.54]}
          scale={1.08}
          cavityColor="#451a03"
          teethColor="#f8fafc"
          creaseColor="#612809"
          defaultGrin={true}
        />
      </group>
    </group>
  );
};
