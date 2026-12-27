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
import {clamp, easeInOutCubic, easeOutBack, easeOutCubic, getMouthParams, lerp, shakeOffset, smoothstep} from '../../../src/utils';
import {CharIdV5, MouthCue, TimelineDataV5} from '../typesV5';
import {KulhadHand3D} from '../components/KulhadHand3D';
import {TorsoCutaway3D} from '../components/TorsoCutaway3D';
import {TanninStrands3D} from '../components/TanninStrands3D';
import {BloodstreamTube3D} from '../components/BloodstreamTube3D';
import {CitrusBurst3D} from '../components/CitrusBurst3D';
import {ClockGap3D} from '../components/ClockGap3D';
import {OverlaysV5} from '../OverlaysV5';

const timeline = timelineRaw as TimelineDataV5;
const RCUES: Record<CharIdV5, MouthCue[]> = {
  chai: (rhubarbChaiRaw as {mouthCues: MouthCue[]}).mouthCues,
  iron: (rhubarbIronRaw as {mouthCues: MouthCue[]}).mouthCues,
  nimbu: (rhubarbNimbuRaw as {mouthCues: MouthCue[]}).mouthCues,
  rbc: (rhubarbRbcRaw as {mouthCues: MouthCue[]}).mouthCues,
};

function getSpeaker(t: number): CharIdV5 | null {
  for (const sw of timeline.speaker_windows) {
    if (t >= sw.start && t <= sw.end) return sw.char;
  }
  return null;
}

/**
 * Deterministic Journey CameraRig:
 * - Every beat has continuous camera travel/orbit (no static camera).
 * - Applies 4–6 frame damped impact shakes (0.16s–0.20s) on key Journey hits.
 */
