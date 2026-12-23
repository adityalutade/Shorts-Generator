import React from 'react';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {CHARACTER_BIBLE} from '../characters/bible';
import {Chai3D} from '../components/Chai3D';
import {Iron3D} from '../components/Iron3D';
import {Nimbu3D} from '../components/Nimbu3D';
import {Rbc3D} from '../components/Rbc3D';
import {Emotion, MouthParams} from '../types';

const IDLE_MOUTH: MouthParams = {
  open: 0.14,
  width: 1.0,
  round: 0.25,
  teeth: 0.45,
  tongue: 0.2,
  lipThickness: 1.0,
};

const TALK_MOUTH: MouthParams = {
  open: 0.55,
  width: 0.98,
  round: 0.35,
  teeth: 0.65,
  tongue: 0.5,
  lipThickness: 0.98,
};

export const CharacterSheet: React.FC<{layout: '16:9' | '9:16'}> = ({layout}) => {
  const frame = useCurrentFrame();
  const {fps, width, height, durationInFrames} = useVideoConfig();
  const t = frame / fps;
  const prog = frame / Math.max(1, durationInFrames - 1);

  // Full 360° turnaround over the clip + cycling expressions every ~1.5s
  const yaw = prog * Math.PI * 2;
  const phase = Math.floor(t / 1.5) % 4;
  const mouth = phase % 2 === 1 ? TALK_MOUTH : IDLE_MOUTH;
  const nimbuEmo: Emotion = phase === 0 ? 'heroic' : phase === 1 ? 'happy' : 'cocky';
  const ironEmo: Emotion = phase === 0 ? 'heroic' : phase === 1 ? 'annoyed' : phase === 2 ? 'panicked' : 'happy';
  const rbcEmo: Emotion = phase % 2 === 0 ? 'happy' : 'heroic';
  const chaiEmo: Emotion = phase === 0 ? 'cocky' : phase === 1 ? 'shock' : 'happy';

  const isWide = layout === '16:9';
  const camPos: [number, number, number] = isWide ? [0, 0.7, 9.5] : [0, 0.4, 13.0];

  const cards = [
    {id: 'nimbu', spec: CHARACTER_BIBLE.characters.nimbu, pos: isWide ? [-3.3, -0.1, 0] : [-1.28, 1.85, 0]},
    {id: 'iron', spec: CHARACTER_BIBLE.characters.iron, pos: isWide ? [-1.1, -0.1, 0] : [1.28, 1.85, 0]},
    {id: 'rbc', spec: CHARACTER_BIBLE.characters.rbc, pos: isWide ? [1.1, -0.1, 0] : [-1.28, -1.55, 0]},
    {id: 'chai', spec: CHARACTER_BIBLE.characters.chai, pos: isWide ? [3.3, -0.1, 0] : [1.28, -1.55, 0]},
  ] as const;

  return (
    <AbsoluteFill style={{backgroundColor: '#120818', fontFamily: 'Montserrat, Liberation Sans, sans-serif'}}>
      <ThreeCanvas width={width} height={height} shadows camera={{fov: 38, near: 0.1, far: 50, position: camPos}}>
        <color attach="background" args={['#1e0f29']} />
        <hemisphereLight args={['#fff5eb', '#334155', 1.4]} />
        <directionalLight position={[4, 7, 7]} intensity={2.7} color="#fff4e0" castShadow />
        <directionalLight position={[-5, 4, -4]} intensity={2.0} color="#38bdf8" />
        <pointLight position={[0, 2, 5]} intensity={1.3} color="#ffe8b6" />

        {/* Studio pedestals */}
        {cards.map((c) => (
          <mesh key={c.id} position={[c.pos[0], c.pos[1] - 1.42, c.pos[2]]} receiveShadow>
            <cylinderGeometry args={[0.92, 1.0, 0.14, 32]} />
            <meshStandardMaterial color="#2e193d" metalness={0.5} roughness={0.35} />
          </mesh>
        ))}

        <Nimbu3D
          t={t}
          position={cards[0].pos as [number, number, number]}
          rotationY={yaw}
          scale={0.85}
          emotion={nimbuEmo}
          mouth={mouth}
          beamOn={phase === 2 ? 0.65 : 0}
        />
        <Iron3D
          t={t}
          position={cards[1].pos as [number, number, number]}
          rotationY={yaw}
          scale={0.85}
          pose={phase === 1 ? 'flex' : phase === 2 ? 'panic' : 'idle'}
          emotion={ironEmo}
          mouth={mouth}
          hasBriefcase={phase !== 1 && phase !== 2}
        />
        <Rbc3D
          t={t}
          position={cards[2].pos as [number, number, number]}
          rotationY={yaw}
          scale={0.90}
          emotion={rbcEmo}
          mouth={mouth}
          carryCargo={phase % 2 === 0}
        />
        <Chai3D
          t={t}
          position={cards[3].pos as [number, number, number]}
          rotationY={yaw}
          scale={0.85}
          pose={phase === 1 ? 'shock' : phase === 2 ? 'watch' : 'crossed'}
          emotion={chaiEmo}
          mouth={mouth}
          shadesDrop={phase === 1 ? 1 : 0}
        />
      </ThreeCanvas>

      {/* Header + Bible Specs Overlay */}
      <div style={{position: 'absolute', top: 28, left: 36, right: 36, display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
        <div style={{padding: '10px 26px', borderRadius: 999, background: 'rgba(10,15,30,0.86)', border: '3px solid #FFD43B', color: '#fff', fontSize: 24, fontWeight: 900}}>
          CHARACTER BIBLE v{CHARACTER_BIBLE.version} • TURNAROUND & EXPRESSIONS
        </div>
        <div style={{padding: '8px 20px', borderRadius: 999, background: 'rgba(10,15,30,0.82)', border: '2px solid #38BDF8', color: '#bae6fd', fontSize: 18, fontWeight: 800}}>
          {layout} • {Math.round((yaw * 180) / Math.PI)}°
        </div>
      </div>

      {/* Labels */}
      <div
        style={{
          position: 'absolute',
          bottom: 32,
          left: 48,
          right: 48,
          display: 'grid',
          gridTemplateColumns: isWide ? 'repeat(4, 1fr)' : 'repeat(2, 1fr)',
          gap: 16,
        }}
      >
        {cards.map((c) => (
          <div
            key={c.id}
            style={{
              padding: '10px 16px',
              borderRadius: 16,
              background: c.spec.ui.bg,
              border: `3px solid ${c.spec.ui.color}`,
              color: '#fff',
              textAlign: 'center',
            }}
          >
            <div style={{fontSize: 22, fontWeight: 900}}>{c.spec.name}</div>
            <div style={{fontSize: 14, fontWeight: 700, color: '#e2e8f0'}}>
              Voice: {c.spec.voice.geminiVoice} • Safe R: {c.spec.geometry.safeClearanceRadius}
            </div>
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};
