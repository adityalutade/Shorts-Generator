import React, {useMemo} from 'react';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import timelineRaw from '../timeline.json';
import rhubarbChaiRaw from '../rhubarb_chai.json';
import rhubarbIronRaw from '../rhubarb_iron.json';
import rhubarbNimbuRaw from '../rhubarb_nimbu.json';
import rhubarbRbcRaw from '../rhubarb_rbc.json';
import {Chai3D} from '../../../src/components/Chai3D';
import {Iron3D} from '../../../src/components/Iron3D';
import {Nimbu3D} from '../../../src/components/Nimbu3D';
import {clamp, easeInOutCubic, easeOutBack, easeOutCubic, getMouthParams, lerp} from '../../../src/utils';
import {CharIdV6, MouthCue, TimelineDataV6} from '../typesV6';
import {AtmosphericDust3D, PolyphenolIronSim3D} from '../components/PolyphenolIronSim3D';
import {FoodSources3D} from '../components/FoodSources3D';
import {SmallIntestine3D} from '../components/SmallIntestine3D';
import {ClockScene3D} from '../components/ClockScene3D';
import {OverlaysV6} from '../OverlaysV6';

const timeline = timelineRaw as TimelineDataV6;
const RCUES: Record<CharIdV6, MouthCue[]> = {
  chai: (rhubarbChaiRaw as {mouthCues: MouthCue[]}).mouthCues,
  iron: (rhubarbIronRaw as {mouthCues: MouthCue[]}).mouthCues,
  nimbu: (rhubarbNimbuRaw as {mouthCues: MouthCue[]}).mouthCues,
  rbc: (rhubarbRbcRaw as {mouthCues: MouthCue[]}).mouthCues,
  narrator: [],
};

function getSpeaker(t: number): CharIdV6 | null {
  for (const sw of timeline.speaker_windows) {
    if (t >= sw.start && t <= sw.end) return sw.char;
  }
  return null;
}

/**
 * Cinematic 7-Scene CameraRig:
 * - Distinct camera angles, smooth push-ins/pull-backs, and tracking without excessive zooms.
 * - Driven 100% deterministically from t = frame / fps.
 */
