import React, {useMemo} from 'react';
import {clamp, easeInOutCubic, lerp, mulberry32} from '../../../src/utils';

interface AtmosphericDustProps {
  t: number;
  color?: string;
  count?: number;
}

/** Subtle volumetric floating atmospheric particles across scenes */
export const AtmosphericDust3D: React.FC<AtmosphericDustProps> = ({t, color = '#fde68a', count = 24}) => {
  const specs = useMemo(() => {
    const r = mulberry32(601);
    return Array.from({length: count}, (_, i) => ({
      x: (r() - 0.5) * 8.5,
      y: (r() - 0.5) * 10.5,
      z: -2.0 + r() * 4.5,
      rad: 0.024 + r() * 0.036,
      phase: i / count,
      speed: 0.35 + r() * 0.45,
    }));
  }, [count]);

  return (
    <group>
      {specs.map((s, i) => {
        const y = s.y + Math.sin(t * s.speed + s.phase * Math.PI * 2) * 0.55;
        const x = s.x + Math.cos(t * s.speed * 0.8 + i) * 0.25;
        return (
          <mesh key={i} position={[x, y, s.z]} scale={[s.rad, s.rad, s.rad]}>
            <sphereGeometry args={[1, 8, 6]} />
            <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.4} transparent opacity={0.42} />
          </mesh>
        );
      })}
    </group>
  );
};

interface PolyphenolIronSimProps {
  t: number;
  lt: number;
  mode: 'binding' | 'vitamin_c_convert';
}

/**
 * Scientifically accurate particle simulation:
 * - 'binding' (Scene 2): Golden-brown tea polyphenols bind to *some* metallic non-heme iron particles,
 *   making them less available while leaving *other* iron particles visibly unbound and free.
 * - 'vitamin_c_convert' (Scene 5): Golden Vitamin C particles convert ferric (Fe3+) particles into
 *   bright absorbable ferrous (Fe2+) particles moving toward the intestinal lining.
 */
export const PolyphenolIronSim3D: React.FC<PolyphenolIronSimProps> = ({t, lt, mode}) => {
  const ironSpecs = useMemo(() => {
    const r = mulberry32(711);
    return Array.from({length: 14}, (_, i) => ({
      id: i,
      // Only 7 of 14 iron particles interact with polyphenols; the other 7 remain unbound!
      binds: i < 7,
      baseX: -2.2 + (i % 7) * 0.72 + (r() - 0.5) * 0.25,
      baseY: (i < 7 ? 0.55 : -0.65) + (r() - 0.5) * 0.45,
      baseZ: 0.45 + (r() - 0.5) * 0.7,
      phase: r() * Math.PI * 2,
    }));
  }, []);

  if (mode === 'binding') {
    const bindP = easeInOutCubic(clamp((lt - 0.6) / 3.4));
    return (
      <group>
        {/* Warm intestinal lumen curve behind characters */}
        <mesh position={[0, 0.2, -3.2]} rotation={[0.1, 0, 0]}>
          <cylinderGeometry args={[4.4, 4.4, 14, 28, 1, true]} />
          <meshStandardMaterial color="#581427" roughness={0.62} side={1} />
        </mesh>

        {ironSpecs.map((p) => {
          const driftY = Math.sin(t * 2.1 + p.phase) * 0.16;
          const driftX = Math.cos(t * 1.6 + p.phase) * 0.12;
          const ix = p.baseX + driftX + (p.binds ? bindP * 0.25 : 0);
          const iy = p.baseY + driftY - (p.binds ? bindP * 0.22 : 0);

          // Polyphenol particle travels from Chai's tea stream (right) toward the binding iron particles
          const polyX = p.binds ? lerp(1.6 + (p.id % 3) * 0.25, ix + 0.13, bindP) : 2.1 + (p.id % 3) * 0.35;
          const polyY = p.binds ? lerp(1.2, iy + 0.08, bindP) : 0.8 + Math.sin(t * 2.4 + p.id) * 0.28;

          return (
            <group key={p.id}>
              {/* Metallic non-heme iron particle */}
              <mesh position={[ix, iy, p.baseZ]}>
                <sphereGeometry args={[0.11, 14, 12]} />
                <meshStandardMaterial
                  color={p.binds && bindP > 0.65 ? '#64748b' : '#cbd5e1'}
                  emissive={p.binds && bindP > 0.65 ? '#334155' : '#38bdf8'}
                  emissiveIntensity={p.binds && bindP > 0.65 ? 0.25 : 0.95}
                  metalness={0.85}
                  roughness={0.18}
                />
              </mesh>
              {/* Golden-brown tea polyphenol particle */}
              <mesh position={[polyX, polyY, p.baseZ + 0.06]}>
                <sphereGeometry args={[0.085, 12, 10]} />
                <meshStandardMaterial
                  color="#b45309"
                  emissive="#d97706"
                  emissiveIntensity={0.85}
                  roughness={0.32}
                />
              </mesh>
            </group>
          );
        })}
      </group>
    );
  }

  // mode === 'vitamin_c_convert': Golden Vitamin C helps convert Fe3+ -> Fe2+ moving toward lining
  const convP = easeInOutCubic(clamp((lt - 0.5) / 2.6));
  return (
    <group>
      {ironSpecs.slice(0, 10).map((p, idx) => {
        const u = clamp(convP - idx * 0.05);
        const ix = lerp(-0.8 + (idx % 5) * 0.55, 0.2 + (idx % 5) * 0.45, u);
        const iy = lerp(1.35 - Math.floor(idx / 5) * 0.85, -1.05, u);
        const converted = u > 0.35;
        return (
          <group key={p.id}>
            {/* Iron particle shifting from rust-amber Fe3+ to bright cyan-emerald Fe2+ */}
            <mesh position={[ix, iy, 0.65 + (idx % 2) * 0.25]}>
              <sphereGeometry args={[0.115, 16, 12]} />
              <meshStandardMaterial
                color={converted ? '#38bdf8' : '#d97706'}
                emissive={converted ? '#0ea5e9' : '#b45309'}
                emissiveIntensity={converted ? 1.55 : 0.7}
                metalness={0.78}
                roughness={0.18}
              />
            </mesh>
            {/* Golden Vitamin C helper spark */}
            <mesh position={[ix - 0.16, iy + 0.14 + Math.sin(t * 7 + idx) * 0.06, 0.72]}>
              <octahedronGeometry args={[0.068, 0]} />
              <meshStandardMaterial color="#fef08a" emissive="#ffd43b" emissiveIntensity={2.2} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
};