const CameraRigV5: React.FC<{t: number; beats: TimelineDataV5['beats']; spk: CharIdV5 | null}> = ({t, beats, spk}) => {
  const {camera} = useThree();
  const [b1, b2, b3, b4, b5] = beats;

  const b1Dur = Math.max(0.5, b1.end - b1.start);
  const b2Dur = Math.max(0.5, b2.end - b2.start);
  const b3Dur = Math.max(0.5, b3.end - b3.start);
  const b4Dur = Math.max(0.5, b4.end - b4.start);
  const b5Dur = Math.max(0.5, b5.end - b5.start);

  const spkBias = spk === 'chai' ? -0.10 : spk === 'iron' || spk === 'nimbu' ? 0.10 : 0;

  let camX = 0;
  let camY = 1.0;
  let camZ = 12.2;
  let lookX = 0;
  let lookY = 0.2;
  let lookZ = 0;

  if (t < b2.start) {
    // Beat 1: Orbit kulhad outside -> rapid whip-pan dive into torso cutaway
    const lt = t - b1.start;
    const p = clamp(lt / b1Dur);
    if (p < 0.38) {
      const u = p / 0.38;
      const orb = lerp(-0.32, 0.28, easeInOutCubic(u));
      const d = lerp(9.4, 7.6, u);
      camX = Math.sin(orb) * d;
      camZ = Math.cos(orb) * d;
      camY = lerp(1.5, 1.85, u);
      lookX = 0.0;
      lookY = lerp(0.25, 0.75, u);
    } else if (p < 0.56) {
      // Whip-pan dive down esophagus
      const u = easeInOutCubic((p - 0.38) / 0.18);
      camX = lerp(2.1, 0.2, u);
      camY = lerp(4.2, 1.0, u);
      camZ = lerp(6.8, 11.8, u);
      lookX = lerp(-0.2, 0.0, u);
      lookY = lerp(2.6, 0.25, u);
    } else {
      const u = (p - 0.56) / 0.44;
      const orb = lerp(-0.12, 0.12, u) + spkBias;
      const d = lerp(12.2, 11.3, u);
      camX = Math.sin(orb) * d;
      camZ = Math.cos(orb) * d;
      camY = lerp(1.05, 0.90, u);
      lookY = 0.15;
    }
  } else if (t < b3.start) {
    // Beat 2: Track amber stream into stomach pool past Iron capsules at absorption wall
    const lt = t - b2.start;
    const p = clamp(lt / b2Dur);
    const orb = lerp(-0.18, 0.22, easeInOutCubic(p)) + spkBias;
    const d = lerp(12.8, 10.6, Math.sin(p * Math.PI * 0.85));
    camX = Math.sin(orb) * d;
    camZ = Math.cos(orb) * d;
    camY = lerp(2.3, 0.85, easeOutCubic(clamp(p / 0.35)));
    lookX = lerp(0.35, -0.15, p);
    lookY = lerp(0.45, 0.08, clamp(p / 0.4));
  } else if (t < b4.start) {
    // Beat 3: Tight orbit onto bound briefcase + Chai -> cut to Bloodstream tube lateral glide
    const lt = t - b3.start;
    const p = clamp(lt / b3Dur);
    if (p < 0.50) {
      const u = p / 0.50;
      const orb = lerp(0.18, -0.14, easeInOutCubic(u)) + spkBias * 0.6;
      const d = lerp(11.6, 10.2, easeOutCubic(u));
      camX = Math.sin(orb) * d;
      camZ = Math.cos(orb) * d;
      camY = lerp(0.95, 0.55, u);
      lookX = lerp(0.0, -0.15, u);
      lookY = lerp(0.15, -0.20, u);
    } else {
      const u = (p - 0.50) / 0.50;
      camX = lerp(-0.85, 0.85, easeInOutCubic(u));
      camY = lerp(0.25, 0.05, u);
      camZ = lerp(8.6, 7.9, Math.sin(u * Math.PI));
      lookX = lerp(-0.25, 0.25, u);
      lookY = -0.10;
    }
  } else if (t < b5.start) {
    // Beat 4: Follow Nimbu arc -> punch-in on Citrus Burst -> rush with Iron to vessel wall
    const lt = t - b4.start;
    const p = clamp(lt / b4Dur);
    if (p < 0.45) {
      const u = p / 0.45;
      const orb = lerp(-0.22, 0.12, easeInOutCubic(u));
      const d = lerp(12.8, 11.4, u);
      camX = Math.sin(orb) * d;
      camZ = Math.cos(orb) * d;
      camY = lerp(1.3, 0.90, u);
      lookX = lerp(-0.7, 0.0, u);
      lookY = 0.15;
    } else {
      const u = (p - 0.45) / 0.55;
      const orb = lerp(0.12, -0.18, easeInOutCubic(u));
      const d = lerp(11.4, 9.6, u);
      camX = Math.sin(orb) * d - u * 0.7;
      camZ = Math.cos(orb) * d - u * 1.1;
      camY = lerp(0.90, 0.70, u);
      lookX = lerp(0.0, -1.2, u);
      lookY = 0.1;
      lookZ = lerp(0, -1.0, u);
    }
  } else {
    // Beat 5: Pull back outside torso to Clock + Kulhad; smooth framing orbit around nodding Chai
    const lt = t - b5.start;
    const p = clamp(lt / b5Dur);
    const pull = easeOutCubic(clamp(p / 0.35));
    const orb = lerp(0.18, -0.16, easeInOutCubic(p));
    const d = lerp(8.4, 11.4, pull);
    camX = Math.sin(orb) * d;
    camZ = Math.cos(orb) * d;
    camY = lerp(0.9, 1.25, pull);
    lookX = 0.0;
    lookY = 0.25;
  }

  // 4–6 frame damped impact shakes (duration ~0.18–0.20s at 30fps)
  const [sx1, sy1] = shakeOffset(t, b1.start + b1Dur * 0.54, 0.32, 14, 0.18);
  const [sx2, sy2] = shakeOffset(t, b2.start + 0.28, 0.26, 13, 0.18);
  const [sx3, sy3] = shakeOffset(t, b3.start + 0.22, 0.30, 14, 0.20);
  const [sx4, sy4] = shakeOffset(t, b4.start + 0.32, 0.34, 14, 0.20);
  const [sx5, sy5] = shakeOffset(t, b5.start + 0.16, 0.22, 14, 0.16);

  camera.position.set(camX + sx1 + sx2 + sx3 + sx4 + sx5, camY + sy1 + sy2 + sy3 + sy4 + sy5, camZ);
  camera.lookAt(lookX, lookY, lookZ);
  camera.updateMatrixWorld();
  return null;
};

