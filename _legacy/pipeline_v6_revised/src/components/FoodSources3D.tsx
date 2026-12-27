import React, {useMemo} from 'react';
import {lerp, mulberry32} from '../../../src/utils';

interface FoodSources3DProps {
  t: number;
  lt: number;
}

/**
 * Scene 3: Cinematic 3D showcase of Indian plant & fortified non-heme iron food sources:
 * Dal, Chana, Rajma, Green Beans, Leafy Greens (Palak), and Iron-Fortified Foods,
 * with subtle metallic non-heme iron particles rising gently from each dish.
 */
export const FoodSources3D: React.FC<FoodSources3DProps> = ({t, lt}) => {
  const grains = useMemo(() => {
    const r = mulberry32(333);
    return Array.from({length: 14}, () => ({
      ox: (r() - 0.5) * 0.42,
      oz: (r() - 0.5) * 0.42,
      oy: r() * 0.05,
    }));
  }, []);

  const ironMotes = useMemo(() => {
    const r = mulberry32(444);
    return Array.from({length: 12}, (_, i) => ({
      phase: i / 12,
      bx: -1.7 + (i % 6) * 0.68,
      bz: (r() - 0.5) * 0.8,
    }));
  }, []);

  const glide = Math.sin(lt * 0.9) * 0.06;

  return (
    <group position={[0, -0.55 + glide, 0]}>
      {/* Warm dark stone table */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.95, 0]} receiveShadow>
        <planeGeometry args={[20, 20]} />
        <meshStandardMaterial color="#27141f" roughness={0.55} metalness={0.14} />
      </mesh>

      {/* Brass serving tray */}
      <mesh position={[0, -0.90, 0.25]} receiveShadow castShadow>
        <cylinderGeometry args={[2.55, 2.35, 0.08, 44]} />
        <meshStandardMaterial color="#b45309" metalness={0.72} roughness={0.28} />
      </mesh>

      {/* 1. DAL (Yellow Lentils Bowl — front left) */}
      <group position={[-1.32, -0.68, 0.82]}>
        <mesh castShadow receiveShadow>
          <cylinderGeometry args={[0.52, 0.36, 0.32, 24]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.82} roughness={0.22} />
        </mesh>
        <mesh position={[0, 0.165, 0]}>
          <cylinderGeometry args={[0.48, 0.45, 0.06, 24]} />
          <meshStandardMaterial color="#f59e0b" emissive="#b45309" emissiveIntensity={0.25} roughness={0.38} />
        </mesh>
      </group>

      {/* 2. CHANA (Chickpeas Bowl — front center) */}
      <group position={[0.0, -0.68, 1.05]}>
        <mesh castShadow receiveShadow>
          <cylinderGeometry args={[0.50, 0.35, 0.30, 24]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.35} />
        </mesh>
        <mesh position={[0, 0.13, 0]}>
          <cylinderGeometry args={[0.44, 0.42, 0.04, 24]} />
          <meshStandardMaterial color="#92400e" roughness={0.6} />
        </mesh>
        {grains.map((g, i) => (
          <mesh key={i} position={[g.ox, 0.16 + g.oy, g.oz]} castShadow>
            <sphereGeometry args={[0.082, 10, 8]} />
            <meshStandardMaterial color="#eab308" roughness={0.5} />
          </mesh>
        ))}
      </group>

      {/* 3. RAJMA (Kidney Beans Bowl — front right) */}
      <group position={[1.32, -0.68, 0.82]}>
        <mesh castShadow receiveShadow>
          <cylinderGeometry args={[0.52, 0.36, 0.32, 24]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.82} roughness={0.22} />
        </mesh>
        <mesh position={[0, 0.13, 0]}>
          <cylinderGeometry args={[0.45, 0.42, 0.04, 24]} />
          <meshStandardMaterial color="#450a0a" roughness={0.5} />
        </mesh>
        {grains.map((g, i) => (
          <mesh key={i} position={[g.ox, 0.165 + g.oy, g.oz]} scale={[1.35, 0.85, 0.85]} rotation={[0, i, 0]} castShadow>
            <sphereGeometry args={[0.074, 10, 8]} />
            <meshStandardMaterial color="#991b1b" roughness={0.28} />
          </mesh>
        ))}
      </group>

      {/* 4. GREEN BEANS (Back left) */}
      <group position={[-1.42, -0.74, -0.45]}>
        <mesh castShadow>
          <boxGeometry args={[0.92, 0.10, 0.56]} />
          <meshStandardMaterial color="#78350f" roughness={0.62} />
        </mesh>
        {[-0.22, -0.07, 0.08, 0.22].map((bz, i) => (
          <mesh key={i} position={[0, 0.10, bz]} rotation={[0, 0.12 * (i - 1.5), Math.PI / 2]} castShadow>
            <capsuleGeometry args={[0.048, 0.64, 6, 10]} />
            <meshStandardMaterial color="#16a34a" roughness={0.34} />
          </mesh>
        ))}
      </group>

      {/* 5. LEAFY GREENS / PALAK (Back center-left) */}
      <group position={[-0.18, -0.68, -0.58]}>
        {[-0.26, 0, 0.26].map((lx, i) => (
          <mesh key={i} position={[lx, 0.18 + (i === 1 ? 0.06 : 0), i === 1 ? 0.08 : -0.04]} rotation={[0.52, lx * 0.9, lx * 0.5]} scale={[0.95, 0.16, 1.45]} castShadow>
            <sphereGeometry args={[0.32, 14, 10]} />
            <meshStandardMaterial color={i === 1 ? '#15803d' : '#22c55e'} roughness={0.36} />
          </mesh>
        ))}
      </group>

      {/* 6. IRON-FORTIFIED FOODS (Cereal/Atta Bowl — back right) */}
      <group position={[1.22, -0.66, -0.48]}>
        <mesh castShadow receiveShadow>
          <cylinderGeometry args={[0.52, 0.38, 0.34, 24]} />
          <meshStandardMaterial color="#0f172a" roughness={0.32} />
        </mesh>
        <mesh position={[0, 0.175, 0]}>
          <cylinderGeometry args={[0.47, 0.44, 0.06, 24]} />
          <meshStandardMaterial color="#fef3c7" roughness={0.55} />
        </mesh>
        {grains.slice(0, 8).map((g, i) => (
          <mesh key={i} position={[g.ox * 0.85, 0.20 + g.oy, g.oz * 0.85]} castShadow>
            <sphereGeometry args={[0.065, 10, 8]} />
            <meshStandardMaterial color="#fde68a" roughness={0.45} />
          </mesh>
        ))}
        {/* Subtle metallic fortification ring */}
        <mesh position={[0, 0.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.53, 0.028, 8, 28]} />
          <meshStandardMaterial color="#38bdf8" emissive="#0ea5e9" emissiveIntensity={1.2} />
        </mesh>
      </group>

      {/* Subtle metallic non-heme iron particles rising gently from the foods */}
      {ironMotes.map((m, i) => {
        const p = (t * 0.42 + m.phase) % 1;
        const py = lerp(-0.42, 0.55, p);
        return (
          <mesh key={i} position={[m.bx, py, m.bz + 0.3]}>
            <sphereGeometry args={[0.068, 12, 10]} />
            <meshStandardMaterial
              color="#e2e8f0"
              emissive="#38bdf8"
              emissiveIntensity={1.1}
              metalness={0.85}
              roughness={0.18}
              transparent
              opacity={Math.sin(p * Math.PI) * 0.9}
            />
          </mesh>
        );
      })}
    </group>
  );
};
