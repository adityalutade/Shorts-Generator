import React, { useCallback, useEffect, useMemo } from 'react';
import * as THREE from 'three';
import type { Emotion, MouthParams } from '../../../src/types';
import { IRON_V6 } from '../../characters/bible_v6';
import { SculptedMouth3D } from './SculptedMouth3D';
import { useBlenderCastGlb } from './useBlenderCastGlb';

export type IronPoseV6 = 'push_crate' | 'boing_bounce' | 'glare_annoyed' | 'sprint_toss' | 'relax_nod';

interface Props {
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
  time: number;
  emotion: Emotion;
  mouthParams: MouthParams;
  isSpeaking: boolean;
  blink: number;
  pose?: IronPoseV6;
  withCrate?: boolean;
}

const VT = IRON_V6.visual_tokens;

function makeOxygenCrateTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 16;
  ctx.strokeRect(14, 14, 484, 228);
  ctx.fillStyle = '#38bdf8';
  ctx.font = '900 84px Montserrat, Arial Black, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('OXYGEN', 256, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

export const IronBollywood3D: React.FC<Props> = ({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  time,
  emotion,
  mouthParams,
  isSpeaking,
  blink,
  pose = 'push_crate',
  withCrate = false,
}) => {
  const crateTex = useMemo(() => makeOxygenCrateTexture(), []);

  const configure = useCallback((root: THREE.Object3D) => {
    const ironRoot = root.getObjectByName('Iron_Root');
    if (ironRoot) ironRoot.rotation.set(0, 0, 0);

    const frown = root.getObjectByName('Iron_Frown');
    if (frown) frown.visible = false;
  }, []);

  const model = useBlenderCastGlb('models/iron.glb', configure);

  const speakBob = isSpeaking ? Math.sin(time * 14) * 0.022 : 0;
  const struggleBob = pose === 'push_crate' ? Math.abs(Math.sin(time * 7.5)) * 0.035 : Math.sin(time * 2.8) * 0.02;
  const leanForward = pose === 'push_crate' ? 0.12 : pose === 'sprint_toss' ? 0.10 : pose === 'boing_bounce' ? -0.14 : 0;
  const eyeOpen = Math.max(0.10, 1 - blink * 0.92);

  useEffect(() => {
    if (!model) return;
    for (const nm of ['Iron_Eye_-1_grp', 'Iron_Eye_1_grp']) {
      const e = model.getObjectByName(nm);
      if (e) e.scale.y = eyeOpen;
    }

    const armL = model.getObjectByName('Iron_Arm_-1');
    const armR = model.getObjectByName('Iron_Arm_1');
    const armRotX =
      pose === 'push_crate' ? -0.88 : pose === 'sprint_toss' ? -0.75 : pose === 'boing_bounce' ? -0.3 : 0;
    const armRotZ = pose === 'boing_bounce' ? 0.45 : pose === 'relax_nod' ? 0.08 : 0.02;
    if (armL) armL.rotation.set(armRotX, 0, -armRotZ);
    if (armR) armR.rotation.set(armRotX, 0, armRotZ);

    const cape = model.getObjectByName('Iron_Cape');
    if (cape) cape.rotation.x = Math.sin(time * 5.2) * 0.08;
  }, [model, eyeOpen, pose, time]);

  return (
    <group position={position} rotation={[rotation[0] + leanForward, rotation[1], rotation[2]]} scale={scale}>
      <group position={[0, struggleBob + speakBob, 0]}>
        {model && <primitive object={model} />}

        {/* Live Rhubarb Lip-Synced Mouth */}
        <SculptedMouth3D
          params={mouthParams}
          emotion={emotion}
          position={[0, 0.36, 0.485]}
          scale={0.88}
          cavityColor="#1e1b18"
          teethColor="#f8fafc"
          creaseColor="#334155"
          defaultGrin={emotion === 'happy' || emotion === 'heroic'}
        />

        {/* Glowing OXYGEN Crate pushed toward Absorption Gate */}
        {withCrate && (
          <group position={[0, -0.32, 0.88]} scale={0.74}>
            <mesh>
              <boxGeometry args={[0.88, 0.56, 0.54]} />
              <meshStandardMaterial
                color="#0ea5e9"
                emissive={VT.crateAccentColor}
                emissiveIntensity={0.35 + Math.sin(time * 5) * 0.1}
                roughness={0.32}
                metalness={0.42}
              />
            </mesh>
            <mesh position={[0, 0, 0.275]}>
              <planeGeometry args={[0.82, 0.44]} />
              <meshBasicMaterial map={crateTex} />
            </mesh>
            <mesh position={[0.445, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
              <planeGeometry args={[0.48, 0.44]} />
              <meshBasicMaterial map={crateTex} />
            </mesh>
          </group>
        )}
      </group>
    </group>
  );
};