const CameraRigV6: React.FC<{t: number; beats: TimelineDataV6['beats']}> = ({t, beats}) => {
  const {camera} = useThree();
  const active = beats.find((b) => t >= b.start && t < b.end) || beats[beats.length - 1];
  const sid = active.id;
  const lt = t - active.start;
  const dur = Math.max(0.5, active.end - active.start);
  const p = clamp(lt / dur);

  let camX = 0;
  let camY = 1.0;
  let camZ = 11.5;
  let lookX = 0;
  let lookY = 0.15;
  let lookZ = 0;

  if (sid === 1) {
    // Scene 1: Close-up of Chai glass -> dramatic smooth push-in & pan toward surprised Iron
    const u = easeInOutCubic(p);
    camX = lerp(1.25, 0.0, u);
    camY = lerp(0.55, 0.72, u);
    camZ = lerp(7.2, 11.4, u);
    lookX = lerp(0.95, 0.0, u);
    lookY = lerp(0.18, 0.10, u);
  } else if (sid === 2) {
    // Scene 2: Medium tracking arc around Chai & Iron watching polyphenol-iron interactions
    const orb = lerp(-0.16, 0.14, easeInOutCubic(p));
    const d = lerp(12.2, 11.2, p);
    camX = Math.sin(orb) * d;
    camZ = Math.cos(orb) * d;
    camY = lerp(0.95, 0.80, p);
    lookX = 0.0;
    lookY = 0.12;
  } else if (sid === 3) {
    // Scene 3: Elevated 3/4 culinary sweep over Indian food sources + Iron
    const orb = lerp(0.24, -0.22, easeInOutCubic(p));
    const d = lerp(11.4, 10.6, Math.sin(p * Math.PI));
    camX = Math.sin(orb) * d;
    camZ = Math.cos(orb) * d;
    camY = lerp(2.35, 1.85, p);
    lookX = 0.0;
    lookY = -0.35;
  } else if (sid === 4) {
    // Scene 4: Cross-section tracking view along duodenum villi, enterocytes & healthy capillary
    camX = lerp(-0.55, 0.55, easeInOutCubic(p));
    camY = lerp(0.45, 0.10, p);
    camZ = lerp(11.0, 10.2, Math.sin(p * Math.PI));
    lookX = lerp(-0.15, 0.15, p);
    lookY = -0.35;
  } else if (sid === 5) {
    // Scene 5: Tracks Vitamin C entering with golden glow -> gentle push-in on Fe3+->Fe2+ uptake
    const orb = lerp(-0.18, 0.10, easeInOutCubic(p));
    const d = lerp(12.0, 10.8, easeOutCubic(clamp(p / 0.6)));
    camX = Math.sin(orb) * d;
    camZ = Math.cos(orb) * d;
    camY = lerp(1.10, 0.65, p);
    lookX = lerp(-0.3, 0.0, clamp(p / 0.5));
    lookY = -0.20;
  } else if (sid === 6) {
    // Scene 6: Cinematic clock close-up -> smooth pull-back revealing patient Chai & relaxed Iron
    const pull = easeInOutCubic(clamp((p - 0.15) / 0.75));
    camX = lerp(0.0, 0.25, pull);
    camY = lerp(1.55, 0.90, pull);
    camZ = lerp(6.4, 12.2, pull);
    lookX = 0.0;
    lookY = lerp(1.30, 0.28, pull);
  } else {
    // Scene 7: Slow warm cinematic pull-back with Chai & Iron together
    const pull = easeOutCubic(p);
    camX = lerp(-0.22, 0.14, pull);
    camY = lerp(0.75, 0.95, pull);
    camZ = lerp(10.0, 12.0, pull);
    lookX = 0.0;
    lookY = 0.15;
  }

  camera.position.set(camX, camY, camZ);
  camera.lookAt(lookX, lookY, lookZ);
  camera.updateMatrixWorld();
  return null;
};

