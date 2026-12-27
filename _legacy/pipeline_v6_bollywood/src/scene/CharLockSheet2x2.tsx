import React from 'react';
import { ThreeCanvas } from '@remotion/three';
import { AbsoluteFill } from 'remotion';
import * as THREE from 'three';
import { ChaiBollywood3D } from '../components/ChaiBollywood3D';
import { IronBollywood3D } from '../components/IronBollywood3D';
import { VitaminCBollywood3D } from '../components/VitaminCBollywood3D';
import { RbcBollywood3D } from '../components/RbcBollywood3D';
import { StudioEnv3D } from '../components/StudioEnv3D';
import type { MouthParams } from '../../../src/types';

const SMILE_CLOSED: MouthParams = { open: 0.0, width: 1.0, round: 0, teeth: 0.8, tongue: 0, lipThickness: 0.015 };
const FROWN_CLOSED: MouthParams = { open: 0.0, width: 0.95, round: 0, teeth: 0, tongue: 0, lipThickness: 0.015 };
const RBC_SLIGHT_OPEN: MouthParams = { open: 0.24, width: 0.92, round: 0.2, teeth: 0.4, tongue: 0.5, lipThickness: 0.015 };

export const CharLockSheet2x2: React.FC = () => {
  const t = 1.2;

  return (
    <AbsoluteFill style={{ backgroundColor: '#eef2f6', fontFamily: 'Montserrat, Arial Black, sans-serif' }}>
      <ThreeCanvas
        width={1080}
        height={1350}
        camera={{ fov: 36, near: 0.1, far: 60, position: [0, 0.05, 8.8] }}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 0.94 }}
      >
        <color attach="background" args={['#dde3ec']} />
        <StudioEnv3D intensity={0.78} />

        {/* Clean 3-point Pixar studio cyclorama lighting */}
        <ambientLight intensity={0.42} color="#ffffff" />
        <directionalLight position={[4.5, 7.5, 6.5]} intensity={1.35} color="#fffcf5" />
        <directionalLight position={[-5.0, 3.5, 4.0]} intensity={0.65} color="#e0f2fe" />
        <directionalLight position={[0, 4.0, -6.0]} intensity={0.85} color="#ffffff" />

        {/* Top-Left: CHAI */}
        <group position={[-1.22, 1.32, 0]}>
          <ChaiBollywood3D
            position={[0, 0.05, 0]}
            rotation={[0.04, 0.16, 0]}
            scale={0.92}
            time={t}
            emotion="cocky"
            mouthParams={SMILE_CLOSED}
            isSpeaking={false}
            blink={0}
            pose="slide_shades"
          />
          <mesh position={[0, -1.04, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[1.15, 0.72, 1]}>
            <circleGeometry args={[0.62, 28]} />
            <meshBasicMaterial color="#cbd5e1" transparent opacity={0.55} />
          </mesh>
        </group>

        {/* Top-Right: IRON */}
        <group position={[1.22, 1.32, 0]}>
          <IronBollywood3D
            position={[0, 0.02, 0]}
            rotation={[0.02, -0.18, 0]}
            scale={0.90}
            time={t}
            emotion="annoyed"
            mouthParams={FROWN_CLOSED}
            isSpeaking={false}
            blink={0}
            pose="glare_annoyed"
            withCrate={false}
          />
          <mesh position={[0, -0.98, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[1.22, 0.72, 1]}>
            <circleGeometry args={[0.64, 28]} />
            <meshBasicMaterial color="#cbd5e1" transparent opacity={0.55} />
          </mesh>
        </group>

        {/* Bottom-Left: VITAMIN C */}
        <group position={[-1.22, -1.42, 0]}>
          <VitaminCBollywood3D
            position={[0, 0.02, 0]}
            rotation={[0.02, 0.14, 0]}
            scale={0.95}
            time={t}
            emotion="heroic"
            mouthParams={SMILE_CLOSED}
            isSpeaking={false}
            blink={0}
            pose="idle_hero"
          />
          <mesh position={[0, -0.99, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[1.2, 0.72, 1]}>
            <circleGeometry args={[0.62, 28]} />
            <meshBasicMaterial color="#cbd5e1" transparent opacity={0.55} />
          </mesh>
        </group>

        {/* Bottom-Right: RBC */}
        <group position={[1.22, -1.42, 0]}>
          <RbcBollywood3D
            position={[0, -0.05, 0]}
            rotation={[0.02, -0.14, 0]}
            scale={1.0}
            time={t}
            emotion="shock"
            mouthParams={RBC_SLIGHT_OPEN}
            isSpeaking={false}
            blink={0}
            pose="clipboard_scratch"
          />
          <mesh position={[0, -0.99, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[1.15, 0.72, 1]}>
            <circleGeometry args={[0.60, 28]} />
            <meshBasicMaterial color="#cbd5e1" transparent opacity={0.55} />
          </mesh>
        </group>
      </ThreeCanvas>

      {/* Clean 2x2 Quadrant Grid Lines & Locked Character Badges */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gridTemplateRows: '1fr 1fr',
        }}
      >
        {[
          { label: 'CHAI', sub: 'Fluted Glass · Wayfarers · Gold Watch', bg: '#78350f', border: '#f59e0b' },
          { label: 'IRON', sub: 'Riveted Steel · Bronze Fe · Boots', bg: '#334155', border: '#94a3b8' },
          { label: 'VITAMIN C', sub: 'Dimpled Lemon · C Clasp · Green Cape', bg: '#15803d', border: '#fde047' },
          { label: 'RBC', sub: 'Biconcave Cell · Worried Brows · Clipboard', bg: '#9f1239', border: '#fb7185' },
        ].map((item, idx) => (
          <div
            key={item.label}
            style={{
              borderRight: idx % 2 === 0 ? '2px solid rgba(148, 163, 184, 0.35)' : 'none',
              borderBottom: idx < 2 ? '2px solid rgba(148, 163, 184, 0.35)' : 'none',
              padding: '24px 28px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'flex-start',
              alignItems: 'center',
            }}
          >
            <div
              style={{
                backgroundColor: item.bg,
                border: `2.5px solid ${item.border}`,
                borderRadius: 999,
                padding: '6px 20px',
                color: '#ffffff',
                fontSize: 22,
                fontWeight: 900,
                letterSpacing: 1.4,
                boxShadow: '0 4px 14px rgba(15,23,42,0.18)',
              }}
            >
              {item.label}
            </div>
            <div
              style={{
                marginTop: 6,
                color: '#475569',
                fontSize: 15,
                fontWeight: 700,
                letterSpacing: 0.4,
              }}
            >
              {item.sub}
            </div>
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};
