import React from 'react';
import {CharId, TimelineData} from './types';
import {clamp, easeOutBack, easeOutCubic, lerp} from './utils';

interface OverlaysProps {
  t: number;
  timeline: TimelineData;
  spk: CharId | null;
}

const glass: React.CSSProperties = {
  background: 'rgba(10, 15, 30, 0.86)',
  borderRadius: 24,
  backdropFilter: 'blur(8px)',
  fontFamily: 'Montserrat, Liberation Sans, sans-serif',
};

export const Overlays: React.FC<OverlaysProps> = ({t, timeline, spk}) => {
  const [b1, b2, b3, b4, b5] = timeline.beats;
  const beatId = t < b2.start ? 1 : t < b3.start ? 2 : t < b4.start ? 3 : t < b5.start ? 4 : 5;
  const lt = t - timeline.beats[beatId - 1].start;
  const dur = Math.max(0.5, timeline.beats[beatId - 1].end - timeline.beats[beatId - 1].start);

  const activeCaption = timeline.captions.find((c) => t >= c.start && t <= c.end) || null;
  const charInfo = activeCaption ? timeline.characters[activeCaption.char] : null;
  const progressPct = clamp(t / timeline.total_duration) * 100;

  // Dynamic card animations
  const tanninDrop = easeOutCubic((lt - 1.35) / 1.3);
  const hbDrop = easeOutCubic((lt - dur * 0.56) / 1.0);
  const watchDeg = easeOutCubic(clamp(lt / (dur * 0.75))) * 360;

  return (
    <div style={{position: 'absolute', inset: 0, pointerEvents: 'none', fontFamily: 'Montserrat, Liberation Sans, sans-serif'}}>
      {/* Top progress bar */}
      <div style={{position: 'absolute', top: 0, left: 0, right: 0, height: 6, background: 'rgba(255,255,255,0.2)'}}>
        <div style={{height: '100%', width: `${progressPct}%`, background: 'linear-gradient(90deg, #F59E0B, #38BDF8, #FFD43B)'}} />
      </div>

      {/* Bottom dark gradient cushion for safe-zone caption legibility */}
      <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 620, background: 'linear-gradient(180deg, rgba(10,6,18,0) 0%, rgba(10,6,18,0.68) 48%, rgba(6,4,14,0.94) 100%)'}} />

      {/* BEAT 1 */}
      {beatId === 1 && (
        <div style={{position: 'absolute', top: 76, left: 0, right: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14}}>
          <div style={{...glass, padding: '14px 44px', border: '4px solid #FFD43B', borderRadius: 999, fontSize: 44, fontWeight: 900, color: '#fff', transform: `scale(${easeOutBack(lt / 0.4)})`}}>
            CHAI vs. IRON
          </div>
          <div style={{...glass, padding: '8px 28px', border: '3px solid #F59E0B', background: 'rgba(120,53,15,0.88)', borderRadius: 999, fontSize: 19, fontWeight: 800, color: '#fff'}}>
            STOMACH SECURITY GATE • 3D
          </div>
        </div>
      )}

      {/* BEAT 2 */}
      {beatId === 2 && (
        <div style={{position: 'absolute', top: 76, left: 0, right: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 22}}>
          <div style={{...glass, padding: '14px 36px', border: '4px solid #EF4444', background: 'rgba(69,10,10,0.92)', borderRadius: 999, fontSize: 32, fontWeight: 900, color: '#fff'}}>
            Tannins = -60% Iron Absorption!
          </div>
          {lt >= 1.1 && (
            <div style={{...glass, width: 620, padding: '22px 30px', border: '4px solid #EF4444', transform: `scale(${easeOutBack((lt - 1.1) / 0.35)})`}}>
              <div style={{fontSize: 21, fontWeight: 800, color: '#FF7A18', letterSpacing: 1}}>TANNINS BLOCK IRON ABSORPTION</div>
              <div style={{display: 'flex', alignItems: 'baseline', gap: 22, marginTop: 4}}>
                <span style={{fontSize: 58, fontWeight: 900, color: '#EF4444'}}>{Math.round(lerp(0, -60, tanninDrop))}%</span>
                <span style={{fontSize: 22, fontWeight: 800, color: '#CBD5E1'}}>{tanninDrop > 0.5 ? 'ENERGY DROP!' : 'LOCKING UP...'}</span>
              </div>
              <div style={{height: 20, background: 'rgba(148,163,184,0.22)', borderRadius: 10, overflow: 'hidden', marginTop: 10}}>
                <div style={{height: '100%', width: `${lerp(100, 40, tanninDrop)}%`, background: tanninDrop > 0.4 ? '#EF4444' : '#38BDF8', borderRadius: 10}} />
              </div>
            </div>
          )}
        </div>
      )}

      {/* BEAT 3 */}
      {beatId === 3 && (
        <>
          <div style={{position: 'absolute', top: 76, left: 0, right: 0, display: 'flex', justifyContent: 'center'}}>
            <div style={{...glass, padding: '14px 36px', border: '4px solid #38BDF8', background: 'rgba(10,26,46,0.92)', borderRadius: 999, fontSize: 30, fontWeight: 900, color: '#fff'}}>
              Dal, Palak & Roti = Non-Heme Iron
            </div>
          </div>
          {lt >= dur * 0.52 && (
            <div style={{...glass, position: 'absolute', top: 186, left: 56, padding: '20px 28px', border: '4px solid #EF4444', transform: `scale(${easeOutBack((lt - dur * 0.52) / 0.35)})`}}>
              <div style={{fontSize: 20, fontWeight: 800, color: '#94A3B8'}}>BLOOD HEMOGLOBIN</div>
              <div style={{fontSize: 48, fontWeight: 900, color: '#EF4444', marginTop: 4}}>{lerp(13.8, 9.8, hbDrop).toFixed(1)} g/dL ↓</div>
            </div>
          )}
        </>
      )}

      {/* BEAT 4 */}
      {beatId === 4 && (
        <div style={{position: 'absolute', top: 76, left: 0, right: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 20}}>
          <div style={{...glass, padding: '14px 38px', border: '4px solid #FFD43B', background: 'rgba(70,48,8,0.92)', borderRadius: 999, fontSize: 34, fontWeight: 900, color: '#fff'}}>
            Vitamin C = Iron Booster 🍋
          </div>
          {lt >= 1.25 && (
            <div style={{...glass, padding: '18px 44px', border: '4px solid #FFD43B', textAlign: 'center', transform: `scale(${easeOutBack((lt - 1.25) / 0.4)})`}}>
              <div style={{fontSize: 20, fontWeight: 900, color: '#FFD43B'}}>★ ABSORPTION UNLOCKED ★</div>
              <div style={{fontSize: 44, fontWeight: 900, color: '#22C55E', marginTop: 4}}>VIP ENTRY PASS ✓</div>
            </div>
          )}
        </div>
      )}

      {/* BEAT 5 */}
      {beatId === 5 && (
        <>
          <div style={{position: 'absolute', top: 76, left: 0, right: 0, display: 'flex', justifyContent: 'center'}}>
            <div style={{...glass, padding: '14px 36px', border: '4px solid #22C55E', background: 'rgba(6,55,42,0.92)', borderRadius: 999, fontSize: 28, fontWeight: 900, color: '#fff'}}>
              ICMR-NIN: 1-Hour Gap After Meals
            </div>
          </div>
          <div style={{...glass, position: 'absolute', top: 190, left: 60, width: 250, padding: '22px 18px', border: '4px solid #22C55E', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14}}>
            <div style={{position: 'relative', width: 120, height: 120, borderRadius: '50%', border: '8px solid #34D399'}}>
              <div style={{position: 'absolute', left: '50%', top: '50%', width: 6, height: 42, background: '#FFD43B', borderRadius: 3, transformOrigin: '50% 100%', transform: `translate(-50%, -100%) rotate(${watchDeg}deg)`}} />
            </div>
            <div style={{fontSize: 22, fontWeight: 900, color: '#22C55E'}}>1-HOUR GAP</div>
          </div>
          <div style={{position: 'absolute', bottom: 255, left: 0, right: 0, textAlign: 'center', fontSize: 22, fontWeight: 700, color: 'rgba(226,232,240,0.88)'}}>
            Educational only • Send to your Chai-lover friend!
          </div>
        </>
      )}

      {/* Speaker Pill + Safe-Zone Bold Hinglish Word-Level Captions */}
      {activeCaption && charInfo && (
        <div style={{position: 'absolute', bottom: 390, left: 48, right: 48, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 18}}>
          <div style={{padding: '8px 28px', borderRadius: 999, background: charInfo.bg, border: `3px solid ${charInfo.color}`, fontSize: 22, fontWeight: 900, color: '#fff'}}>
            {charInfo.name}
          </div>
          <div style={{display: 'flex', flexWrap: 'wrap', justifyContent: 'center', columnGap: 26, rowGap: 6, textAlign: 'center', lineHeight: 1.18}}>
            {activeCaption.words.map((w, i) => {
              const speaking = t >= w.start && t <= w.end + 0.08;
              return (
                <span
                  key={i}
                  style={{
                    fontSize: 64,
                    fontWeight: 900,
                    letterSpacing: 1.2,
                    color: w.color || (speaking ? '#FFFFFF' : 'rgba(241,245,249,0.92)'),
                    WebkitTextStroke: '9px rgba(6,8,18,0.96)',
                    paintOrder: 'stroke fill',
                    textShadow: '0 8px 24px rgba(0,0,0,0.85)',
                    transform: speaking ? 'scale(1.08)' : 'scale(1)',
                    display: 'inline-block',
                    margin: '0 6px',
                  }}
                >
                  {w.text.toUpperCase()}
                </span>
              );
            })}
          </div>
        </div>
      )}
      {void spk}
    </div>
  );
};
