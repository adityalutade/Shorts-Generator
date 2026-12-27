import React, {useMemo} from 'react';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import timelineRaw from '../timeline.json';
import rhubarbChaiRaw from '../rhubarb_chai.json';
import rhubarbIronRaw from '../rhubarb_iron.json';
import rhubarbNimbuRaw from '../rhubarb_nimbu.json';
import rhubarbRbcRaw from '../rhubarb_rbc.json';
import {clamp, easeInOutCubic, easeOutBack, easeOutCubic, getMouthParams, lerp, shakeOffset} from '../../../src/utils';
import {CharIdV7, MouthCue, TimelineDataV7} from '../typesV7';
import {ChaiComedy3D} from '../components/ChaiComedy3D';
import {IronNugget3D} from '../components/IronNugget3D';
import {VitaminCHero3D} from '../components/VitaminCHero3D';
import {RbcSidekick3D} from '../components/RbcSidekick3D';
import {
  AtmosphericParticles3D,
  ClockStandoff3D,
  FoodThaliStage3D,
  IntestineComedyStage3D,
  PolyphenolGagSim3D,
} from '../components/ComedyStages3D';
import {OverlaysV7} from '../OverlaysV7';

const timeline = timelineRaw as TimelineDataV7;
const RCUES: Record<CharIdV7, MouthCue[]> = {
  chai: (rhubarbChaiRaw as {mouthCues: MouthCue[]}).mouthCues,
  iron: (rhubarbIronRaw as {mouthCues: MouthCue[]}).mouthCues,
  nimbu: (rhubarbNimbuRaw as {mouthCues: MouthCue[]}).mouthCues,
  rbc: (rhubarbRbcRaw as {mouthCues: MouthCue[]}).mouthCues,
};

function getSpeaker(t: number): CharIdV7 | null {
  for (const sw of timeline.speaker_windows) {
    if (t >= sw.start && t <= sw.end) return sw.char;
  }
  return null;
}

const CameraRigV7: React.FC<{t: number; beats: TimelineDataV7['beats']; spk: CharIdV7 | null}> = ({t, beats, spk}) => {
  const {camera} = useThree();
  const active = beats.find((b) => t >= b.start && t < b.end) || beats[beats.length - 1];
  const sid = active.id;
  const lt = t - active.start;
  const dur = Math.max(0.5, active.end - active.start);
  const p = clamp(lt / dur);

  let camX = 0;
  let camY = 0.85;
  let camZ = 11.4;
  let lookX = 0;
  let lookY = 0.15;

  if (sid === 1) {
    // Close-up on Chai adjusting shades -> snap reaction push-in toward bumped Iron!
    if (p < 0.62) {
      const u = easeInOutCubic(p / 0.62);
      camX = lerp(0.85, 0.25, u);
      camY = lerp(0.65, 0.80, u);
      camZ = lerp(6.8, 10.6, u);
      lookX = lerp(0.65, 0.0, u);
      lookY = 0.18;
    } else {
      // Dramatic punch-in on Iron's facepalm reaction!
      const u = easeOutBack((p - 0.62) / 0.38);
      camX = lerp(0.25, -0.55, u);
      camY = 0.72;
      camZ = lerp(10.6, 8.6, u);
      lookX = lerp(0.0, -0.55, u);
      lookY = 0.12;
    }
  } else if (sid === 2) {
    // Chai villain orbit -> snap pan to confused RBC 4th-wall closeup!
    if (p < 0.66) {
      const u = easeInOutCubic(p / 0.66);
      camX = lerp(-0.5, 0.65, u);
      camY = 0.88;
      camZ = lerp(11.6, 10.4, u);
      lookX = 0.0;
    } else {
      const u = easeOutCubic((p - 0.66) / 0.34);
      camX = lerp(0.65, -0.25, u);
      camY = lerp(0.88, 0.45, u);
      camZ = lerp(10.4, 7.6, u);
      lookX = lerp(0.0, -0.15, u);
      lookY = 0.05;
    }
  } else if (sid === 3) {
    // Elevated 3/4 culinary shot -> zoom onto photobombed Iron tantrum!
    const orb = lerp(0.22, -0.18, easeInOutCubic(p));
    const d = lerp(11.4, 10.2, p);
    camX = Math.sin(orb) * d;
    camZ = Math.cos(orb) * d;
    camY = lerp(2.25, 1.55, p);
    lookY = -0.25;
  } else if (sid === 4) {
    // Cheerful RBC in bloodstream -> tilt up to Iron urging villus absorption
    const u = easeInOutCubic(p);
    camX = lerp(-0.35, 0.35, u);
    camY = lerp(-0.75, 0.45, u);
    camZ = lerp(9.4, 10.6, u);
    lookY = lerp(-1.25, -0.15, u);
  } else if (sid === 5) {
    // Dramatic Bollywood superhero landing zoom + pan to shocked Chai!
    if (p < 0.72) {
      const u = easeOutCubic(p / 0.72);
      camX = lerp(-0.4, 0.15, u);
      camY = lerp(1.15, 0.70, u);
      camZ = lerp(11.8, 10.2, u);
      lookX = 0.0;
      lookY = -0.15;
    } else {
      const u = easeOutBack((p - 0.72) / 0.28);
      camX = lerp(0.15, 1.05, u);
      camY = 0.85;
      camZ = lerp(10.2, 8.2, u);
      lookX = lerp(0.0, 0.95, u);
      lookY = 0.45;
    }
  } else if (sid === 6) {
    // Clock close-up -> pull back to Iron pointing & Chai checking watch
    const pull = easeInOutCubic(clamp((p - 0.14) / 0.72));
    camX = lerp(0.0, 0.20, pull);
    camY = lerp(1.55, 0.90, pull);
    camZ = lerp(6.4, 12.0, pull);
    lookY = lerp(1.30, 0.28, pull);
  } else {
    // Warm slow pull-back buddy finale
    const pull = easeOutCubic(p);
    camX = lerp(-0.20, 0.10, pull);
    camY = lerp(0.70, 0.92, pull);
    camZ = lerp(9.6, 11.8, pull);
    lookX = spk === 'chai' ? 0.12 : spk === 'iron' ? -0.12 : 0;
  }

  // Impact comedy shakes on bump (S1) and superhero landing (S5)
  const [sx1, sy1] = shakeOffset(t, 1.35, 0.28, 14, 0.18);
  const [sx5, sy5] = shakeOffset(t, beats[4].start + 0.18, 0.36, 14, 0.22);

  camera.position.set(camX + sx1 + sx5, camY + sy1 + sy5, camZ);
  camera.lookAt(lookX, lookY, 0);
  camera.updateMatrixWorld();
  return null;
};

