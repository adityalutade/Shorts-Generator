import React, { useMemo } from 'react';
import * as THREE from 'three';
import { clamp, lerp, smoothstep } from '../../../src/utils';

function makeSignTexture(
  title: string,
  subtitle: string,
  bg: string,
  border: string,
  fg: string,
  subFg = '#fef08a',
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 768;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 768, 256);
  ctx.strokeStyle = border;
  ctx.lineWidth = 14;
  ctx.strokeRect(10, 10, 748, 236);

  ctx.fillStyle = fg;
  ctx.font = '900 72px Montserrat, Arial Black, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 384, subtitle ? 98 : 128);

  if (subtitle) {
    ctx.fillStyle = subFg;
    ctx.font = '800 38px Montserrat, Arial, sans-serif';
    ctx.fillText(subtitle, 384, 178);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

function makeClockDialTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#fffbeb';
  ctx.beginPath();
  ctx.arc(256, 256, 240, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 18;
  ctx.stroke();

  for (let i = 0; i < 12; i++) {
    const ang = (i / 12) * Math.PI * 2 - Math.PI / 2;
    const r1 = i % 3 === 0 ? 182 : 198;
    const r2 = 222;
    ctx.strokeStyle = i % 3 === 0 ? '#78350f' : '#b45309';
    ctx.lineWidth = i % 3 === 0 ? 10 : 5;
    ctx.beginPath();
    ctx.moveTo(256 + Math.cos(ang) * r1, 256 + Math.sin(ang) * r1);
    ctx.lineTo(256 + Math.cos(ang) * r2, 256 + Math.sin(ang) * r2);
    ctx.stroke();
  }

  ctx.fillStyle = '#b45309';
  ctx.font = '900 44px Montserrat, Arial Black, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('1-HOUR', 256, 170);
  ctx.fillStyle = '#15803d';
  ctx.fillText('GAP', 256, 368);

  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

export const IntakeKulhadCutaway3D: React.FC<{
  time: number;
  sceneStart: number;
  sceneEnd: number;
}> = ({ time, sceneStart, sceneEnd }) => {
  const localT = clamp(time - sceneStart, 0, sceneEnd - sceneStart);
  const progress = localT / Math.max(0.1, sceneEnd - sceneStart);
  const cupLift = smoothstep(0.08, 0.42, progress);
  const sipDrop = smoothstep(0.40, 0.92, progress);

  const cupY = lerp(-0.55, 0.65, cupLift);
  const cupTilt = lerp(0, -0.58, smoothstep(0.28, 0.55, progress));

  return (
    <group>
      {/* Warm terracotta backdrop plane */}
      <mesh position={[0, 0, -4.5]}>
        <planeGeometry args={[18, 22]} />
        <meshStandardMaterial color="#3b160e" roughness={0.9} />
      </mesh>

      {/* Wooden Indian lunch table */}
      <mesh position={[0, -1.65, -0.2]}>
        <boxGeometry args={[8.5, 0.35, 5.0]} />
        <meshStandardMaterial color="#7c2d12" roughness={0.65} />
      </mesh>

      {/* Steel Thali Plate (Dal, Palak, Roti) */}
      <group position={[-0.75, -1.42, 0.35]}>
        <mesh>
          <cylinderGeometry args={[1.05, 0.95, 0.08, 32]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.22} />
        </mesh>
        {/* Yellow Dal Tadka katori */}
        <group position={[-0.36, 0.12, -0.22]}>
          <mesh>
            <cylinderGeometry args={[0.28, 0.22, 0.16, 20]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.8} roughness={0.25} />
          </mesh>
          <mesh position={[0, 0.06, 0]}>
            <cylinderGeometry args={[0.25, 0.25, 0.05, 20]} />
            <meshStandardMaterial color="#f59e0b" roughness={0.35} />
          </mesh>
        </group>
        {/* Green Palak katori */}
        <group position={[0.36, 0.12, -0.22]}>
          <mesh>
            <cylinderGeometry args={[0.28, 0.22, 0.16, 20]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.8} roughness={0.25} />
          </mesh>
          <mesh position={[0, 0.06, 0]}>
            <cylinderGeometry args={[0.25, 0.25, 0.05, 20]} />
            <meshStandardMaterial color="#15803d" roughness={0.45} />
          </mesh>
        </group>
        {/* Stacked Rotis */}
        <mesh position={[0.02, 0.08, 0.36]}>
          <cylinderGeometry args={[0.42, 0.42, 0.06, 24]} />
          <meshStandardMaterial color="#eab308" roughness={0.75} />
        </mesh>
      </group>

      {/* Steaming Earthen Kulhad + Animated Pour */}
      <group position={[0.85, cupY, 0.45]} rotation={[0, 0, cupTilt]}>
        <mesh>
          <cylinderGeometry args={[0.42, 0.28, 0.85, 24]} />
          <meshStandardMaterial color="#b45309" roughness={0.82} />
        </mesh>
        <mesh position={[0, 0.34, 0]}>
          <cylinderGeometry args={[0.38, 0.38, 0.12, 20]} />
          <meshStandardMaterial color="#d97706" emissive="#92400e" emissiveIntensity={0.2} roughness={0.25} />
        </mesh>
        {/* Stylized hand fingers gripping kulhad */}
        <mesh position={[0.42, -0.05, 0]} scale={[1.2, 0.7, 0.8]}>
          <sphereGeometry args={[0.24, 12, 12]} />
          <meshStandardMaterial color="#d99b66" roughness={0.6} />
        </mesh>
      </group>

      {/* Frosted Translucent Torso Cutaway silhouette appearing for stomach dive */}
      <group position={[0, -0.15, -1.35]} scale={lerp(0.65, 1.35, sipDrop)}>
        <mesh>
          <capsuleGeometry args={[1.25, 1.95, 12, 24]} />
          <meshPhysicalMaterial
            color="#fda4af"
            transparent
            opacity={0.22}
            roughness={0.2}
            depthWrite={false}
          />
        </mesh>
        {/* Glowing digestive dive funnel */}
        <mesh position={[0, -0.35, 0.1]} rotation={[0, 0, 0]}>
          <cylinderGeometry args={[0.45, 0.82, 1.8, 24, 1, true]} />
          <meshStandardMaterial
            color="#fb923c"
            emissive="#ea580c"
            emissiveIntensity={0.4}
            transparent
            opacity={0.35}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      </group>

      {/* Amber falling chai droplets diving toward stomach */}
      {[0, 1, 2, 3, 4].map((idx) => {
        const dropT = (sipDrop * 1.4 - idx * 0.14);
        const y = lerp(0.55, -2.1, clamp(dropT, 0, 1));
        const vis = dropT > 0 && dropT < 1.05 ? 1 : 0;
        return (
          <mesh key={idx} position={[0.18 + Math.sin(idx * 2) * 0.14, y, 0.1]} scale={0.14 * vis}>
            <sphereGeometry args={[1, 12, 12]} />
            <meshStandardMaterial color="#d97706" emissive="#b45309" emissiveIntensity={0.4} roughness={0.2} />
          </mesh>
        );
      })}
    </group>
  );
};

export const SharedAbsorptionGateHighway3D: React.FC<{
  time: number;
  ropeBroken: boolean;
  breakTime: number;
  crateInBloodstream: boolean;
  crateSlideProgress: number;
}> = ({ time, ropeBroken, breakTime, crateInBloodstream, crateSlideProgress }) => {
  const gateTex = useMemo(
    () => makeSignTexture('ABSORPTION GATE', 'DUODENUM CHECKPOINT', '#0f172a', '#38bdf8', '#f8fafc', '#fde047'),
    [],
  );
  const tanninTex = useMemo(
    () => makeSignTexture('TANNIN VIP ROPE', 'NON-HEME IRON SLOWED', '#450a0a', '#f59e0b', '#fde047', '#fed7aa'),
    [],
  );
  const crateTex = useMemo(
    () => makeSignTexture('OXYGEN', 'DELIVERY READY', '#0f172a', '#38bdf8', '#38bdf8', '#bae6fd'),
    [],
  );

  const snapDt = ropeBroken ? clamp((time - breakTime) * 3.0, 0, 1) : 0;
  const ropeSag = Math.sin(time * 4) * 0.03;

  // Floating background RBC discs smoothly drifting along bloodstream highway (healthy & unobstructed)
  const bgRbcs = useMemo(
    () => [
      { x: -2.1, y: 1.4, z: -13.5, sp: 0.9 },
      { x: 2.0, y: 1.8, z: -16.8, sp: 1.1 },
      { x: -1.8, y: -0.6, z: -18.2, sp: 0.8 },
      { x: 2.2, y: 0.2, z: -12.6, sp: 1.2 },
    ],
    [],
  );

  // Golden tea polyphenol floaters in stomach lounge (never touching/blocking bloodstream)
  const polyphenols = useMemo(
    () => [
      { x: -1.6, y: 1.2, z: 0.4, phase: 0.2 },
      { x: 1.5, y: 0.9, z: -0.5, phase: 1.4 },
      { x: -1.1, y: 1.8, z: -1.1, phase: 2.5 },
      { x: 1.7, y: 1.5, z: 0.7, phase: 3.7 },
    ],
    [],
  );

  return (
    <group>
      {/* 1. FRONT ZONE: STOMACH / DUODENUM LOUNGE (z = +4 to -2.2) */}
      <mesh position={[0, -1.28, 0.5]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[9.5, 8.5]} />
        <meshStandardMaterial color="#6b1d2f" roughness={0.65} />
      </mesh>
      {/* Warm organic mucosal enclosure walls (BackSide keeps foreground characters unobstructed) */}
      <mesh position={[0, 0.8, 0.5]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[4.4, 4.4, 8.5, 24, 1, true]} />
        <meshStandardMaterial color="#4a0f1e" roughness={0.75} side={THREE.BackSide} />
      </mesh>

      {/* Tea polyphenol particles floating gently */}
      {polyphenols.map((p, idx) => (
        <mesh
          key={idx}
          position={[p.x, p.y + Math.sin(time * 2.4 + p.phase) * 0.16, p.z]}
          scale={0.11}
        >
          <sphereGeometry args={[1, 10, 10]} />
          <meshStandardMaterial color="#f59e0b" emissive="#d97706" emissiveIntensity={0.65} />
        </mesh>
      ))}

      {/* 2. SHARED Z-AXIS TUNNEL: ABSORPTION GATE (z = -2.2 to -8.0) */}
      <group position={[0, 0, -5.0]}>
        {/* Frosted translucent enterocyte/villi gate rings */}
        {[-2.4, -1.2, 0, 1.2, 2.4].map((rz, i) => (
          <mesh key={i} position={[0, 0.35, rz]}>
            <torusGeometry args={[2.15, 0.18, 12, 32]} />
            <meshPhysicalMaterial
              color={i % 2 === 0 ? '#fda4af' : '#fb7185'}
              transparent
              opacity={0.42}
              roughness={0.25}
              depthWrite={false}
            />
          </mesh>
        ))}

        {/* Translucent outer tunnel cylinder (BackSide + depthWrite=false for smooth Z-dolly fly-through) */}
        <mesh position={[0, 0.35, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[2.25, 2.25, 5.8, 24, 1, true]} />
          <meshStandardMaterial
            color="#881337"
            transparent
            opacity={0.55}
            side={THREE.BackSide}
            depthWrite={false}
          />
        </mesh>

        {/* Tunnel walkway floor connecting stomach to bloodstream */}
        <mesh position={[0, -1.24, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[4.2, 6.2]} />
          <meshStandardMaterial color="#7f1d1d" roughness={0.5} />
        </mesh>
      </group>

      {/* ABSORPTION GATE overhead neon portal banner at z = -2.2 */}
      <group position={[0, 1.68, -2.25]} scale={0.78}>
        <mesh>
          <boxGeometry args={[2.8, 0.92, 0.14]} />
          <meshStandardMaterial color="#0f172a" metalness={0.6} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0, 0.08]}>
          <planeGeometry args={[2.68, 0.82]} />
          <meshBasicMaterial map={gateTex} />
        </mesh>
      </group>

      {/* VIP Stanchions & TANNIN VELVET ROPE at z = -1.6 */}
      <group position={[0, -1.25, -1.6]}>
        {[-1.45, 1.45].map((sx, i) => (
          <group key={i} position={[sx, 0, 0]}>
            <mesh position={[0, 0.06, 0]}>
              <cylinderGeometry args={[0.24, 0.28, 0.12, 16]} />
              <meshStandardMaterial color="#facc15" metalness={0.85} roughness={0.22} />
            </mesh>
            <mesh position={[0, 0.68, 0]}>
              <cylinderGeometry args={[0.055, 0.055, 1.24, 12]} />
              <meshStandardMaterial color="#facc15" metalness={0.85} roughness={0.22} />
            </mesh>
            <mesh position={[0, 1.32, 0]}>
              <sphereGeometry args={[0.10, 12, 12]} />
              <meshStandardMaterial color="#fde047" metalness={0.85} roughness={0.2} />
            </mesh>
          </group>
        ))}

        {/* Tannin Velvet Rope (intact OR snapped in half by Vitamin C shockwave) */}
        {!ropeBroken ? (
          <group position={[0, 1.05 + ropeSag, 0]}>
            <mesh rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.075, 0.075, 2.85, 16]} />
              <meshStandardMaterial
                color="#b91c1c"
                emissive="#f59e0b"
                emissiveIntensity={0.45}
                roughness={0.4}
              />
            </mesh>
            {/* Hanging VIP sign */}
            <group position={[0, -0.34, 0.08]}>
              <mesh>
                <planeGeometry args={[1.45, 0.48]} />
                <meshBasicMaterial map={tanninTex} />
              </mesh>
            </group>
          </group>
        ) : (
          <group>
            {/* Left & right snapped rope halves flailing outward */}
            <mesh
              position={[-1.0 - snapDt * 0.35, 0.85 - snapDt * 0.45, 0]}
              rotation={[0, 0, -0.8 - snapDt * 0.5]}
            >
              <cylinderGeometry args={[0.065, 0.065, 1.2, 12]} />
              <meshStandardMaterial color="#dc2626" emissive="#facc15" emissiveIntensity={1 - snapDt} />
            </mesh>
            <mesh
              position={[1.0 + snapDt * 0.35, 0.85 - snapDt * 0.45, 0]}
              rotation={[0, 0, 0.8 + snapDt * 0.5]}
            >
              <cylinderGeometry args={[0.065, 0.065, 1.2, 12]} />
              <meshStandardMaterial color="#dc2626" emissive="#facc15" emissiveIntensity={1 - snapDt} />
            </mesh>
            {/* Citrus burst shockwave ring on snap */}
            {snapDt < 0.95 && (
              <mesh position={[0, 1.05, 0.1]} scale={0.6 + snapDt * 3.2}>
                <torusGeometry args={[0.55, 0.06, 10, 28]} />
                <meshBasicMaterial color="#fde047" transparent opacity={1 - snapDt} />
              </mesh>
            )}
          </group>
        )}
      </group>

      {/* 3. BACK ZONE: SLEEK BLOODSTREAM HIGHWAY (z = -8.2 to -21.0) */}
      <group position={[0, 0, -14.5]}>
        {/* Outer Crimson Blood Vessel Tube */}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[4.6, 4.6, 13.5, 28, 1, true]} />
          <meshStandardMaterial color="#7f1d1d" roughness={0.55} side={THREE.BackSide} />
        </mesh>
        {/* Glowing neon highway deck */}
        <mesh position={[0, -1.25, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[7.2, 13.0]} />
          <meshStandardMaterial color="#450a0a" roughness={0.4} metalness={0.2} />
        </mesh>
        {/* Conveyor belt track for OXYGEN crates */}
        <group position={[0, -1.16, 0]}>
          <mesh>
            <boxGeometry args={[1.65, 0.14, 11.5]} />
            <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.3} />
          </mesh>
          {/* Animated glowing chevron slats */}
          {[-4, -2, 0, 2, 4].map((cz, i) => {
            const zShift = ((cz + time * 1.4 + 5) % 10) - 5;
            return (
              <mesh key={i} position={[0, 0.08, zShift]}>
                <boxGeometry args={[1.3, 0.02, 0.24]} />
                <meshBasicMaterial color="#38bdf8" />
              </mesh>
            );
          })}
        </group>

        {/* Delivered OXYGEN Crate sliding smoothly along bloodstream conveyor when Iron passes gate */}
        {crateInBloodstream && (
          <group position={[0, -0.78, lerp(3.4, -1.8, crateSlideProgress)]}>
            <mesh>
              <boxGeometry args={[0.92, 0.58, 0.58]} />
              <meshStandardMaterial color="#0284c7" emissive="#38bdf8" emissiveIntensity={0.45} />
            </mesh>
            <mesh position={[0, 0, 0.295]}>
              <planeGeometry args={[0.84, 0.44]} />
              <meshBasicMaterial map={crateTex} />
            </mesh>
          </group>
        )}
      </group>

      {/* Healthy unobstructed background RBC discs drifting peacefully */}
      {bgRbcs.map((b, idx) => {
        const driftZ = b.z + Math.sin(time * b.sp + idx) * 0.65;
        return (
          <mesh
            key={idx}
            position={[b.x, b.y + Math.cos(time * 1.5 + idx) * 0.15, driftZ]}
            rotation={[0.4, time * 0.6 + idx, 0]}
            scale={[0.42, 0.42, 0.24]}
          >
            <torusGeometry args={[0.45, 0.24, 12, 20]} />
            <meshStandardMaterial color="#dc2626" emissive="#7f1d1d" emissiveIntensity={0.25} roughness={0.35} />
          </mesh>
        );
      })}
    </group>
  );
};

