import React, {useMemo} from 'react';
import {clamp, easeInOutCubic, lerp, mulberry32} from '../../../src/utils';
import {MouthParams} from '../../../src/types';
import {RbcSidekick3D} from './RbcSidekick3D';

export const AtmosphericParticles3D: React.FC<{t: number; color?: string; count?: number}> = ({
  t,
  color = '#fde68a',
  count = 24,
}) => {
  const specs = useMemo(() => {
    const r = mulberry32(701);
    return Array.from({length: count}, (_, i) => ({
      x: (r() - 0.5) * 9.0,
      y: (r() - 0.5) * 10.5,
      z: -2.2 + r() * 4.5,
      rad: 0.025 + r() * 0.038,
      phase: i / count,
      speed: 0.4 + r() * 0.5,
    }));
  }, [count]);

  return (
    <group>
      {specs.map((s, i) => (
        <mesh
          key={i}
          position={[s.x + Math.cos(t * s.speed + i) * 0.28, s.y + Math.sin(t * s.speed + s.phase * 6.28) * 0.5, s.z]}
          scale={[s.rad, s.rad, s.rad]}
        >
          <sphereGeometry args={[1, 8, 6]} />
          <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.5} transparent opacity={0.45} />
        </mesh>
      ))}
    </group>
  );
};