export const ChaiVsIronJourney3D: React.FC<{enableAudio?: boolean}> = ({enableAudio = false}) => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const t = frame / fps;

  const [b1, b2, b3, b4, b5] = timeline.beats;
  const beatId = t < b2.start ? 1 : t < b3.start ? 2 : t < b4.start ? 3 : t < b5.start ? 4 : 5;
  const spk = getSpeaker(t);

  const chaiMouth = getMouthParams(RCUES.chai, t, spk === 'chai');
  const ironMouth = getMouthParams(RCUES.iron, t, spk === 'iron');
  const nimbuMouth = getMouthParams(RCUES.nimbu, t, spk === 'nimbu');
  const rbcMouth = getMouthParams(RCUES.rbc, t, spk === 'rbc');

  const chaiSquash = spk === 'chai' ? 1 + chaiMouth.open * 0.04 : 1;
  const ironSquash = spk === 'iron' ? 1 + ironMouth.open * 0.04 : 1;
  const nimbuSquash = spk === 'nimbu' ? 1 + nimbuMouth.open * 0.045 : 1;

  const {lt, dur} = useMemo(() => {
    const b = timeline.beats[beatId - 1];
    return {lt: t - b.start, dur: Math.max(0.5, b.end - b.start)};
  }, [beatId, t]);

  const b1Pct = clamp(lt / dur);
  const b2Pct = clamp(lt / dur);
  const b3Pct = clamp(lt / dur);
  const b4Pct = clamp(lt / dur);
  const b5Pct = clamp(lt / dur);

  return (
    <AbsoluteFill style={{backgroundColor: '#1a0a16'}}>
      {enableAudio && <Audio src={staticFile('voice_track.wav')} />}

      <ThreeCanvas
        width={width}
        height={height}
        shadows
        camera={{fov: 40, near: 0.1, far: 65, position: [0, 1.0, 12.2]}}
      >
        <color attach="background" args={[beatId === 1 && b1Pct < 0.42 ? '#1e1b2e' : beatId === 5 ? '#1c1829' : '#361428']} />
        <fog attach="fog" args={[beatId === 1 && b1Pct < 0.42 ? '#1e1b2e' : beatId === 5 ? '#1c1829' : '#361428', 13.5, 30]} />

        {/* 3-Point Studio Lighting */}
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
        <directionalLight position={[-5.5, 4.5, -4.0]} intensity={2.1} color="#38bdf8" />
        <pointLight position={[0, 2.0, 5.5]} intensity={1.6} color="#ffe8b6" />

        <CameraRigV5 t={t} beats={timeline.beats} spk={spk} />

        {/* BEAT 1: Hand raises steaming kulhad -> whip-pan into translucent torso cutaway with falling sip */}
        {beatId === 1 && b1Pct < 0.45 && (
          <>
            <KulhadHand3D t={t} liftProgress={easeOutCubic(clamp(b1Pct / 0.36))} showHand={true} showLunchPlate={true} />
            <TorsoCutaway3D t={t} sipProgress={0} mode="exterior" />
          </>
        )}
        {beatId === 1 && b1Pct >= 0.45 && (() => {
          const dive = clamp((b1Pct - 0.45) / 0.55);
          const sipP = clamp((b1Pct - 0.45) / 0.25);
          return (
            <>
              <TorsoCutaway3D t={t} sipProgress={sipP} streamActive={smoothstep(0.5, 1.0, dive)} mode="interior" />
              <Iron3D
                t={t}
                position={[lerp(-3.4, -1.05, easeOutCubic(dive)), -0.08, 0.35]}
                rotationY={0.34}
                scale={0.95}
                pose={dive < 0.85 ? 'walk' : 'idle'}
                emotion="annoyed"
                mouth={ironMouth}
                hasBriefcase={true}
                squashY={ironSquash}
              />
              <Chai3D
                t={t}
                position={[lerp(0.85, 1.12, dive), lerp(3.8, -0.05, easeOutCubic(clamp(dive / 0.45))), 0.28]}
                rotationY={-0.34}
                scale={1.02}
                pose="crossed"
                emotion="cocky"
                mouth={chaiMouth}
                squashY={chaiSquash}
              />
            </>
          );
        })()}

        {/* BEAT 2: Stream enters stomach pool past Iron capsules at absorption wall; Chai & Iron banter */}
        {beatId === 2 && (() => {
          const lassoEnv = b2Pct >= 0.22 && b2Pct <= 0.62 ? Math.sin(((b2Pct - 0.22) / 0.40) * Math.PI) : 0;
          const chaiOrbit = b2Pct * 1.4;
          const chaiX = lerp(1.35, 0.88, Math.sin(b2Pct * Math.PI));
          const chaiZ = 0.28 + Math.sin(chaiOrbit) * 0.42;
          return (
            <>
              <TorsoCutaway3D t={t} sipProgress={0} streamActive={1} mode="interior" />
              {/* Background Iron capsules patrolling absorption wall */}
              <Iron3D
                t={t + 0.8}
                position={[-2.9, 0.05, -2.5]}
                rotationY={0.5}
                scale={0.52}
                pose="walk"
                emotion="annoyed"
                mouth={ironMouth}
                hasBriefcase={true}
              />
              {/* Hero Iron capsule */}
              <Iron3D
                t={t}
                position={[lerp(-1.2, -0.95, Math.sin(b2Pct * Math.PI)), -0.06, 0.42]}
                rotationY={0.38}
                scale={0.98}
                pose={lassoEnv > 0.2 ? 'idle' : 'walk'}
                emotion="panicked"
                mouth={ironMouth}
                hasBriefcase={true}
                ropeWrap={lassoEnv * 0.65}
                squashY={ironSquash}
              />
              <Chai3D
                t={t}
                position={[chaiX, -0.04, chaiZ]}
                rotationY={-0.38}
                scale={1.04}
                pose={lassoEnv > 0.15 ? 'lasso' : 'crossed'}
                emotion="cocky"
                mouth={chaiMouth}
                squashY={chaiSquash}
              />
            </>
          );
        })()}

        {/* BEAT 3: Tannin strands wrap Iron's briefcase -> cut to Bloodstream tube with sluggish RBCs */}
        {beatId === 3 && b3Pct < 0.50 && (() => {
          const u = b3Pct / 0.50;
          const ironX = lerp(-1.0, -0.82, easeOutCubic(u));
          return (
            <>
              <TorsoCutaway3D t={t} sipProgress={0} streamActive={0.45} mode="interior" />
              <Iron3D
                t={t}
                position={[ironX, -0.08, 0.45]}
                rotationY={0.32}
                scale={1.0}
                pose="idle"
                emotion="panicked"
                mouth={ironMouth}
                hasBriefcase={true}
                squashY={ironSquash}
              />
              <TanninStrands3D
                t={t}
                sourcePos={[0.92, -0.05, 0.35]}
                briefcasePos={[ironX + 0.76, -0.82, 0.58]}
                wrapStrength={easeOutCubic(clamp(u / 0.45))}
              />
              <Chai3D
                t={t}
                position={[0.98, lerp(-0.02, 0.15, u), 0.25]}
                rotationY={-0.34}
                scale={0.92}
                pose="shrug"
                emotion="shrug"
                mouth={chaiMouth}
                squashY={chaiSquash}
              />
            </>
          );
        })()}
        {beatId === 3 && b3Pct >= 0.50 && (
          <BloodstreamTube3D t={t} sluggishMode={true} rbcMouth={rbcMouth} flowSpeed={0.20} />
        )}

        {/* BEAT 4: Nimbu arcs across stomach with citrus burst -> breaks lock -> Iron rushes vessel wall */}
        {beatId === 4 && (() => {
          const arcU = clamp(b4Pct / 0.32);
          const nimbuX = lerp(-3.9, -1.35, easeOutCubic(arcU));
          const nimbuY = lerp(2.6, -0.22, easeOutCubic(arcU)) + Math.sin(arcU * Math.PI) * 1.65;
          const burstP = clamp((b4Pct - 0.28) / 0.28);
          const shatterP = clamp((b4Pct - 0.28) / 0.30);
          const rushU = easeInOutCubic(clamp((b4Pct - 0.46) / 0.50));
          const ironX = lerp(-0.35, -2.15, rushU);
          const ironZ = lerp(0.45, -1.45, rushU);
          const ironScale = lerp(0.92, 0.52, rushU);
          const portalOpen = smoothstep(0.32, 0.65, b4Pct);

          return (
            <>
              <TorsoCutaway3D t={t} sipProgress={0} streamActive={0.25} portalOpen={portalOpen} mode="interior" />
              {/* Energized RBC visible inside vessel doorway after burst */}
              {b4Pct > 0.52 && (
                <group position={[-2.4, 0.15, -2.35]} scale={[0.55, 0.55, 0.55]}>
                  <BloodstreamTube3D t={t} sluggishMode={false} rbcMouth={rbcMouth} flowSpeed={0.4} />
                </group>
              )}
              <Nimbu3D
                t={t}
                position={[nimbuX, nimbuY, 0.55]}
                rotationY={0.30}
                scale={0.78}
                emotion="heroic"
                mouth={nimbuMouth}
                beamOn={b4Pct > 0.25 && b4Pct < 0.70 ? smoothstep(0.25, 0.38, b4Pct) : 0}
                squashY={nimbuSquash}
              />
              <CitrusBurst3D t={t} origin={[-0.30, -0.35, 0.60]} progress={burstP} />
              <TanninStrands3D
                t={t}
                sourcePos={[1.15, -0.05, 0.25]}
                briefcasePos={[0.38, -0.80, 0.55]}
                wrapStrength={b4Pct < 0.28 ? 1 : 0.85}
                shatterProgress={shatterP}
              />
              {rushU < 0.96 && (
                <Iron3D
                  t={t}
                  position={[ironX, lerp(-0.06, 0.15, rushU), ironZ]}
                  rotationY={b4Pct > 0.45 ? -0.45 : 0.15}
                  scale={ironScale}
                  pose={b4Pct > 0.45 ? 'jog' : 'idle'}
                  emotion={b4Pct > 0.42 ? 'heroic' : 'panicked'}
                  mouth={ironMouth}
                  hasBriefcase={true}
                  squashY={ironSquash}
                />
              )}
              <Chai3D
                t={t}
                position={[1.30, -0.05, 0.20]}
                rotationY={-0.34}
                scale={0.85}
                pose="shock"
                emotion="shock"
                mouth={chaiMouth}
                shadesDrop={easeOutBack(clamp((b4Pct - 0.30) / 0.22))}
                squashY={chaiSquash}
              />
            </>
          );
        })()}

        {/* BEAT 5: Pull back to Clock + Kulhad outside; Chai nods with 1-hour gap takeaway */}
        {beatId === 5 && (() => {
          const nodAngle = Math.sin(lt * 5.8) * 0.085;
          const chaiX = lerp(0.65, 0.0, easeOutCubic(clamp(b5Pct / 0.45)));
          return (
            <>
              <KulhadHand3D t={t} liftProgress={0.08} position={[-1.18, -0.18, -0.35]} showHand={false} showLunchPlate={false} />
              <TorsoCutaway3D t={t} sipProgress={0} mode="exterior" />
              <ClockGap3D t={t} position={[1.15, 1.48, -0.55]} sweepProgress={b5Pct / 0.75} scale={0.78} />
              <group rotation={[nodAngle, 0, 0]}>
                <Chai3D
                  t={t}
                  position={[chaiX, -0.12, 0.65]}
                  rotationY={0}
                  scale={1.00}
                  pose={b5Pct < 0.45 ? 'watch' : 'wave'}
                  emotion="happy"
                  mouth={chaiMouth}
                  squashY={chaiSquash}
                />
              </group>
            </>
          );
        })()}
      </ThreeCanvas>

      <OverlaysV5 t={t} timeline={timeline} spk={spk} />
    </AbsoluteFill>
  );
};
