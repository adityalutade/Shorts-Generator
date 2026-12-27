import React, { useMemo } from 'react';
import { ThreeCanvas } from '@remotion/three';
import { useThree, useFrame } from '@react-three/fiber';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import * as THREE from 'three';
import {
  clamp,
  easeInOutCubic,
  easeOutBack,
  easeOutCubic,
  getBlinkFactor,
  getMouthParams,
  lerp,
  shakeOffset,
  smoothstep,
} from '../../../src/utils';
import type { Emotion, MouthCue } from '../../../src/types';
import { ChaiBollywood3D, type ChaiPoseV6 } from '../components/ChaiBollywood3D';
import { IronBollywood3D, type IronPoseV6 } from '../components/IronBollywood3D';
import { VitaminCBollywood3D, type VitCPoseV6 } from '../components/VitaminCBollywood3D';
import { RbcBollywood3D, type RbcPoseV6 } from '../components/RbcBollywood3D';
import { StudioEnv3D } from '../components/StudioEnv3D';
import {
  ClockPayoff3D,
  IntakeKulhadCutaway3D,
  SharedAbsorptionGateHighway3D,
} from '../components/BollywoodStages3D';
import { OverlaysBollywood } from '../OverlaysBollywood';
import timelineRaw from '../timeline.json';
import rhChai from '../rhubarb_chai.json';
import rhIron from '../rhubarb_iron.json';
import rhVitC from '../rhubarb_vitamin_c.json';
import rhRbc from '../rhubarb_rbc.json';
import type { TimelineDataBollywood } from '../typesBollywood';

const timeline = timelineRaw as TimelineDataBollywood;
const cuesChai = (rhChai as { mouthCues: MouthCue[] }).mouthCues;
const cuesIron = (rhIron as { mouthCues: MouthCue[] }).mouthCues;
const cuesVitC = (rhVitC as { mouthCues: MouthCue[] }).mouthCues;
const cuesRbc = (rhRbc as { mouthCues: MouthCue[] }).mouthCues;

const CameraRig: React.FC<{
  pos: [number, number, number];
  target: [number, number, number];
}> = ({ pos, target }) => {
  const { camera } = useThree();
  useFrame(() => {
    camera.position.set(pos[0], pos[1], pos[2]);
    camera.lookAt(target[0], target[1], target[2]);
  });
  return null;
};

