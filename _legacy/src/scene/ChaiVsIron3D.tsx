import React, {useMemo} from 'react';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import timelineRaw from '../timeline.json';
import rhubarbChaiRaw from '../rhubarb_chai.json';
import rhubarbIronRaw from '../rhubarb_iron.json';
import rhubarbNimbuRaw from '../rhubarb_nimbu.json';
import {CharId, MouthCue, TimelineData} from '../types';
import {clamp, easeInOutCubic, easeOutBack, easeOutCubic, getMouthParams, lerp, shakeOffset, smoothstep} from '../utils';
import {Chai3D} from '../components/Chai3D';
import {Iron3D} from '../components/Iron3D';
import {Nimbu3D} from '../components/Nimbu3D';
import {StomachCorridor} from '../components/StomachCorridor';
import {Thali3D} from '../components/Thali3D';
import {Overlays} from '../Overlays';

const timeline = timelineRaw as TimelineData;
const RCUES: Record<CharId, MouthCue[]> = {
  chai: (rhubarbChaiRaw as {mouthCues: MouthCue[]}).mouthCues,
  iron: (rhubarbIronRaw as {mouthCues: MouthCue[]}).mouthCues,
  nimbu: (rhubarbNimbuRaw as {mouthCues: MouthCue[]}).mouthCues,
};

function getSpeaker(t: number): CharId | null {
  for (const sw of timeline.speaker_windows) {
    if (t >= sw.start && t <= sw.end) return sw.char;
  }
  return null;
}

/**
 * Deterministic 3D PerspectiveCamera (fov: 38):
 * - Smoothly dollies in and slightly orbits (±6°) toward whoever is speaking.
 * - Applies damped 3D camera shake on all 4 impact beats.
 * NEVER uses useFrame delta timers — driven purely from t = frame / fps!
 */
const CameraRig: React.FC<{t: number; beats: TimelineData['beats']; spk: CharId | null}> = ({t, beats, spk}) => {
  const {camera} = useThree();
  const [b1, b2, b3, b4] = beats;
  const b3Dur = Math.max(0.5, b3.end - b3.start);

  // Subtle camera push-ins on -60% bar (Beat 2), hemoglobin drop (Beat 3), and VIP pass (Beat 4)
  let pushIn = 0;
  if (t >= b2.start && t < b3.start) {
    const lt2 = t - b2.start;
    if (lt2 >= 1.1 && lt2 <= 4.2) {
      pushIn = Math.sin(clamp((lt2 - 1.1) / 3.1) * Math.PI) * 0.65;
    }
  } else if (t >= b3.start && t < b4.start) {
    const lt3 = t - b3.start;
    if (lt3 >= b3Dur * 0.52) {
      pushIn = easeOutCubic(clamp((lt3 - b3Dur * 0.52) / 0.85)) * 0.65;
    }
  } else if (t >= b4.start && t < beats[4].start) {
    const lt4 = t - b4.start;
    if (lt4 >= 1.25 && lt4 <= 4.6) {
      pushIn = Math.sin(clamp((lt4 - 1.25) / 3.35) * Math.PI) * 0.65;
    }
  }

  // Smooth orbit angle (±6° = ±0.105 rad) & wider vertical-safe dolly distance so all characters stay framed!
  const targetOrbit = spk === 'chai' ? -0.075 : spk === 'iron' || spk === 'nimbu' ? 0.075 : 0;
  const baseDist = t >= b3.start && t < b4.start ? 12.6 : spk ? 12.1 : 13.0;
  const targetDist = baseDist - pushIn;
  const smoothOrbit = targetOrbit;
  const [sx1, sy1] = shakeOffset(t, 0.18, 0.30, 10, 0.45);
  const [sx2, sy2] = shakeOffset(t, b2.start + 0.30, 0.32, 10, 0.45);
  const [sx3, sy3] = shakeOffset(t, b3.start + 0.10, 0.28, 10, 0.45);
  const [sx4, sy4] = shakeOffset(t, b4.start + 0.30, 0.32, 10, 0.45);
  const sx = sx1 + sx2 + sx3 + sx4;
  const sy = sy1 + sy2 + sy3 + sy4;

  const targetX = Math.sin(smoothOrbit) * targetDist + sx;
  const targetZ = Math.cos(smoothOrbit) * targetDist;
  const targetY = (t >= b3.start && t < b4.start ? 2.45 : 0.95) + sy;

  camera.position.set(targetX, targetY, targetZ);
  camera.lookAt(spk === 'chai' ? 0.18 : spk === 'iron' || spk === 'nimbu' ? -0.18 : 0, t >= b3.start && t < b4.start ? -0.1 : 0.12, 0);
  camera.updateMatrixWorld();
  void b1;
  return null;
};

