import React, { useCallback, useEffect } from 'react';
import * as THREE from 'three';
import type { Emotion, MouthParams } from '../../../src/types';
import { SculptedMouth3D } from './SculptedMouth3D';
import { useBlenderCastGlb } from './useBlenderCastGlb';

export type RbcPoseV6 = 'clipboard_scratch' | 'tap_foot' | 'cheer_catch' | 'idle_clueless';

interface Props {
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
  time: number;
  emotion: Emotion;
  mouthParams: MouthParams;
  isSpeaking: boolean;
  blink: number;
  pose?: RbcPoseV6;
}

export const RbcBollywood3D: React.FC<Props> = ({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  time,
  emotion,
  mouthParams,
  isSpeaking,
  blink,
  pose = 'clipboard_scratch',
}) => {
  const configure = useCallback((root: THREE.Object3D) => {
    const rbcRoot = root.getObjectByName('Rbc_Root');
    if (rbcRoot) rbcRoot.rotation.set(0, 0, 0);

    for (const nm of ['Rbc_MouthPocket', 'Rbc_MouthTeethInner', 'Rbc_MouthTongueInner']) {
      const m = root.getObjectByName(nm);
      if (m) m.visible = false;
    }

    root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const mat of mats) {
          if (mat instanceof THREE.MeshStandardMaterial || mat instanceof THREE.MeshPhysicalMaterial) {
            if (mat.name.startsWith('Rbc_Membrane')) {
              mat.color.set('#b81818');
              mat.roughness = 0.34;
            }
          }
        }
      }
    });
  }, []);

  const model = useBlenderCastGlb('models/rbc.glb', configure);

  const bob = isSpeaking ? Math.sin(time * 13) * 0.022 : Math.sin(time * 3.0) * 0.026;
  const footTap = pose === 'tap_foot' || pose === 'clipboard_scratch' ? Math.abs(Math.sin(time * 9)) * 0.08 : 0;
  const headScratch = pose === 'clipboard_scratch' ? Math.sin(time * 6) * 0.035 : 0;
  const eyeOpen = Math.max(0.10, 1 - blink * 0.92);

  useEffect(() => {
    if (!model) return;
    for (const nm of ['Rbc_EyeL_grp', 'Rbc_EyeR_grp']) {
      const e = model.getObjectByName(nm);
      if (e) e.scale.y = eyeOpen;
    }
    const scratchArm = model.getObjectByName('Rbc_ArmScratch');
    const scratchHand = model.getObjectByName('Rbc_ScratchHand_hand_grp');
    if (scratchArm) scratchArm.rotation.z = headScratch;
    if (scratchHand) scratchHand.position.y = 0.62 + headScratch * 0.25;

    const legR = model.getObjectByName('Rbc_Leg_1');
    const shoeR = model.getObjectByName('Rbc_Shoe_1');
    if (legR) legR.rotation.x = -footTap;
    if (shoeR) shoeR.rotation.x = -footTap;
  }, [model, eyeOpen, headScratch, footTap]);

  return (
    <group position={position} rotation={rotation} scale={scale}>
      <group position={[0, bob, 0]}>
        {model && <primitive object={model} />}

        {/* Live Rhubarb Lip-Synced Embedded Mouth */}
        <SculptedMouth3D
          params={mouthParams}
          emotion={emotion}
          position={[0, -0.055, 0.145]}
          scale={0.86}
          cavityColor="#450a0a"
          teethColor="#f8fafc"
          creaseColor="#7f1d1d"
          defaultGrin={pose === 'cheer_catch'}
        />
      </group>
    </group>
  );
};