export const PolyphenolGagSim3D: React.FC<{t: number; lt: number; mode: 'binding' | 'vitc'}> = ({t, lt, mode}) => {
  const specs = useMemo(() => {
    const r = mulberry32(722);
    return Array.from({length: 14}, (_, i) => ({
      id: i,
      binds: i < 7,
      bx: -2.0 + (i % 7) * 0.68 + (r() - 0.5) * 0.22,
      by: (i < 7 ? 0.65 : -0.55) + (r() - 0.5) * 0.4,
      bz: 0.4 + (r() - 0.5) * 0.6,
      phase: r() * 6.28,
    }));
  }, []);

  if (mode === 'binding') {
    const bindP = easeInOutCubic(clamp((lt - 0.4) / 2.8));
    return (
      <group>
        {specs.map((p) => {
          const wob = Math.sin(t * 2.8 + p.phase) * 0.16;
          const ix = p.bx + (p.binds ? bindP * 0.3 : Math.sin(t * 2 + p.id) * 0.15);
          const iy = p.by + wob;
          const px = p.binds ? lerp(1.5, ix + 0.14, bindP) : 1.8 + (p.id % 3) * 0.32;
          const py = p.binds ? lerp(1.1, iy + 0.08, bindP) : 0.7 + Math.sin(t * 2.5 + p.id) * 0.25;
          return (
            <group key={p.id}>
              <mesh position={[ix, iy, p.bz]}>
                <sphereGeometry args={[0.11, 14, 12]} />
                <meshStandardMaterial
                  color={p.binds && bindP > 0.6 ? '#64748b' : '#cbd5e1'}
                  emissive={p.binds && bindP > 0.6 ? '#334155' : '#38bdf8'}
                  emissiveIntensity={p.binds && bindP > 0.6 ? 0.25 : 1.0}
                  metalness={0.86}
                  roughness={0.18}
                />
              </mesh>
              <mesh position={[px, py, p.bz + 0.06]}>
                <sphereGeometry args={[0.085, 12, 10]} />
                <meshStandardMaterial color="#b45309" emissive="#f59e0b" emissiveIntensity={1.1} roughness={0.3} />
              </mesh>
            </group>
          );
        })}
      </group>
    );
  }

  const convP = easeInOutCubic(clamp((lt - 0.35) / 2.4));
  return (
    <group>
      {specs.slice(0, 10).map((p, idx) => {
        const u = clamp(convP - idx * 0.04);
        const ix = lerp(-0.9 + (idx % 5) * 0.52, 0.15 + (idx % 5) * 0.45, u);
        const iy = lerp(1.3 - Math.floor(idx / 5) * 0.8, -1.0, u);
        return (
          <group key={p.id}>
            <mesh position={[ix, iy, 0.65 + (idx % 2) * 0.25]}>
              <sphereGeometry args={[0.11, 14, 12]} />
              <meshStandardMaterial
                color={u > 0.3 ? '#38bdf8' : '#d97706'}
                emissive={u > 0.3 ? '#0ea5e9' : '#b45309'}
                emissiveIntensity={u > 0.3 ? 1.5 : 0.7}
                metalness={0.82}
                roughness={0.18}
              />
            </mesh>
            <mesh position={[ix - 0.15, iy + 0.14 + Math.sin(t * 7 + idx) * 0.06, 0.72]}>
              <octahedronGeometry args={[0.07, 0]} />
              <meshStandardMaterial color="#fef08a" emissive="#ffd43b" emissiveIntensity={2.4} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
};

export const FoodThaliStage3D: React.FC<{t: number}> = ({t}) => {
  const grains = useMemo(() => {
    const r = mulberry32(345);
    return Array.from({length: 14}, () => ({
      ox: (r() - 0.5) * 0.40,
      oz: (r() - 0.5) * 0.40,
      oy: r() * 0.05,
    }));
  }, []);

  const motes = useMemo(() => {
    const r = mulberry32(456);
    return Array.from({length: 12}, (_, i) => ({
      phase: i / 12,
      bx: -1.6 + (i % 6) * 0.64,
      bz: (r() - 0.5) * 0.75,
    }));
  }, []);

  return (
    <group position={[0, -0.62, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.95, 0]} receiveShadow>
        <planeGeometry args={[20, 20]} />
        <meshStandardMaterial color="#27141f" roughness={0.55} />
      </mesh>
      <mesh position={[0, -0.90, 0.25]} receiveShadow castShadow>
        <cylinderGeometry args={[2.55, 2.35, 0.08, 44]} />
        <meshStandardMaterial color="#b45309" metalness={0.72} roughness={0.28} />
      </mesh>

      {/* Dal */}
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

      {/* Chana */}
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

      {/* Rajma */}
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

      {/* Green Beans */}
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

      {/* Leafy Greens */}
      <group position={[-0.18, -0.68, -0.58]}>
        {[-0.26, 0, 0.26].map((lx, i) => (
          <mesh key={i} position={[lx, 0.18 + (i === 1 ? 0.06 : 0), i === 1 ? 0.08 : -0.04]} rotation={[0.52, lx * 0.9, lx * 0.5]} scale={[0.95, 0.16, 1.45]} castShadow>
            <sphereGeometry args={[0.32, 14, 10]} />
            <meshStandardMaterial color={i === 1 ? '#15803d' : '#22c55e'} roughness={0.36} />
          </mesh>
        ))}
      </group>

      {/* Iron-Fortified Foods */}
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
        <mesh position={[0, 0.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.53, 0.028, 8, 28]} />
          <meshStandardMaterial color="#38bdf8" emissive="#0ea5e9" emissiveIntensity={1.2} />
        </mesh>
      </group>

      {motes.map((m, i) => {
        const p = (t * 0.44 + m.phase) % 1;
        return (
          <mesh key={i} position={[m.bx, lerp(-0.4, 0.55, p), m.bz + 0.3]}>
            <sphereGeometry args={[0.068, 12, 10]} />
            <meshStandardMaterial color="#e2e8f0" emissive="#38bdf8" emissiveIntensity={1.2} metalness={0.85} roughness={0.18} transparent opacity={Math.sin(p * Math.PI) * 0.9} />
          </mesh>
        );
      })}
    </group>
  );
};

export const IntestineComedyStage3D: React.FC<{
  t: number;
  rbcMouth: MouthParams;
  enhancedUptake?: boolean;
  showSpeakingRbc?: boolean;
}> = ({t, rbcMouth, enhancedUptake = false, showSpeakingRbc = false}) => {
  const particleCount = enhancedUptake ? 14 : 7;
  const streams = useMemo(() => {
    const r = mulberry32(818);
    return Array.from({length: 14}, (_, i) => ({
      phase: i / 14,
      villusIdx: i % 5,
      ox: (r() - 0.5) * 0.16,
      oz: (r() - 0.5) * 0.24,
    }));
  }, []);
  const villi = [-2.2, -1.1, 0.0, 1.1, 2.2];

  return (
    <group>
      <mesh position={[0, 1.4, -3.4]}>
        <planeGeometry args={[18, 12]} />
        <meshStandardMaterial color="#4a1426" roughness={0.62} />
      </mesh>

      <group position={[0, -0.35, 0]}>
        {villi.map((vx, i) => (
          <group key={i} position={[vx, 0, -0.25]} rotation={[0, 0, Math.sin(t * 2.2 + i) * 0.04]}>
            <mesh position={[0, 0.48, 0]} castShadow receiveShadow>
              <capsuleGeometry args={[0.38, 0.95, 12, 20]} />
              <meshStandardMaterial color="#be3b57" roughness={0.44} />
            </mesh>
            {[-0.24, 0.0, 0.24].map((ex, j) => (
              <mesh key={j} position={[ex * 0.95, 0.95 - Math.abs(ex) * 0.45, 0.24]} castShadow>
                <boxGeometry args={[0.20, 0.24, 0.20]} />
                <meshStandardMaterial color={enhancedUptake ? '#fb7185' : '#e11d48'} emissive={enhancedUptake ? '#f59e0b' : '#881337'} emissiveIntensity={enhancedUptake ? 0.35 : 0.18} roughness={0.32} />
              </mesh>
            ))}
          </group>
        ))}
        <mesh position={[0, -0.28, -0.25]} receiveShadow>
          <boxGeometry args={[11, 0.42, 2.4]} />
          <meshStandardMaterial color="#9f1239" roughness={0.5} />
        </mesh>
      </group>

      {/* Unobstructed Submucosal Capillary Bloodstream */}
      <group position={[0, -1.65, 0.0]}>
        <mesh position={[0, 0, -0.9]}>
          <planeGeometry args={[14, 2.05]} />
          <meshStandardMaterial color="#580b1f" emissive="#2a050f" emissiveIntensity={0.45} roughness={0.35} />
        </mesh>
        <mesh position={[0, 1.0, -0.25]}>
          <boxGeometry args={[13, 0.14, 0.4]} />
          <meshStandardMaterial color="#be123c" roughness={0.38} />
        </mesh>
        <mesh position={[0, -1.0, -0.25]}>
          <boxGeometry args={[13, 0.14, 0.4]} />
          <meshStandardMaterial color="#be123c" roughness={0.38} />
        </mesh>
        {showSpeakingRbc ? (
          <RbcSidekick3D
            t={t}
            position={[0.05 + Math.sin(t * 1.4) * 0.35, -0.02, 0.38]}
            rotationY={0.12}
            scale={0.70}
            pose="cheer"
            emotion="happy"
            mouth={rbcMouth}
            carryCargo={true}
          />
        ) : (
          [-1.55, 1.25].map((rx, idx) => {
            const flowX = ((rx + t * 0.95 + 3.2) % 6.4) - 3.2;
            return (
              <RbcSidekick3D
                key={idx}
                t={t + idx * 1.4}
                position={[flowX, -0.04 + Math.sin(t * 2.5 + idx) * 0.06, 0.35]}
                rotationY={0.14}
                scale={0.62}
                pose="cheerful"
                emotion="happy"
                mouth={rbcMouth}
                carryCargo={true}
              />
            );
          })
        )}
      </group>

      {streams.slice(0, particleCount).map((p, idx) => {
        const u = (t * (enhancedUptake ? 0.58 : 0.40) + p.phase) % 1;
        const vx = villi[p.villusIdx] + p.ox;
        const px = u < 0.72 ? vx : lerp(vx, vx + 1.45, (u - 0.72) / 0.28);
        const py = u < 0.35 ? lerp(2.15, 0.65, u / 0.35) : u < 0.72 ? lerp(0.65, -1.25, (u - 0.35) / 0.37) : lerp(-1.25, -1.65, (u - 0.72) / 0.28);
        return (
          <mesh key={idx} position={[px, py, 0.52 + p.oz]}>
            <sphereGeometry args={[enhancedUptake ? 0.084 : 0.072, 12, 10]} />
            <meshStandardMaterial color={enhancedUptake ? '#6ee7b7' : '#e2e8f0'} emissive={enhancedUptake ? '#10b981' : '#38bdf8'} emissiveIntensity={enhancedUptake ? 1.5 : 1.15} metalness={0.82} roughness={0.16} />
          </mesh>
        );
      })}
    </group>
  );
};

export const ClockStandoff3D: React.FC<{t: number; position: [number, number, number]; sweepProgress: number; scale?: number}> = ({
  t,
  position,
  sweepProgress,
  scale = 1,
}) => {
  const p = easeInOutCubic(clamp(sweepProgress));
  return (
    <group position={[position[0], position[1] + Math.sin(t * 2.8) * 0.05, position[2]]} rotation={[0.04, 0.14, 0]} scale={[scale, scale, scale]}>
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.06, 1.06, 0.24, 40]} />
        <meshStandardMaterial color="#e2e8f0" metalness={0.85} roughness={0.2} />
      </mesh>
      <mesh position={[0, 0, 0.09]}>
        <torusGeometry args={[1.06, 0.06, 12, 40]} />
        <meshStandardMaterial color="#ffd43b" emissive="#f59e0b" emissiveIntensity={1.25} />
      </mesh>
      <mesh position={[0, 0, 0.125]}>
        <circleGeometry args={[0.92, 40]} />
        <meshStandardMaterial color="#0f172a" roughness={0.25} />
      </mesh>
      {Array.from({length: 12}, (_, i) => {
        const ang = (i / 12) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.sin(ang) * 0.76, Math.cos(ang) * 0.76, 0.135]} rotation={[0, 0, -ang]}>
            <boxGeometry args={[i % 3 === 0 ? 0.065 : 0.032, i % 3 === 0 ? 0.14 : 0.08, 0.02]} />
            <meshStandardMaterial color={i === 0 ? '#ffd43b' : '#f8fafc'} emissive={i === 0 ? '#f59e0b' : '#000000'} emissiveIntensity={0.9} />
          </mesh>
        );
      })}
      <group position={[0, 0, 0.15]} rotation={[0, 0, -p * Math.PI * 2]}>
        <mesh position={[0, 0.29, 0]}>
          <boxGeometry args={[0.055, 0.58, 0.03]} />
          <meshStandardMaterial color="#ffd43b" emissive="#f59e0b" emissiveIntensity={1.1} />
        </mesh>
      </group>
      <group position={[0, 0, 0.17]} rotation={[0, 0, -p * (Math.PI / 6)]}>
        <mesh position={[0, 0.20, 0]}>
          <boxGeometry args={[0.072, 0.40, 0.03]} />
          <meshStandardMaterial color="#38bdf8" emissive="#0ea5e9" emissiveIntensity={0.95} />
        </mesh>
      </group>
      <mesh position={[0, 0, 0.19]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.07, 0.07, 0.04, 16]} />
        <meshStandardMaterial color="#ffd43b" emissive="#f59e0b" emissiveIntensity={1.2} />
      </mesh>
    </group>
  );
};