export const ChaiVsIron3D: React.FC<{enableAudio?: boolean}> = ({enableAudio = false}) => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const t = frame / fps;

  const [b1, b2, b3, b4, b5] = timeline.beats;
  const beatId = t < b2.start ? 1 : t < b3.start ? 2 : t < b4.start ? 3 : t < b5.start ? 4 : 5;
  const spk = getSpeaker(t);

  const chaiMouth = getMouthParams(RCUES.chai, t, spk === 'chai');
  const ironMouth = getMouthParams(RCUES.iron, t, spk === 'iron');
  const nimbuMouth = getMouthParams(RCUES.nimbu, t, spk === 'nimbu');

  // Subtle speaking squash-and-stretch driven purely from mouth openness
  const chaiSquash = spk === 'chai' ? 1 + chaiMouth.open * 0.04 : 1;
  const ironSquash = spk === 'iron' ? 1 + ironMouth.open * 0.04 : 1;
  const nimbuSquash = spk === 'nimbu' ? 1 + nimbuMouth.open * 0.045 : 1;

  // Deterministic character 3D head/body yaw: look at each other — and straight at camera on Beat 5 finale!
  const chaiYaw = beatId === 5 ? 0.0 : -0.34;
  const ironYaw = beatId === 4 ? 0.0 : 0.34;

  const lt = useMemo(() => {
    const b = timeline.beats[beatId - 1];
    return t - b.start;
  }, [beatId, t]);

  const b1Drop = clamp(lt / 0.22);
  const b1ChaiY = beatId === 1 && lt < 0.22 ? lerp(4.2, -0.05, b1Drop * b1Drop) : -0.05;
  const b1IronX = beatId === 1 ? lerp(-3.6, -1.05, easeOutCubic(lt / 1.3)) : -1.05;

  const b5Dur = b5.end - b5.start;
  const b5Jog = easeInOutCubic(clamp(lt / 2.6));
  const b5ChaiExit = easeInOutCubic(clamp((lt - (b5Dur - 1.3)) / 1.3));

  return (
    <AbsoluteFill style={{backgroundColor: '#1a0a16'}}>
      {enableAudio && <Audio src={staticFile('voice_track.wav')} />}

      <ThreeCanvas
        width={width}
        height={height}
        shadows
        camera={{fov: 40, near: 0.1, far: 60, position: [0, 0.95, 13.0]}}
      >
        <color attach="background" args={['#361428']} />
        <fog attach="fog" args={['#361428', 13.5, 28]} />

        {/* Bright Warm 3-Point Studio Lighting + Soft Contact Shadows */}
        <hemisphereLight args={['#fff0e6', '#334155', 1.45]} />
        <directionalLight
          position={[4.5, 7.5, 7.5]}
          intensity={2.9}
          color="#fff4e0"
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
          shadow-bias={-0.0005}
        />
        {/* Cool cyan rim light */}
        <directionalLight position={[-5.5, 4.5, -4.0]} intensity={2.1} color="#38bdf8" />
        <pointLight position={[0, 2.0, 5.5]} intensity={1.6} color="#ffe8b6" />

        <CameraRig t={t} beats={timeline.beats} spk={spk} />

        {/* BEAT 1: Stomach Gate Ambush */}
        {beatId === 1 && (
          <>
            <StomachCorridor t={t} portalOpen={0} />
            <Iron3D
              t={t}
              position={[b1IronX, -0.08, 0.35]}
              rotationY={ironYaw}
              scale={0.96}
              pose={lt < 1.3 ? 'walk' : 'idle'}
              emotion={spk === 'iron' ? 'annoyed' : 'annoyed'}
              mouth={ironMouth}
              squashY={ironSquash}
            />
            <Chai3D
              t={t}
              position={[1.05, b1ChaiY, 0.20]}
              rotationY={chaiYaw}
              scale={1.04}
              pose="crossed"
              emotion="cocky"
              mouth={chaiMouth}
              squashY={chaiSquash}
            />
          </>
        )}

        {/* BEAT 2: Tannins Lasso Takedown (brief wrap/pulse rather than static cage) */}
        {beatId === 2 && (() => {
          const lassoEnv = lt >= 0.25 && lt <= 2.45 ? Math.sin(clamp((lt - 0.25) / 2.2) * Math.PI) : 0;
          return (
            <>
              <StomachCorridor t={t} portalOpen={0} />
              <Iron3D
                t={t}
                position={[-1.08, -0.04, 0.45]}
                rotationY={0.42}
                scale={1.0}
                pose={lassoEnv > 0.15 ? 'panic' : 'idle'}
                emotion="panicked"
                mouth={ironMouth}
                hasBriefcase={false}
                ropeWrap={lassoEnv}
                squashY={ironSquash}
              />
              {lassoEnv > 0.08 && (
                <mesh position={[0.02, 0.02, 0.55]} rotation={[0, 0, Math.PI / 2 - 0.14]} scale={[1, lassoEnv, 1]}>
                  <cylinderGeometry args={[0.042, 0.042, 2.1, 12]} />
                  <meshStandardMaterial color="#f59e0b" emissive="#ea580c" emissiveIntensity={1.6 * lassoEnv} transparent opacity={lassoEnv} />
                </mesh>
              )}
              <Chai3D
                t={t}
                position={[1.18, -0.02, 0.30]}
                rotationY={-0.38}
                scale={1.06}
                pose={lassoEnv > 0.15 ? 'lasso' : 'crossed'}
                emotion="cocky"
                mouth={chaiMouth}
                squashY={chaiSquash}
              />
            </>
          );
        })()}

        {/* BEAT 3: Real 3D Indian Thali + Rolling Chai Wave + Shrugging Chai */}
        {beatId === 3 && (
          <>
            <Thali3D t={t} lt={lt} />
            <Chai3D
              t={t}
              position={[1.28, 1.32, 0.25]}
              rotationY={-0.25}
              scale={0.86}
              pose="shrug"
              emotion="shrug"
              mouth={chaiMouth}
              squashY={chaiSquash}
            />
          </>
        )}

        {/* BEAT 4: Nimbu Vitamin C Laser Rescue + Flexing Iron + Shocked Chai */}
        {beatId === 4 && (
          <>
            <StomachCorridor t={t} portalOpen={0.18} />
            <Nimbu3D
              t={t}
              position={[lerp(-4.2, -1.45, easeOutBack(clamp(lt / 0.5))), -0.26, 0.55]}
              rotationY={0.28}
              scale={0.78}
              emotion="heroic"
              mouth={nimbuMouth}
              beamOn={smoothstep(0.22, 0.45, lt)}
              squashY={nimbuSquash}
            />
            <Iron3D
              t={t}
              position={[0.05, -0.05, 0.42]}
              rotationY={ironYaw}
              scale={0.88}
              pose={lt > 0.65 ? 'flex' : 'panic'}
              emotion={lt > 0.65 ? 'heroic' : 'panicked'}
              mouth={ironMouth}
              hasBriefcase={false}
              ropeWrap={lt > 0.65 ? 0 : 0.9}
              squashY={ironSquash}
            />
            <Chai3D
              t={t}
              position={[1.48, -0.05, 0.15]}
              rotationY={-0.32}
              scale={0.84}
              pose="shock"
              emotion="shock"
              mouth={chaiMouth}
              shadesDrop={easeOutBack(clamp((lt - 0.65) / 0.42))}
              squashY={chaiSquash}
            />
          </>
        )}

        {/* BEAT 5: BLOODSTREAM Open + Iron Jogs Through + Chai Turns to Camera & Waves */}
        {beatId === 5 && (
          <>
            <StomachCorridor t={t} portalOpen={smoothstep(0.0, 0.7, lt)} />
            {b5Jog < 0.95 && (
              <Iron3D
                t={t}
                position={[lerp(-1.5, 0.25, b5Jog), lerp(-0.08, 0.28, b5Jog), lerp(0.55, -3.5, b5Jog)]}
                rotationY={0.25}
                scale={lerp(0.92, 0.35, b5Jog)}
                pose="jog"
                emotion="happy"
                mouth={ironMouth}
                squashY={ironSquash}
              />
            )}
            <Chai3D
              t={t}
              position={[lerp(1.25, 3.8, b5ChaiExit), -0.06, 0.75]}
              rotationY={chaiYaw}
              scale={1.08}
              pose="watch"
              emotion="happy"
              mouth={chaiMouth}
              squashY={chaiSquash}
            />
          </>
        )}
      </ThreeCanvas>

      {/* Pure HTML/CSS Infographics, Speaker Pills & Safe-Zone Captions Layered Over 3D Canvas */}
      <Overlays t={t} timeline={timeline} spk={spk} />
    </AbsoluteFill>
  );
};