export const ChaiVsIronRevised3D: React.FC<{enableAudio?: boolean}> = ({enableAudio = false}) => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const t = frame / fps;

  const beats = timeline.beats;
  const activeBeat = beats.find((b) => t >= b.start && t < b.end) || beats[beats.length - 1];
  const sid = activeBeat.id;
  const spk = getSpeaker(t);

  const chaiMouth = getMouthParams(RCUES.chai, t, spk === 'chai');
  const ironMouth = getMouthParams(RCUES.iron, t, spk === 'iron');
  const nimbuMouth = getMouthParams(RCUES.nimbu, t, spk === 'nimbu');
  const rbcMouth = getMouthParams(RCUES.rbc, t, false);

  const chaiSquash = spk === 'chai' ? 1 + chaiMouth.open * 0.04 : 1;
  const ironSquash = spk === 'iron' ? 1 + ironMouth.open * 0.04 : 1;
  const nimbuSquash = spk === 'nimbu' ? 1 + nimbuMouth.open * 0.045 : 1;

  const {lt, dur} = useMemo(() => {
    return {lt: t - activeBeat.start, dur: Math.max(0.5, activeBeat.end - activeBeat.start)};
  }, [activeBeat, t]);
  const p = clamp(lt / dur);

  // Scene-tuned volumetric key/rim lighting keeping dark burgundy identity + golden Vitamin C lift
  const isVitC = sid === 5;
  const isWarmEnd = sid === 6 || sid === 7;

  return (
    <AbsoluteFill style={{backgroundColor: '#1f0914'}}>
      {enableAudio && <Audio src={staticFile('voice_track.wav')} />}

      <ThreeCanvas
        width={width}
        height={height}
        shadows
        camera={{fov: 40, near: 0.1, far: 65, position: [1.35, 0.55, 6.8]}}
      >
        <color attach="background" args={['#2e0d1c']} />
        <fog attach="fog" args={['#2e0d1c', 12.5, 29]} />

        {/* Cinematic 3-Point + Character-Color Accent Lighting */}
        <hemisphereLight args={[isVitC ? '#fef3c7' : '#ffe8e0', '#2b1020', 1.35]} />
        {/* Key Light */}
        <directionalLight
          position={[4.5, 7.5, 7.0]}
          intensity={isVitC ? 3.1 : isWarmEnd ? 2.8 : 2.6}
          color={isVitC ? '#fde68a' : '#fff0dc'}
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
          shadow-bias={-0.0005}
        />
        {/* Crimson cinematic rim light for Iron */}
        <directionalLight position={[-5.5, 4.0, -3.5]} intensity={2.0} color="#fb7185" />
        {/* Warm amber/golden accent light for Chai & Vitamin C */}
        <pointLight
          position={[isVitC ? -1.2 : 1.5, 2.2, 4.5]}
          intensity={isVitC ? 2.6 : 1.7}
          color={isVitC ? '#ffd43b' : '#f59e0b'}
        />

        <CameraRigV6 t={t} beats={beats} />

        {/* Subtle atmospheric particles across scenes */}
        <AtmosphericDust3D t={t} color={isVitC ? '#fef08a' : '#fde68a'} count={22} />

        {/* SCENE 1: Opening Hook (0-4s) — Close-up Chai push-in + surprised Iron */}
        {sid === 1 && (
          <>
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.52, 0]} receiveShadow>
              <planeGeometry args={[22, 22]} />
              <meshStandardMaterial color="#3c1324" roughness={0.42} metalness={0.18} />
            </mesh>
            <Iron3D
              t={t}
              position={[-1.08, -0.08, 0.25]}
              rotationY={0.36}
              scale={0.96}
              pose="idle"
              emotion={p > 0.35 ? 'panicked' : 'annoyed'}
              mouth={ironMouth}
              hasBriefcase={true}
              squashY={ironSquash}
            />
            <Chai3D
              t={t}
              position={[1.05, -0.06, 0.45]}
              rotationY={-0.28}
              scale={1.04}
              pose="crossed"
              emotion="cocky"
              mouth={chaiMouth}
              squashY={chaiSquash}
            />
          </>
        )}

        {/* SCENE 2: How Tea Affects Iron (4-11s) — Polyphenols bind *some* non-heme iron */}
        {sid === 2 && (
          <>
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.52, 0]} receiveShadow>
              <planeGeometry args={[22, 22]} />
              <meshStandardMaterial color="#44162b" roughness={0.44} />
            </mesh>
            <PolyphenolIronSim3D t={t} lt={lt} mode="binding" />
            <Iron3D
              t={t}
              position={[-1.08, -0.10, 0.35]}
              rotationY={0.36}
              scale={0.88}
              pose="idle"
              emotion="annoyed"
              mouth={ironMouth}
              hasBriefcase={true}
              squashY={ironSquash}
            />
            <Chai3D
              t={t}
              position={[1.08, -0.06, 0.35]}
              rotationY={-0.36}
              scale={0.92}
              pose="wave"
              emotion="cocky"
              mouth={chaiMouth}
              squashY={chaiSquash}
            />
          </>
        )}

        {/* SCENE 3: Common Indian Plant & Fortified Food Sources (11-17s) */}
        {sid === 3 && (
          <>
            <FoodSources3D t={t} lt={lt} />
            <Iron3D
              t={t}
              position={[0.0, 0.72, -0.55]}
              rotationY={0.08}
              scale={0.86}
              pose="idle"
              emotion="heroic"
              mouth={ironMouth}
              hasBriefcase={true}
              squashY={ironSquash}
            />
          </>
        )}

        {/* SCENE 4: Anatomically Accurate Duodenum & Upper Jejunum Absorption (17-24s) */}
        {sid === 4 && (
          <>
            <SmallIntestine3D t={t} rbcMouth={rbcMouth} enhancedUptake={false} />
            <Iron3D
              t={t}
              position={[-1.22, 1.44, -0.25]}
              rotationY={0.34}
              scale={0.58}
              pose="idle"
              emotion="heroic"
              mouth={ironMouth}
              hasBriefcase={true}
              squashY={ironSquash}
            />
          </>
        )}

        {/* SCENE 5: Vitamin C Comes to the Rescue (24-30s) — Fe3+ -> Fe2+ & improved lining uptake */}
        {sid === 5 && (
          <>
            <SmallIntestine3D t={t} rbcMouth={rbcMouth} enhancedUptake={true} />
            <PolyphenolIronSim3D t={t} lt={lt} mode="vitamin_c_convert" />
            <Nimbu3D
              t={t}
              position={[lerp(-3.4, -1.15, easeOutBack(clamp(p / 0.28))), 1.38 + Math.sin(p * Math.PI * 2) * 0.08, 0.45]}
              rotationY={0.28}
              scale={0.78}
              emotion="heroic"
              mouth={nimbuMouth}
              beamOn={0}
              squashY={nimbuSquash}
            />
            <Iron3D
              t={t}
              position={[1.22, 1.38, -0.15]}
              rotationY={-0.34}
              scale={0.60}
              pose="flex"
              emotion="happy"
              mouth={ironMouth}
              hasBriefcase={false}
              squashY={ironSquash}
            />
          </>
        )}

        {/* SCENE 6: The One-Hour Gap (30-36s) — Clock close-up -> pull back to patient Chai & relaxed Iron */}
        {sid === 6 && (
          <>
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.52, 0]} receiveShadow>
              <planeGeometry args={[22, 22]} />
              <meshStandardMaterial color="#361822" roughness={0.48} />
            </mesh>
            <ClockScene3D t={t} position={[0.0, 1.52, 0.15]} sweepProgress={p * 0.92} scale={0.88} />
            <Iron3D
              t={t}
              position={[-1.02, -0.14, 0.20]}
              rotationY={0.26}
              scale={0.86}
              pose="idle"
              emotion="happy"
              mouth={ironMouth}
              hasBriefcase={true}
              squashY={ironSquash}
            />
            <Chai3D
              t={t}
              position={[1.02, -0.12, 0.20]}
              rotationY={-0.26}
              scale={0.90}
              pose="watch"
              emotion="happy"
              mouth={chaiMouth}
              squashY={chaiSquash}
            />
          </>
        )}

        {/* SCENE 7: Final Takeaway (36-43s) — Chai & Iron together in warm lighting */}
        {sid === 7 && (() => {
          const nod = Math.sin(lt * 4.5) * 0.05;
          return (
            <>
              <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.52, 0]} receiveShadow>
                <planeGeometry args={[22, 22]} />
                <meshStandardMaterial color="#3b1922" roughness={0.46} />
              </mesh>
              <group rotation={[nod, 0, 0]}>
                <Iron3D
                  t={t}
                  position={[-0.95, -0.08, 0.35]}
                  rotationY={0.20}
                  scale={0.94}
                  pose="idle"
                  emotion="happy"
                  mouth={ironMouth}
                  hasBriefcase={true}
                  squashY={ironSquash}
                />
                <Chai3D
                  t={t}
                  position={[0.98, -0.06, 0.35]}
                  rotationY={-0.18}
                  scale={0.98}
                  pose="wave"
                  emotion="happy"
                  mouth={chaiMouth}
                  squashY={chaiSquash}
                />
              </group>
            </>
          );
        })()}
      </ThreeCanvas>

      <OverlaysV6 t={t} timeline={timeline} spk={spk} />
    </AbsoluteFill>
  );
};