const SceneContent: React.FC<{ time: number }> = ({ time }) => {
  const beatMap = useMemo(() => {
    const map: Record<string, { start: number; end: number }> = {};
    for (const b of timeline.beats) {
      map[b.scene_id] = { start: b.start, end: b.end };
    }
    return map;
  }, []);

  const b1 = beatMap.scene_01 ?? { start: 0, end: 5 };
  const b2 = beatMap.scene_02 ?? { start: 5, end: 14 };
  const bTr = beatMap.transition_02_03 ?? { start: 14, end: 15 };
  const b3 = beatMap.scene_03 ?? { start: 15, end: 23 };
  const b4 = beatMap.scene_04 ?? { start: 23, end: 33 };
  const b5 = beatMap.scene_05 ?? { start: 33, end: 45 };

  const activeSpeaker = timeline.speaker_windows.find(
    (w) => time >= w.start && time <= w.end,
  )?.char;

  const chaiMouth = useMemo(
    () => getMouthParams(cuesChai, time, activeSpeaker === 'chai'),
    [time, activeSpeaker],
  );
  const ironMouth = useMemo(
    () => getMouthParams(cuesIron, time, activeSpeaker === 'iron'),
    [time, activeSpeaker],
  );
  const vitCMouth = useMemo(
    () => getMouthParams(cuesVitC, time, activeSpeaker === 'vitamin_c'),
    [time, activeSpeaker],
  );
  const rbcMouth = useMemo(
    () => getMouthParams(cuesRbc, time, activeSpeaker === 'rbc'),
    [time, activeSpeaker],
  );

  const inS1 = time < b2.start;
  const inS2 = time >= b2.start && time < bTr.start;
  const inTr = time >= bTr.start && time < b3.start;
  const inS3 = time >= b3.start && time < b4.start;
  const inS4 = time >= b4.start && time < b5.start;
  const inS5 = time >= b5.start;

  const inGateCorridor = inS2 || inTr || inS3 || inS4;

  // Key impact timestamps
  const s2Dur = Math.max(0.1, b2.end - b2.start);
  const boingTime = b2.start + s2Dur * 0.36;
  const s4Dur = Math.max(0.1, b4.end - b4.start);
  const vitCLandingTime = b4.start + s4Dur * 0.16;

  const boingShake = shakeOffset(time, boingTime, 0.14, 7.5, 0.25);
  const landingShake = shakeOffset(time, vitCLandingTime, 0.20, 6.5, 0.30);

  // Camera Rig Calculation
  let camPos: [number, number, number] = [0, 0.5, 6.0];
  let camTarget: [number, number, number] = [0, 0.0, 0];

  if (inS1) {
    const p = clamp((time - b1.start) / Math.max(0.1, b1.end - b1.start), 0, 1);
    const dive = easeInOutCubic(p);
    camPos = [lerp(0.20, 0.10, dive), lerp(0.45, -0.05, dive), lerp(6.4, 4.75, dive)];
    camTarget = [lerp(-0.1, 0.05, dive), lerp(-0.3, -0.25, dive), lerp(0.1, -0.8, dive)];
  } else if (inS2) {
    const p = clamp((time - b2.start) / s2Dur, 0, 1);
    const pan = smoothstep(0.0, 0.9, p);
    camPos = [
      lerp(0.32, -0.12, pan) + boingShake[0],
      lerp(0.65, 0.52, pan) + boingShake[1],
      lerp(6.95, 6.25, pan),
    ];
    camTarget = [lerp(0.02, -0.02, pan), 0.12, lerp(0.0, -1.0, pan)];
  } else if (inTr) {
    // Seamless Z-axis fly-through ABSORPTION GATE tunnel into Bloodstream Highway
    const p = easeInOutCubic(clamp((time - bTr.start) / Math.max(0.1, bTr.end - bTr.start), 0, 1));
    camPos = [lerp(-0.12, 0.12, p), lerp(0.52, 0.58, p), lerp(6.25, -6.5, p)];
    camTarget = [lerp(-0.02, 0.0, p), lerp(0.12, -0.05, p), lerp(-1.0, -14.0, p)];
  } else if (inS3) {
    const p = clamp((time - b3.start) / Math.max(0.1, b3.end - b3.start), 0, 1);
    camPos = [lerp(0.16, -0.16, smoothstep(0, 1, p)), 0.58, lerp(-6.5, -6.9, p)];
    camTarget = [0.0, -0.10, -13.8];
  } else if (inS4) {
    const p = clamp((time - b4.start) / s4Dur, 0, 1);
    const orbit = smoothstep(0.15, 0.95, p);
    camPos = [
      lerp(0.20, -0.10, orbit) + landingShake[0],
      lerp(0.75, 0.58, orbit) + landingShake[1],
      lerp(7.45, 7.05, orbit),
    ];
    camTarget = [0, 0.10, lerp(-0.2, -1.0, orbit)];
  } else {
    const p = clamp((time - b5.start) / Math.max(0.1, b5.end - b5.start), 0, 1);
    const pull = easeOutCubic(p);
    camPos = [lerp(0.0, 0.10, pull), lerp(0.45, 0.52, pull), lerp(6.6, 7.25, pull)];
    camTarget = [0, 0.18, -0.1];
  }

  // Scene-specific character props
  let chaiPos: [number, number, number] = [-1.0, -0.3, 0];
  let chaiRot: [number, number, number] = [0, 0.22, 0];
  let chaiPose: ChaiPoseV6 = 'swagger';
  let chaiEmo: Emotion = 'cocky';

  let ironPos: [number, number, number] = [1.0, -0.3, 0];
  let ironRot: [number, number, number] = [0, -0.22, 0];
  let ironPose: IronPoseV6 = 'push_crate';
  let ironEmo: Emotion = 'annoyed';
  let ironWithCrate = false;

  if (inS1) {
    const p = clamp((time - b1.start) / Math.max(0.1, b1.end - b1.start), 0, 1);
    chaiPos = [lerp(-0.95, -0.42, easeOutCubic(p)), -0.42, 0.85];
    chaiRot = [0, 0.22, 0];
    chaiPose = 'slide_shades';
    chaiEmo = 'cocky';
  } else if (inS2) {
    const p = clamp((time - b2.start) / s2Dur, 0, 1);
    const pushT = smoothstep(0.0, 0.35, p);
    const bounceT = smoothstep(0.35, 0.56, p);
    const ironZ = time < boingTime ? lerp(1.45, -0.45, pushT) : lerp(-0.45, 0.65, easeOutBack(bounceT));
    ironPos = [0.92, -0.24, ironZ];
    ironRot = [0, -0.22, 0];
    ironWithCrate = true;
    ironPose = time < boingTime ? 'push_crate' : time < boingTime + 0.9 ? 'boing_bounce' : 'glare_annoyed';
    ironEmo = time < boingTime ? 'annoyed' : 'panicked';

    chaiPos = [lerp(-1.55, -0.98, easeOutCubic(clamp(p * 2.4, 0, 1))), -0.22, -0.65];
    chaiRot = [0, 0.32, 0];
    chaiPose = activeSpeaker === 'chai' ? 'slide_shades' : 'rope_lean';
    chaiEmo = 'cocky';
  } else if (inTr || inS3) {
    chaiPos = [-1.14, -0.22, -13.6];
    chaiRot = [0, 0.30, 0];
    chaiPose = activeSpeaker === 'chai' ? 'watch_shrug' : 'swagger';
    chaiEmo = 'cocky';
  } else if (inS4) {
    const p = clamp((time - b4.start) / s4Dur, 0, 1);
    chaiPos = [lerp(-1.00, -1.14, smoothstep(0.14, 0.35, p)), -0.22, lerp(-0.65, -0.05, smoothstep(0.14, 0.35, p))];
    chaiRot = [0, 0.35, 0];
    chaiPose = time >= vitCLandingTime ? 'shock_drop' : 'rope_lean';
    chaiEmo = time >= vitCLandingTime ? 'shock' : 'cocky';

    const dash = smoothstep(0.32, 0.85, p);
    ironPos = [lerp(1.22, 0.35, dash), -0.24, lerp(0.55, -3.4, dash)];
    ironRot = [0, lerp(-0.22, 0.05, dash), 0];
    ironPose = dash > 0.05 ? 'sprint_toss' : 'glare_annoyed';
    ironEmo = dash > 0.1 ? 'heroic' : 'annoyed';
    ironWithCrate = dash < 0.72;
  } else if (inS5) {
    chaiPos = [-0.90, -0.32, 0.25];
    chaiRot = [0, 0.24, 0];
    chaiPose = 'watch_shrug';
    chaiEmo = 'happy';

    ironPos = [0.90, -0.34, 0.25];
    ironRot = [0, -0.24, 0];
    ironPose = 'relax_nod';
    ironEmo = 'happy';
    ironWithCrate = false;
  }

  // Vitamin C entrance in Scene 4
  const vitCProgress = inS4 ? clamp((time - b4.start) / s4Dur, 0, 1) : 0;
  const landFrac = clamp((vitCLandingTime - b4.start) / s4Dur, 0.05, 0.5);
  const vitCPos: [number, number, number] =
    vitCProgress < landFrac
      ? [-0.10, lerp(4.8, -0.18, easeOutCubic(vitCProgress / landFrac)), 0.15]
      : [lerp(-0.10, -0.22, smoothstep(landFrac, 0.65, vitCProgress)), -0.18, 0.15];
  const vitCPose: VitCPoseV6 =
    vitCProgress < landFrac
      ? 'spin_entry'
      : vitCProgress < landFrac + 0.26
      ? 'three_point_landing'
      : 'victory_flex';

  const ropeBroken = time >= vitCLandingTime;
  const crateInBloodstream = inS4 && vitCProgress >= 0.55;
  const crateSlideProgress = crateInBloodstream ? smoothstep(0.55, 0.98, vitCProgress) : 0;

  // Background & lighting tone shifts dynamically for Vitamin C golden rescue and sunny finale
  const bgColor = inS1
    ? '#2b0f0a'
    : inS5
    ? '#3b1806'
    : inS4 && time >= vitCLandingTime
    ? '#421614'
    : '#2a0812';

  const rbcPose: RbcPoseV6 = inS4 && time >= vitCLandingTime ? 'cheer_catch' : 'clipboard_scratch';
  const rbcPos: [number, number, number] = inS4
    ? [1.14, -0.22, -13.8]
    : [1.14, -0.22, -13.7];

  return (
    <>
      <color attach="background" args={[bgColor]} />
      <CameraRig pos={camPos} target={camTarget} />
      <StudioEnv3D intensity={0.55} />

      {/* Warm cinematic 3-point lighting */}
      <ambientLight intensity={0.32} color="#fff7ed" />
      <directionalLight position={[4.5, 6.5, 5.5]} intensity={1.45} color="#fffbeb" />
      <directionalLight position={[-4.5, 3.0, -3.5]} intensity={0.75} color="#fb923c" />
      <pointLight
        position={[0, 2.2, inS3 || inTr ? -13.5 : 0.8]}
        intensity={inS4 && time >= vitCLandingTime ? 2.4 : 1.5}
        color={inS4 && time >= vitCLandingTime ? '#fde047' : '#fb7185'}
        distance={14}
      />

      {inS1 && (
        <>
          <IntakeKulhadCutaway3D time={time} sceneStart={b1.start} sceneEnd={b1.end} />
          <ChaiBollywood3D
            position={chaiPos}
            rotation={chaiRot}
            scale={0.95}
            time={time}
            emotion={chaiEmo}
            mouthParams={chaiMouth}
            isSpeaking={activeSpeaker === 'chai'}
            blink={getBlinkFactor(time, 0.3)}
            pose={chaiPose}
          />
        </>
      )}

      {inGateCorridor && (
        <>
          <SharedAbsorptionGateHighway3D
            time={time}
            ropeBroken={ropeBroken}
            breakTime={vitCLandingTime}
            crateInBloodstream={crateInBloodstream}
            crateSlideProgress={crateSlideProgress}
          />

          <ChaiBollywood3D
            position={chaiPos}
            rotation={chaiRot}
            scale={0.96}
            time={time}
            emotion={chaiEmo}
            mouthParams={chaiMouth}
            isSpeaking={activeSpeaker === 'chai'}
            blink={getBlinkFactor(time, 0.7)}
            pose={chaiPose}
          />

          {(inS2 || inS4) && (
            <IronBollywood3D
              position={ironPos}
              rotation={ironRot}
              scale={0.95}
              time={time}
              emotion={ironEmo}
              mouthParams={ironMouth}
              isSpeaking={activeSpeaker === 'iron'}
              blink={getBlinkFactor(time, 1.4)}
              pose={ironPose}
              withCrate={ironWithCrate}
            />
          )}

          {(inTr || inS3 || inS4) && (
            <RbcBollywood3D
              position={rbcPos}
              rotation={[0, -0.15, 0]}
              scale={1.02}
              time={time}
              emotion={inS4 && time >= vitCLandingTime ? 'happy' : 'shock'}
              mouthParams={rbcMouth}
              isSpeaking={activeSpeaker === 'rbc'}
              blink={getBlinkFactor(time, 2.1)}
              pose={rbcPose}
            />
          )}

          {inS4 && (
            <VitaminCBollywood3D
              position={vitCPos}
              rotation={[0, 0.08, 0]}
              scale={1.02}
              time={time}
              emotion="heroic"
              mouthParams={vitCMouth}
              isSpeaking={activeSpeaker === 'vitamin_c'}
              blink={getBlinkFactor(time, 2.9)}
              pose={vitCPose}
            />
          )}
        </>
      )}

      {inS5 && (
        <>
          <ClockPayoff3D time={time} sceneStart={b5.start} />
          <ChaiBollywood3D
            position={chaiPos}
            rotation={chaiRot}
            scale={0.96}
            time={time}
            emotion={chaiEmo}
            mouthParams={chaiMouth}
            isSpeaking={activeSpeaker === 'chai'}
            blink={getBlinkFactor(time, 0.5)}
            pose={chaiPose}
          />
          <IronBollywood3D
            position={ironPos}
            rotation={ironRot}
            scale={0.95}
            time={time}
            emotion={ironEmo}
            mouthParams={ironMouth}
            isSpeaking={activeSpeaker === 'iron'}
            blink={getBlinkFactor(time, 1.8)}
            pose={ironPose}
            withCrate={false}
          />
        </>
      )}
    </>
  );
};

export const ChaiVsIronBollywood3D: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const time = frame / fps;

  return (
    <AbsoluteFill style={{ backgroundColor: '#1a0709' }}>
      <ThreeCanvas
        width={width}
        height={height}
        camera={{ fov: 44, near: 0.1, far: 80, position: [0, 0.5, 5] }}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 0.86 }}
      >
        <SceneContent time={time} />
      </ThreeCanvas>
      <OverlaysBollywood />
    </AbsoluteFill>
  );
};
