import React, {useMemo} from 'react';
import {Rbc3D} from '../../../src/components/Rbc3D';
import {MouthParams} from '../../../src/types';
import {lerp, mulberry32} from '../../../src/utils';

interface SmallIntestine3DProps {
  t: number;
  rbcMouth: MouthParams;
  enhancedUptake?: boolean; // true in Scene 5 (Vitamin C improves Fe2+ absorption)
}

/**
 * Scientifically accurate Duodenum / Upper Jejunum Cross-Section:
 * - Upper intestinal lumen with mucosal folds
 * - Detailed 3D intestinal villi lined with simplified columnar enterocytes (absorptive cells)
 * - Submucosal capillary bloodstream below with healthy, unobstructed Rbc3D cells
 * - Available iron particles pass through the enterocytes into normal circulation
 */
export const SmallIntestine3D: React.FC<SmallIntestine3DProps> = ({
  t,
  rbcMouth,
  enhancedUptake = false,
}) => {
  const particleCount = enhancedUptake ? 14 : 7;
  const ironStreams = useMemo(() => {
    const r = mulberry32(808);
    return Array.from({length: 14}, (_, i) => ({
      phase: i / 14,
      villusIdx: i % 5,
      ox: (r() - 0.5) * 0.16,
      oz: (r() - 0.5) * 0.25,
    }));
  }, []);

  const villiPositions = [-2.2, -1.1, 0.0, 1.1, 2.2];

  return (
    <group>
      {/* Upper intestinal lumen wall backdrop */}
      <mesh position={[0, 1.4, -3.4]}>
        <planeGeometry args={[18, 12]} />
        <meshStandardMaterial color="#4a1426" roughness={0.62} />
      </mesh>

      {/* Intestinal Villi Projections + Enterocytes (simplified absorptive cells) */}
      <group position={[0, -0.35, 0]}>
        {villiPositions.map((vx, i) => {
          const sway = Math.sin(t * 2.2 + i * 0.9) * 0.04;
          return (
            <group key={i} position={[vx, 0, -0.25]} rotation={[0, 0, sway]}>
              {/* Core villus projection */}
              <mesh position={[0, 0.48, 0]} castShadow receiveShadow>
                <capsuleGeometry args={[0.38, 0.95, 12, 20]} />
                <meshStandardMaterial color="#be3b57" roughness={0.44} />
              </mesh>
              {/* Simplified Enterocyte absorptive cell caps lining the villus border */}
              {[-0.24, 0.0, 0.24].map((ex, j) => (
                <mesh
                  key={j}
                  position={[ex * 0.95, 0.95 - Math.abs(ex) * 0.45, 0.24]}
                  castShadow
                >
                  <boxGeometry args={[0.20, 0.24, 0.20]} />
                  <meshStandardMaterial
                    color={enhancedUptake ? '#fb7185' : '#e11d48'}
                    emissive={enhancedUptake ? '#f59e0b' : '#881337'}
                    emissiveIntensity={enhancedUptake ? 0.35 : 0.18}
                    roughness={0.32}
                  />
                </mesh>
              ))}
            </group>
          );
        })}

        {/* Continuous mucosal base layer separating lumen from capillary */}
        <mesh position={[0, -0.28, -0.25]} receiveShadow>
          <boxGeometry args={[11, 0.42, 2.4]} />
          <meshStandardMaterial color="#9f1239" roughness={0.5} />
        </mesh>
      </group>

      {/* Submucosal Capillary / Bloodstream below the intestinal lining */}
      <group position={[0, -1.65, 0.0]}>
        {/* Capillary backdrop wall placed cleanly behind RBCs (z = -0.9) */}
        <mesh position={[0, 0, -0.9]}>
          <planeGeometry args={[14, 2.05]} />
          <meshStandardMaterial color="#580b1f" emissive="#2a050f" emissiveIntensity={0.45} roughness={0.35} />
        </mesh>
        {/* Top & bottom endothelial vessel borders */}
        <mesh position={[0, 1.0, -0.25]}>
          <boxGeometry args={[13, 0.14, 0.4]} />
          <meshStandardMaterial color="#be123c" roughness={0.38} />
        </mesh>
        <mesh position={[0, -1.0, -0.25]}>
          <boxGeometry args={[13, 0.14, 0.4]} />
          <meshStandardMaterial color="#be123c" roughness={0.38} />
        </mesh>
        {/* Healthy, unobstructed Rbc3D cells flowing smoothly left-to-right */}
        {[-1.55, 1.25].map((rx, idx) => {
          const flowX = ((rx + t * 0.95 + 3.2) % 6.4) - 3.2;
          return (
            <Rbc3D
              key={idx}
              t={t + idx * 1.4}
              position={[flowX, -0.04 + Math.sin(t * 2.5 + idx) * 0.06, 0.35]}
              rotationY={0.14}
              scale={0.62}
              emotion="happy"
              mouth={rbcMouth}
              carryCargo={true}
            />
          );
        })}
      </group>

      {/* Available Iron Particles passing from lumen -> through enterocytes -> into bloodstream */}
      {ironStreams.slice(0, particleCount).map((p, idx) => {
        const u = (t * (enhancedUptake ? 0.55 : 0.38) + p.phase) % 1;
        const vx = villiPositions[p.villusIdx] + p.ox;
        const px = u < 0.72 ? vx : lerp(vx, vx + 1.45, (u - 0.72) / 0.28);
        const py =
          u < 0.35
            ? lerp(2.15, 0.65, u / 0.35) // Approaching villus enterocytes
            : u < 0.72
              ? lerp(0.65, -1.25, (u - 0.35) / 0.37) // Passing through enterocyte cell into vessel
              : lerp(-1.25, -1.65, (u - 0.72) / 0.28); // Transported smoothly in circulation

        return (
          <mesh key={idx} position={[px, py, 0.52 + p.oz]}>
            <sphereGeometry args={[enhancedUptake ? 0.082 : 0.072, 12, 10]} />
            <meshStandardMaterial
              color={enhancedUptake ? '#6ee7b7' : '#e2e8f0'}
              emissive={enhancedUptake ? '#10b981' : '#38bdf8'}
              emissiveIntensity={enhancedUptake ? 1.5 : 1.15}
              metalness={0.82}
              roughness={0.16}
            />
          </mesh>
        );
      })}
    </group>
  );
};