export const ChaiVsIronComedy3D: React.FC<{enableAudio?: boolean}> = ({enableAudio = false}) => {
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
  const rbcMouth = getMouthParams(RCUES.rbc, t, spk === 'rbc');

  const chaiSquash = spk === 'chai' ? 1 + chaiMouth.open * 0.045 : 1;
  const ironSquash = spk === 'iron' ? 1 + ironMouth.open * 0.045 : 1;
  const nimbuSquash = spk === 'nimbu' ? 1 + nimbuMouth.open * 0.05 : 1;
  const rbcSquash = spk === 'rbc' ? 1 + rbcMouth.open * 0.045 : 1;

  const {lt, dur} = useMemo(() => {
    return {lt: t - activeBeat.start, dur: Math.max(0.5, activeBeat.end - activeBeat.start)};
  }, [activeBeat, t]);
  const p = clamp(lt / dur);

  const isVitC = sid === 5;

  return (
    <AbsoluteFill style={{backgroundColor: '#1f0914'}}>
      {enableAudio && <Audio src={staticFile('voice_track.wav')} />}

      <ThreeCanvas
        width={width}
        height={height}
        shadows
        camera={{fov: 40, near: 0.1, far: 65, position: [0.85, 0.65, 6.8]}}
      >
        <color attach="background" args={['#2c0c1b']} />
        <fog attach="fog" args={['#2c0c1b', 12.5, 29]} />

        <hemisphereLight args={[isVitC ? '#fef3c7' : '#ffe8e0', '#2b1020', 1.4]} />
        <directionalLight
          position={[4.5, 7.5, 7.0]}
          intensity={isVitC ? 3.2 : 2.7}
          color={isVitC ? '#fde68a' : '#fff0dc'}
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
          shadow-bias={-0.0005}
        />
        <directionalLight position={[-5.5, 4.0, -3.5]} intensity={2.0} color="#fb7185" />
        <pointLight
          position={[isVitC ? -1.0 : 1.5, 2.2, 4.8]}
          intensity={isVitC ? 2.8 : 1.75}
          color={isVitC ? '#ffd43b' : '#f59e0b'}
        />

        <CameraRigV7 t={t} beats={beats} spk={spk} />
        <AtmosphericParticles3D t={t} color={isVitC ? '#fef08a' : '#fde68a'} count={22} />

        {/* SCENE 1: Chai swagger entry bumps hardworking Iron + facepalm */}
        {sid === 1 && (() => {
          const bumpU = clamp((lt - 1.2) / 0.35);
          const chaiX = lerp(2.8, 0.92, easeOutCubic(clamp(lt / 1.35)));
          const ironX = lerp(-0.55, -1.12, easeOutBack(bumpU));
          return (
            <>
              <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.45, 0]} receiveShadow>
                <planeGeometry args={[22, 22]} />
                <meshStandardMaterial color="#3c1324" roughness={0.42} />
              </mesh>
              <IronNugget3D
                t={t}
                position={[ironX, -0.25, 0.25]}
                rotationY={0.34}
                scale={0.96}
                pose={p > 0.62 ? 'facepalm' : 'push'}
                emotion={p > 0.62 ? 'annoyed' : 'panicked'}
                mouth={ironMouth}
                squashY={ironSquash}
              />
              <ChaiComedy3D
                t={t}
                position={[chaiX, -0.10, 0.42]}
                rotationY={-0.24}
                scale={1.04}
                pose={lt < 1.35 ? 'swagger' : 'shades_adjust'}
                emotion="cocky"
                mouth={chaiMouth}
                shadesDrop={lt >= 1.35 ? easeOutBack(clamp((lt - 1.35) / 0.35)) : 0}
                squashY={chaiSquash}
              />
              <RbcSidekick3D
                t={t}
                position={[-2.15, -0.28, -0.95]}
                rotationY={0.4}
                scale={0.62}
                pose="confused"
                emotion="shock"
                mouth={rbcMouth}
              />
            </>
          );
        })()}

        {/* SCENE 2: Chai's Secret (Polyphenols) + Confused RBC 4th-Wall Reaction */}
        {sid === 2 && (
          <>
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.45, 0]} receiveShadow>
              <planeGeometry args={[22, 22]} />
              <meshStandardMaterial color="#44162b" roughness={0.44} />
            </mesh>
            {p < 0.66 ? (
              <>
                <PolyphenolGagSim3D t={t} lt={lt} mode="binding" />
                <IronNugget3D
                  t={t}
                  position={[-1.08, -0.25, 0.30]}
                  rotationY={0.34}
                  scale={0.90}
                  pose="tantrum"
                  emotion="annoyed"
                  mouth={ironMouth}
                  squashY={ironSquash}
                />
                <ChaiComedy3D
                  t={t}
                  position={[1.08, -0.08, 0.35]}
                  rotationY={-0.32}
                  scale={0.96}
                  pose="villain"
                  emotion="cocky"
                  mouth={chaiMouth}
                  squashY={chaiSquash}
                />
              </>
            ) : (
              /* Funny 4th-wall closeup on confused RBC! */
              <RbcSidekick3D
                t={t}
                position={[-0.15, -0.10, 0.55]}
                rotationY={0.05}
                scale={1.08}
                pose="confused"
                emotion="shock"
                mouth={rbcMouth}
                squashY={rbcSquash}
              />
            )}
          </>
        )}

        {/* SCENE 3: Indian Food Thali + Photobombing Chai -> Iron Tantrum */}
        {sid === 3 && (
          <>
            <FoodThaliStage3D t={t} />
            <IronNugget3D
              t={t}
              position={[-0.15, 0.58, -0.45]}
              rotationY={0.08}
              scale={0.86}
              pose={p > 0.62 ? 'tantrum' : 'flex'}
              emotion={p > 0.62 ? 'annoyed' : 'heroic'}
              mouth={ironMouth}
              squashY={ironSquash}
            />
            {p > 0.45 && (
              <ChaiComedy3D
                t={t}
                position={[lerp(2.6, 1.35, easeOutBack(clamp((p - 0.45) / 0.25))), 0.62, -0.25]}
                rotationY={-0.38}
                scale={0.78}
                pose="shades_adjust"
                emotion="cocky"
                mouth={chaiMouth}
                shadesDrop={0.8}
              />
            )}
          </>
        )}

        {/* SCENE 4: Duodenum Villi & Unobstructed Healthy RBC Circulation */}
        {sid === 4 && (
          <>
            <IntestineComedyStage3D t={t} rbcMouth={rbcMouth} enhancedUptake={false} showSpeakingRbc={p < 0.52} />
            <IronNugget3D
              t={t}
              position={[-1.12, 1.32, -0.20]}
              rotationY={0.32}
              scale={0.62}
              pose="tantrum"
              emotion="annoyed"
              mouth={ironMouth}
              squashY={ironSquash}
            />
          </>
        )}

        {/* SCENE 5: Vitamin C Superhero Landing -> Chai Shocked */}
        {sid === 5 && (() => {
          const landU = easeOutBack(clamp(p / 0.26));
          const vitY = lerp(4.2, 1.35, landU);
          return (
            <>
              <IntestineComedyStage3D t={t} rbcMouth={rbcMouth} enhancedUptake={true} showSpeakingRbc={false} />
              <PolyphenolGagSim3D t={t} lt={lt} mode="vitc" />
              <VitaminCHero3D
                t={t}
                position={[-0.95, vitY, 0.45]}
                rotationY={0.24}
                scale={0.86}
                pose={p < 0.24 ? 'fly' : p < 0.55 ? 'hero_land' : 'victory'}
                emotion="heroic"
                mouth={nimbuMouth}
                squashY={nimbuSquash}
              />
              <ChaiComedy3D
                t={t}
                position={[lerp(0.8, 1.25, easeOutCubic(clamp(p / 0.35))), 1.30, 0.20]}
                rotationY={-0.36}
                scale={0.68}
                pose="shock"
                emotion="shock"
                mouth={chaiMouth}
                shadesDrop={easeOutBack(clamp((p - 0.15) / 0.22))}
                squashY={chaiSquash}
              />
            </>
          );
        })()}

        {/* SCENE 6: One-Hour Clock Stand-off */}
        {sid === 6 && (
          <>
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.45, 0]} receiveShadow>
              <planeGeometry args={[22, 22]} />
              <meshStandardMaterial color="#361822" roughness={0.48} />
            </mesh>
            <ClockStandoff3D t={t} position={[0.0, 1.48, 0.15]} sweepProgress={p * 0.92} scale={0.88} />
            <IronNugget3D
              t={t}
              position={[-1.02, -0.24, 0.20]}
              rotationY={0.28}
              scale={0.86}
              pose="point"
              emotion="annoyed"
              mouth={ironMouth}
              squashY={ironSquash}
            />
            <ChaiComedy3D
              t={t}
              position={[1.02, -0.10, 0.20]}
              rotationY={-0.28}
              scale={0.90}
              pose="watch"
              emotion="happy"
              mouth={chaiMouth}
              squashY={chaiSquash}
            />
          </>
        )}

        {/* SCENE 7: Bollywood Buddy Comedy Finale */}
        {sid === 7 && (
          <>
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.45, 0]} receiveShadow>
              <planeGeometry args={[22, 22]} />
              <meshStandardMaterial color="#3b1922" roughness={0.46} />
            </mesh>
            <VitaminCHero3D
              t={t}
              position={[-1.65, 1.32, -1.6]}
              rotationY={0.22}
              scale={0.60}
              pose="victory"
              emotion="happy"
              mouth={nimbuMouth}
            />
            <RbcSidekick3D
              t={t}
              position={[1.68, 1.24, -1.6]}
              rotationY={-0.22}
              scale={0.56}
              pose="cheer"
              emotion="happy"
              mouth={rbcMouth}
              carryCargo={true}
            />
            <IronNugget3D
              t={t}
              position={[-1.02, -0.22, 0.35]}
              rotationY={0.20}
              scale={0.90}
              pose="flex"
              emotion="happy"
              mouth={ironMouth}
              squashY={ironSquash}
            />
            <ChaiComedy3D
              t={t}
              position={[1.04, -0.08, 0.35]}
              rotationY={-0.18}
              scale={0.94}
              pose="thumbs_up"
              emotion="happy"
              mouth={chaiMouth}
              shadesDrop={0.65}
              squashY={chaiSquash}
            />
          </>
        )}
      </ThreeCanvas>

      <OverlaysV7 t={t} timeline={timeline} spk={spk} />
    </AbsoluteFill>
  );
};