export const ClockPayoff3D: React.FC<{
  time: number;
  sceneStart: number;
}> = ({ time, sceneStart }) => {
  const dialTex = useMemo(() => makeClockDialTexture(), []);
  const dt = Math.max(0, time - sceneStart);
  const minuteAngle = -(dt * 0.95);
  const hourAngle = -(dt * 0.18 + 0.5);

  return (
    <group>
      {/* Warm upbeat golden-peach backdrop */}
      <mesh position={[0, 0, -4.5]}>
        <planeGeometry args={[18, 22]} />
        <meshStandardMaterial color="#451a03" roughness={0.85} />
      </mesh>
      {/* Wooden table */}
      <mesh position={[0, -1.32, 0]}>
        <boxGeometry args={[9.0, 0.35, 5.0]} />
        <meshStandardMaterial color="#92400e" roughness={0.6} />
      </mesh>

      {/* 3D Golden 1-HOUR GAP Clock elevated cleanly above characters and below top overlay */}
      <group position={[0, 1.18, -0.4]} scale={0.82}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.92, 0.92, 0.22, 32]} />
          <meshStandardMaterial color="#f59e0b" metalness={0.82} roughness={0.2} />
        </mesh>
        <mesh position={[0, 0, 0.12]}>
          <circleGeometry args={[0.84, 32]} />
          <meshBasicMaterial map={dialTex} />
        </mesh>
        {/* Minute hand */}
        <group position={[0, 0, 0.14]} rotation={[0, 0, minuteAngle]}>
          <mesh position={[0, 0.28, 0]}>
            <boxGeometry args={[0.045, 0.58, 0.025]} />
            <meshStandardMaterial color="#dc2626" />
          </mesh>
        </group>
        {/* Hour hand */}
        <group position={[0, 0, 0.15]} rotation={[0, 0, hourAngle]}>
          <mesh position={[0, 0.18, 0]}>
            <boxGeometry args={[0.06, 0.38, 0.025]} />
            <meshStandardMaterial color="#1e293b" />
          </mesh>
        </group>
        <mesh position={[0, 0, 0.16]}>
          <sphereGeometry args={[0.055, 12, 12]} />
          <meshStandardMaterial color="#78350f" />
        </mesh>
      </group>
    </group>
  );
};
