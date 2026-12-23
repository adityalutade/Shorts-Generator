import React, {useMemo} from 'react';
import * as THREE from 'three';
import {easeInOutCubic} from '../utils';

interface StomachCorridorProps {
  t: number;
  portalOpen?: number; // 0 = closed, 1 = open
}

function makePortalSign(isOpen: boolean): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 768;
  c.height = 160;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#082038';
  ctx.fillRect(0, 0, 768, 160);
  ctx.strokeStyle = isOpen ? '#34d399' : '#38bdf8';
  ctx.lineWidth = 14;
  ctx.strokeRect(10, 10, 748, 140);
  ctx.fillStyle = isOpen ? '#6ee7b7' : '#bae6fd';
  ctx.font = 'bold 66px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(isOpen ? 'BLOODSTREAM OPEN' : 'BLOODSTREAM', 384, 84);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

export const StomachCorridor: React.FC<StomachCorridorProps> = ({t, portalOpen = 0}) => {
  const signClosed = useMemo(() => makePortalSign(false), []);
  const signOpen = useMemo(() => makePortalSign(true), []);
  const openAmt = easeInOutCubic(portalOpen);
  const isOpen = openAmt > 0.25;

  return (
    <group>
      {/* Glossy perspective floor with soft shadow receiver */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.52, -2]} receiveShadow>
        <planeGeometry args={[28, 34]} />
        <meshStandardMaterial color="#4a1f32" roughness={0.32} metalness={0.28} />
      </mesh>
      {/* Subtle glowing floor guide rails */}
      {[-1.7, 1.7].map((x, i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[x, -1.505, -2.5]}>
          <planeGeometry args={[0.08, 16]} />
          <meshStandardMaterial color="#38bdf8" emissive="#0ea5e9" emissiveIntensity={1.2} />
        </mesh>
      ))}

      {/* Repeating stylized 3D rounded stomach corridor arches */}
      {Array.from({length: 7}, (_, i) => {
        const z = 1.6 - i * 2.2;
        const pulse = Math.sin(t * 2.0 + i * 0.65) * 0.06;
        return (
          <group key={i} position={[0, 1.15, z]} scale={[1 + pulse * 0.3, 1 + pulse * 0.3, 1]}>
            <mesh rotation={[0, 0, 0]} castShadow receiveShadow>
              <torusGeometry args={[4.4 - i * 0.16, 0.42, 16, 40, Math.PI]} />
              <meshStandardMaterial color={i % 2 === 0 ? '#b84b62' : '#9c3a52'} roughness={0.55} metalness={0.08} />
            </mesh>
            {/* Warm rim light tube inside arch */}
            <mesh position={[0, 0, 0.34]}>
              <torusGeometry args={[4.0 - i * 0.16, 0.055, 10, 40, Math.PI]} />
              <meshStandardMaterial color="#fde68a" emissive="#f59e0b" emissiveIntensity={1.0 + Math.sin(t * 3 + i) * 0.25} />
            </mesh>
          </group>
        );
      })}

      {/* Back glowing "BLOODSTREAM" 3D security portal archway */}
      <group position={[0.25, 0.45, -3.9]}>
        {/* Outer brushed steel frame */}
        <mesh castShadow receiveShadow>
          <boxGeometry args={[2.95, 4.15, 0.45]} />
          <meshStandardMaterial color="#334155" metalness={0.78} roughness={0.28} />
        </mesh>
        {/* Glowing inner portal field */}
        <mesh position={[0, 0, 0.235]}>
          <planeGeometry args={[2.35, 3.55]} />
          <meshStandardMaterial
            color={isOpen ? '#6ee7b7' : '#38bdf8'}
            emissive={isOpen ? '#10b981' : '#0284c7'}
            emissiveIntensity={isOpen ? 2.2 : 1.3}
            roughness={0.12}
          />
        </mesh>
        {/* Parting sliding security doors */}
        <mesh position={[-0.6 - openAmt * 1.15, 0, 0.28]}>
          <boxGeometry args={[1.18, 3.52, 0.08]} />
          <meshPhysicalMaterial color="#0f172a" metalness={0.7} roughness={0.2} transparent opacity={0.58} />
        </mesh>
        <mesh position={[0.6 + openAmt * 1.15, 0, 0.28]}>
          <boxGeometry args={[1.18, 3.52, 0.08]} />
          <meshPhysicalMaterial color="#0f172a" metalness={0.7} roughness={0.2} transparent opacity={0.58} />
        </mesh>
        {/* Overhead neon sign */}
        <mesh position={[0, 2.48, 0.24]}>
          <boxGeometry args={[2.65, 0.56, 0.14]} />
          <meshStandardMaterial color="#082038" metalness={0.6} roughness={0.3} />
        </mesh>
        <mesh position={[0, 2.48, 0.32]}>
          <planeGeometry args={[2.52, 0.50]} />
          <meshStandardMaterial
            map={isOpen ? signOpen : signClosed}
            emissive={isOpen ? '#34d399' : '#38bdf8'}
            emissiveMap={isOpen ? signOpen : signClosed}
            emissiveIntensity={0.85}
          />
        </mesh>
      </group>
    </group>
  );
};
