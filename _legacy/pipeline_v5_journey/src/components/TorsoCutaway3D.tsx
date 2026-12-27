import React, {useMemo} from 'react';
import * as THREE from 'three';
import {CHAI_SPEC} from '../../../src/characters/bible';
import {clamp, lerp, mulberry32} from '../../../src/utils';

interface TorsoCutaway3DProps {
  t: number;
  sipProgress: number; // 0..1 falling sip progress down esophagus
  streamActive?: number; // 0..1 continuous amber stream into stomach pool
  portalOpen?: number; // 0..1 glowing vessel wall exit portal
  mode?: 'exterior' | 'interior';
}

/**
 * Translucent 3D anatomical torso cutaway + esophagus chute + amber stomach pool
 * + folded intestinal absorption wall with vessel entry portal.
 */
export const TorsoCutaway3D: React.FC<TorsoCutaway3DProps> = ({
  t,
  sipProgress,
  streamActive = 0,
  portalOpen = 0,
  mode = 'interior',
}) => {
  const M = CHAI_SPEC.materials;

  const chuteGeo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.6, 5.2, -0.4),
      new THREE.Vector3(-0.25, 3.3, -0.1),
      new THREE.Vector3(0.35, 1.5, 0.15),
      new THREE.Vector3(0.85, -0.45, 0.25),
    ]);
    return new THREE.TubeGeometry(curve, 28, 0.34, 16, false);
  }, []);

  const drops = useMemo(() => {
    const r = mulberry32(818);
    return Array.from({length: 10}, (_, i) => ({
      phase: i / 10,
      ox: (r() - 0.5) * 0.24,
      oz: (r() - 0.5) * 0.20,
      rad: 0.10 + r() * 0.08,
    }));
  }, []);

  const sipY = lerp(4.8, -0.85, clamp(sipProgress));
  const sipX = lerp(-0.5, 0.85, clamp(sipProgress));

  if (mode === 'exterior') {
    return (
      <group position={[-0.55, 0.55, -2.1]}>
        {/* Glowing internal esophagus & stomach silhouette rendered clearly inside */}
        <mesh position={[0.05, 1.05, 0.08]}>
          <cylinderGeometry args={[0.18, 0.22, 2.3, 16]} />
          <meshStandardMaterial color="#fb7185" emissive="#e11d48" emissiveIntensity={1.1} transparent opacity={0.88} />
        </mesh>
        <mesh position={[0.20, -0.35, 0.12]} scale={[1.25, 0.95, 0.8]}>
          <sphereGeometry args={[0.78, 24, 18]} />
          <meshStandardMaterial color="#f59e0b" emissive="#ea580c" emissiveIntensity={1.05} transparent opacity={0.86} />
        </mesh>
        {/* Translucent outer torso shell with depthWrite=false so digestive tract shines through */}
        <mesh position={[0, 0.1, 0]}>
          <capsuleGeometry args={[1.55, 2.35, 18, 32]} />
          <meshPhysicalMaterial
            color="#bae6fd"
            transparent
            opacity={0.22}
            roughness={0.18}
            clearcoat={1.0}
            depthWrite={false}
          />
        </mesh>
      </group>
    );
  }

  return (
    <group>
      {/* Translucent outer stomach/torso shell enclosing scene */}
      <mesh position={[0, 0.8, -2.5]} scale={[1.2, 1.3, 0.9]}>
        <sphereGeometry args={[6.8, 28, 20]} />
        <meshStandardMaterial color="#4a162c" roughness={0.68} side={THREE.BackSide} />
      </mesh>

      {/* Stomach floor & shimmering amber tea pool */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.52, -0.5]} receiveShadow>
        <planeGeometry args={[24, 24]} />
        <meshStandardMaterial color="#5c1d36" roughness={0.42} metalness={0.14} />
      </mesh>

      {/* Shimmering Amber Stomach Pool */}
      <group position={[0.65, -1.46, 0.35]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <circleGeometry args={[3.1, 40]} />
          <meshStandardMaterial
            color={M.teaColor}
            emissive="#b45309"
            emissiveIntensity={0.48 + Math.sin(t * 4) * 0.08}
            roughness={0.18}
            metalness={0.12}
            transparent
            opacity={0.86}
          />
        </mesh>
        {[0, 1, 2].map((ri) => {
          const rp = ((t * 0.65 + ri / 3) % 1);
          return (
            <mesh key={ri} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]} scale={[0.3 + rp * 2.5, 0.3 + rp * 2.5, 1]}>
              <ringGeometry args={[0.88, 0.96, 36]} />
              <meshStandardMaterial color="#fde68a" emissive="#f59e0b" emissiveIntensity={1.1} transparent opacity={(1 - rp) * 0.5} />
            </mesh>
          );
        })}
      </group>

      {/* Translucent Esophagus Chute */}
      <mesh geometry={chuteGeo}>
        <meshPhysicalMaterial color="#fda4af" transparent opacity={0.34} roughness={0.22} side={THREE.DoubleSide} />
      </mesh>

      {/* Falling Sip Blob (Beat 1 dive) */}
      {sipProgress > 0.02 && sipProgress < 0.98 && (
        <mesh position={[sipX, sipY, 0.28]} scale={[0.42, 0.65, 0.42]}>
          <sphereGeometry args={[1, 18, 14]} />
          <meshStandardMaterial color={M.teaColor} emissive="#f59e0b" emissiveIntensity={1.2} roughness={0.16} />
        </mesh>
      )}

      {/* Continuous Amber Tea Stream Droplets (Beat 2) */}
      {streamActive > 0.05 && drops.map((d, i) => {
        const p = (t * 1.15 + d.phase) % 1;
        const dx = lerp(-0.35, 0.85, p) + d.ox;
        const dy = lerp(4.1, -1.25, p);
        const sc = d.rad * streamActive;
        return (
          <mesh key={i} position={[dx, dy, 0.24 + d.oz]} scale={[sc, sc * 1.8, sc]}>
            <sphereGeometry args={[1, 12, 10]} />
            <meshStandardMaterial color="#f59e0b" emissive="#ea580c" emissiveIntensity={1.1} transparent opacity={0.85} />
          </mesh>
        );
      })}

      {/* Folded Mucosal Absorption Wall + Glowing Bloodstream Vessel Portal on Left/Back */}
      <group position={[-2.45, 0.2, -1.6]} rotation={[0, 0.48, 0]}>
        {[-2.2, -1.1, 0, 1.1, 2.2].map((vx, i) => (
          <mesh key={i} position={[vx, -0.4 + Math.sin(t * 2 + i) * 0.05, 0]} castShadow receiveShadow>
            <capsuleGeometry args={[0.52, 2.8, 12, 20]} />
            <meshStandardMaterial color={i % 2 === 0 ? '#be3b57' : '#9f2a46'} roughness={0.48} />
          </mesh>
        ))}

        {/* Glowing Vessel Wall Entry Valve / Portal */}
        <group position={[0.45, 0.0, 0.65]}>
          <mesh rotation={[0, 0, 0]}>
            <torusGeometry args={[1.18, 0.16, 14, 36]} />
            <meshStandardMaterial
              color={portalOpen > 0.4 ? '#34d399' : '#38bdf8'}
              emissive={portalOpen > 0.4 ? '#10b981' : '#0284c7'}
              emissiveIntensity={1.4 + portalOpen * 1.2}
              roughness={0.22}
            />
          </mesh>
          <mesh position={[0, 0, -0.05]}>
            <circleGeometry args={[1.08, 32]} />
            <meshStandardMaterial
              color={portalOpen > 0.4 ? '#6ee7b7' : '#0c4a6e'}
              emissive={portalOpen > 0.4 ? '#10b981' : '#0369a1'}
              emissiveIntensity={0.6 + portalOpen * 1.6}
              transparent
              opacity={0.78}
            />
          </mesh>
        </group>
      </group>
    </group>
  );
};
