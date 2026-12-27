import React, { useCallback, useEffect } from 'react';
import * as THREE from 'three';
import type { Emotion, MouthParams } from '../../../src/types';
import { SculptedMouth3D } from './SculptedMouth3D';
import { useBlenderCastGlb } from './useBlenderCastGlb';

export type VitCPoseV6 = 'three_point_landing' | 'spin_entry' | 'victory_flex' | 'idle_hero';

interface Props {
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
  time: number;
  emotion: Emotion;
  mouthParams: MouthParams;
  isSpeaking: boolean;
  blink: number;
  pose?: VitCPoseV6;
}

export const VitaminCBollywood3D: React.FC<Props> = ({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  time,
  emotion,
  mouthParams,
  isSpeaking,
  blink,
  pose = 'idle_hero',
}) => {
  const configure = useCallback((root: THREE.Object3D) => {
    const vitRoot = root.getObjectByName('VitC_Root');
    if (vitRoot) vitRoot.rotation.set(0, 0, 0);

    for (const nm of ['VitC_SmileCavity', 'VitC_SmileTeeth']) {
      const m = root.getObjectByName(nm);
      if (m) m.visible = false;
    }

    root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const mat of mats) {
          if (mat instanceof THREE.MeshStandardMaterial || mat instanceof THREE.MeshPhysicalMaterial) {
            if (mat.name.startsWith('VitC_Lemon')) {
              mat.color.set('#e59b05');
              mat.roughness = 0.38;
            } else if (mat.name.startsWith('VitC_Cape') || mat.name.startsWith('VitC_GloveBoot')) {
              mat.color.set('#14803c');
            }
          }
        }
      }
    });
  }, []);

  const model = useBlenderCastGlb('models/vitamin_c.glb', configure);

  const heroBounce = isSpeaking ? Math.sin(time * 14) * 0.025 : Math.sin(time * 4.2) * 0.03;
  const crouchY = pose === 'three_point_landing' ? -0.18 : 0;
  const torsoTilt = pose === 'three_point_landing' ? 0.20 : 0;
  const spinY = pose === 'spin_entry' ? time * 10.5 : 0;
  const eyeOpen = Math.max(0.10, 1 - blink * 0.92);

  useEffect(() => {
    if (!model) return;
    for (const nm of ['VitC_EyeL_grp', 'VitC_EyeR_grp']) {
      const e = model.getObjectByName(nm);
      if (e) e.scale.y = eyeOpen;
    }
    const cape = model.getObjectByName('VitC_Cape');
    if (cape) {
      cape.rotation.x = Math.sin(time * 7.5) * 0.09 + (pose === 'three_point_landing' ? 0.22 : 0);
    }
  }, [model, eyeOpen, time, pose]);

  return (
    <group position={position} rotation={[rotation[0] + torsoTilt, rotation[1] + spinY, rotation[2]]} scale={scale}>
      <group position={[0, heroBounce + crouchY, 0]}>
        {model && <primitive object={model} />}

        {/* Live Rhubarb Lip-Synced Pixar Grin */}
        <SculptedMouth3D
          params={mouthParams}
          emotion={emotion}
          position={[0, 0.035, 0.525]}
          scale={1.06}
          cavityColor="#7c2d12"
          teethColor="#f8fafc"
          creaseColor="#b45309"
          defaultGrin={true}
        />
      </group>
    </group>
  );
};
