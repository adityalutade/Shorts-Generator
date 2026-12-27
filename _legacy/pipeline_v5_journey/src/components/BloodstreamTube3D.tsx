import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Rbc3D} from '../../../src/components/Rbc3D';
import {MouthParams} from '../../../src/types';
import {lerp, mulberry32} from '../../../src/utils';

interface BloodstreamTube3DProps {
  t: number;
  sluggishMode: boolean; // true = sluggish RBCs with no O2 cargo (Beat 3), false = energized cargo carry (Beat 4)
  rbcMouth: MouthParams;
  flowSpeed?: number;
}

/**
 * Curved translucent crimson-glass bloodstream vessel tube with plasma particles and
 * Bible-locked Rbc3D sidekicks moving deterministically along the lumen.
 */
export const BloodstreamTube3D: React.FC<BloodstreamTube3DProps> = ({
  t,
  sluggishMode,
  rbcMouth,
  flowSpeed = 0.25,
}) => {
  const vesselGeo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-5.8, 0.35, -1.0),
      new THREE.Vector3(-1.8, -0.1, -0.2),
      new THREE.Vector3(1.8, 0.15, -0.2),
      new THREE.Vector3(5.8, -0.2, -1.0),
    ]);
    return new THREE.TubeGeometry(curve, 36, 3.15, 24, false);
  }, []);

  const particles = useMemo(() => {
    const r = mulberry32(909);
    return Array.from({length: 18}, (_, i) => ({
      phase: i / 18,
      y: (r() - 0.5) * 2.8,
      z: (r() - 0.5) * 1.8,
      rad: 0.055 + r() * 0.06,
    }));
  }, []);

  const speed = sluggishMode ? flowSpeed * 0.32 : flowSpeed * 1.45;
  const rbc1X = -0.82 + Math.sin(t * (sluggishMode ? 0.8 : 2.2)) * 0.24;
  const rbc1Y = sluggishMode ? -0.28 + Math.sin(t * 1.1) * 0.06 : 0.08 + Math.sin(t * 3.8) * 0.12;
  const rbc2X = 0.88 + Math.cos(t * (sluggishMode ? 0.7 : 2.0)) * 0.24;
  const rbc2Y = sluggishMode ? -0.42 + Math.cos(t * 1.0) * 0.06 : 0.14 + Math.cos(t * 3.6) * 0.12;

  return (
    <group>
      {/* Back-half curved bloodstream vessel wall so RBCs & glowing rings stay crisp */}
      <mesh geometry={vesselGeo}>
        <meshStandardMaterial
          color="#7f1d1d"
          emissive="#450a0a"
          emissiveIntensity={0.45}
          roughness={0.38}
          side={THREE.BackSide}
        />
      </mesh>

      {/* Luminous vessel wall rib rings */}
      {[-3.2, -1.6, 0.0, 1.6, 3.2].map((rx, i) => (
        <mesh key={i} position={[rx, 0, -0.25]} rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[3.05, 0.085, 10, 32]} />
          <meshStandardMaterial
            color={sluggishMode ? '#fb7185' : '#38bdf8'}
            emissive={sluggishMode ? '#be123c' : '#0ea5e9'}
            emissiveIntensity={sluggishMode ? 0.85 : 1.35}
            transparent
            opacity={0.70}
          />
        </mesh>
      ))}

      {/* Flowing plasma micro-spheres */}
      {particles.map((p, i) => {
        const u = (t * speed + p.phase) % 1;
        const px = lerp(-4.5, 4.5, u);
        return (
          <mesh key={i} position={[px, p.y, p.z]} scale={[p.rad, p.rad, p.rad]}>
            <sphereGeometry args={[1, 10, 8]} />
            <meshStandardMaterial
              color={sluggishMode ? '#fda4af' : '#bae6fd'}
              emissive={sluggishMode ? '#f43f5e' : '#38bdf8'}
              emissiveIntensity={1.2}
              transparent
              opacity={0.75}
            />
          </mesh>
        );
      })}

      {/* Primary & Secondary Bible-locked RBC sidekicks */}
      <Rbc3D
        t={sluggishMode ? t * 0.45 : t * 1.15}
        position={[rbc1X, rbc1Y, 0.35]}
        rotationY={sluggishMode ? 0.14 : 0.25}
        scale={0.88}
        emotion={sluggishMode ? 'panicked' : 'happy'}
        mouth={rbcMouth}
        carryCargo={!sluggishMode}
      />
      <Rbc3D
        t={sluggishMode ? t * 0.42 + 1.1 : t * 1.2 + 1.1}
        position={[rbc2X, rbc2Y, -0.30]}
        rotationY={sluggishMode ? -0.18 : -0.22}
        scale={0.78}
        emotion={sluggishMode ? 'annoyed' : 'heroic'}
        mouth={rbcMouth}
        carryCargo={!sluggishMode}
      />
    </group>
  );
};
