import React from 'react';
import {CharIdV6, TimelineDataV6} from './typesV6';
import {clamp, easeOutBack, easeOutCubic} from '../../src/utils';

interface OverlaysV6Props {
  t: number;
  timeline: TimelineDataV6;
  spk: CharIdV6 | null;
}

const panelStyle: React.CSSProperties = {
  background: 'rgba(12, 8, 22, 0.84)',
  borderRadius: 20,
  backdropFilter: 'blur(8px)',
  fontFamily: 'Montserrat, Liberation Sans, sans-serif',
  boxShadow: '0 10px 28px rgba(0, 0, 0, 0.45)',
};

export const OverlaysV6: React.FC<OverlaysV6Props> = ({t, timeline, spk}) => {
  const beats = timeline.beats;
  const activeBeat = beats.find((b) => t >= b.start && t < b.end) || beats[beats.length - 1];
  const sid = activeBeat.id;
  const lt = t - activeBeat.start;

  const activeCaption = timeline.captions.find((c) => t >= c.start && t <= c.end) || null;
  const progressPct = clamp(t / timeline.total_duration) * 100;

  return (
    <div style={{position: 'absolute', inset: 0, pointerEvents: 'none', fontFamily: 'Montserrat, Liberation Sans, sans-serif'}}>
      {/* Top progress bar */}
      <div style={{position: 'absolute', top: 0, left: 0, right: 0, height: 5, background: 'rgba(255,255,255,0.18)'}}>
        <div style={{height: '100%', width: `${progressPct}%`, background: 'linear-gradient(90deg, #F59E0B, #EF4444, #FFD43B)'}} />
      </div>

      {/* Subtle bottom vignette for crisp mobile subtitle legibility */}
      <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 600, background: 'linear-gradient(180deg, rgba(10,6,18,0) 0%, rgba(10,6,18,0.62) 48%, rgba(6,4,14,0.92) 100%)'}} />

      {/* SCENE 1: Opening Hook (0-4s) */}
      {sid === 1 && (
        <div style={{position: 'absolute', top: 76, left: 0, right: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12}}>
          <div style={{...panelStyle, padding: '12px 40px', border: '3px solid #FFD43B', borderRadius: 999, fontSize: 42, fontWeight: 900, color: '#fff', transform: `scale(${easeOutBack(lt / 0.35)})`}}>
            CHAI vs. IRON
          </div>
        </div>
      )}

      {/* SCENE 2: Polyphenols & Non-Heme Iron Binding (4-11s) */}
      {sid === 2 && (
        <div style={{position: 'absolute', top: 76, left: 48, right: 48, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12}}>
          <div style={{...panelStyle, padding: '14px 30px', border: '3px solid #F59E0B', textAlign: 'center', transform: `scale(${easeOutCubic(lt / 0.35)})`}}>
            <div style={{fontSize: 28, fontWeight: 900, color: '#FFD43B', letterSpacing: 0.6}}>POLYPHENOLS &amp; TANNINS</div>
            <div style={{fontSize: 20, fontWeight: 700, color: '#F1F5F9', marginTop: 4}}>Can bind some non-heme iron in the gut</div>
          </div>
        </div>
      )}

      {/* SCENE 3: Food Sources (11-17s) */}
      {sid === 3 && (
        <div style={{position: 'absolute', top: 76, left: 48, right: 48, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
          <div style={{...panelStyle, padding: '16px 34px', border: '3px solid #FFD43B', textAlign: 'center', transform: `scale(${easeOutCubic(lt / 0.35)})`}}>
            <div style={{fontSize: 32, fontWeight: 900, color: '#FFD43B', letterSpacing: 1}}>NON-HEME IRON</div>
            <div style={{fontSize: 21, fontWeight: 700, color: '#F8FAFC', marginTop: 4}}>Plant-based and fortified food sources</div>
          </div>
        </div>
      )}

      {/* SCENE 4: Small Intestine Duodenum & Upper Jejunum (17-24s) */}
      {sid === 4 && (
        <div style={{position: 'absolute', top: 76, left: 48, right: 48, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10}}>
          <div style={{...panelStyle, padding: '14px 32px', border: '3px solid #38BDF8', textAlign: 'center', transform: `scale(${easeOutCubic(lt / 0.35)})`}}>
            <div style={{fontSize: 27, fontWeight: 900, color: '#FFD43B'}}>SMALL INTESTINE ABSORPTION</div>
            <div style={{fontSize: 20, fontWeight: 700, color: '#E2E8F0', marginTop: 4}}>Duodenum &amp; upper jejunum • Villi → Enterocytes → Bloodstream</div>
          </div>
        </div>
      )}

      {/* SCENE 5: Vitamin C Helps Iron Absorption (24-30s) */}
      {sid === 5 && (
        <div style={{position: 'absolute', top: 76, left: 40, right: 40, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10}}>
          <div style={{...panelStyle, padding: '16px 32px', border: '3px solid #FFD43B', textAlign: 'center', transform: `scale(${easeOutBack(lt / 0.38)})`}}>
            <div style={{fontSize: 29, fontWeight: 900, color: '#FFD43B'}}>VITAMIN C HELPS IRON ABSORPTION</div>
            <div style={{fontSize: 20, fontWeight: 700, color: '#FEF08A', marginTop: 4}}>Converts Fe³⁺ → Fe²⁺ for improved uptake</div>
          </div>
        </div>
      )}

      {/* SCENE 6: The One-Hour Gap (30-36s) */}
      {sid === 6 && (
        <div style={{position: 'absolute', top: 76, left: 48, right: 48, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10}}>
          <div style={{...panelStyle, padding: '16px 34px', border: '3px solid #FFD43B', textAlign: 'center', transform: `scale(${easeOutCubic(lt / 0.35)})`}}>
            <div style={{fontSize: 24, fontWeight: 900, color: '#FFFFFF'}}>IRON-RICH MEAL</div>
            <div style={{fontSize: 24, fontWeight: 900, color: '#E2E8F0', marginTop: 2}}>KEEP TEA SEPARATE</div>
            <div style={{fontSize: 30, fontWeight: 900, color: '#FFD43B', marginTop: 4}}>ABOUT 1 HOUR GAP</div>
            <div style={{fontSize: 18, fontWeight: 700, color: '#CBD5E1', marginTop: 6}}>Practical guidance for low iron or higher deficiency risk</div>
          </div>
        </div>
      )}

      {/* SCENE 7: Final Takeaway + Medical Disclaimer (36-43s) */}
      {sid === 7 && (
        <>
          <div style={{position: 'absolute', top: 76, left: 48, right: 48, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
            <div style={{...panelStyle, padding: '18px 36px', border: '3px solid #FFD43B', textAlign: 'center', transform: `scale(${easeOutBack(lt / 0.38)})`}}>
              <div style={{fontSize: 32, fontWeight: 900, color: '#FFFFFF'}}>CHAI CHHODO MAT.</div>
              <div style={{fontSize: 36, fontWeight: 900, color: '#FFD43B', marginTop: 4}}>TIMING SAHI RAKHO!</div>
            </div>
          </div>
          <div style={{position: 'absolute', bottom: 235, left: 48, right: 48, textAlign: 'center', fontSize: 19, fontWeight: 700, color: 'rgba(226,232,240,0.92)', textShadow: '0 2px 8px rgba(0,0,0,0.9)'}}>
            Educational content. Suspected iron deficiency requires proper medical evaluation.
          </div>
        </>
      )}

      {/* Mobile-Friendly Safe-Zone Subtitles (White text, dark shadow/stroke, yellow highlights) */}
      {activeCaption && (
        <div style={{position: 'absolute', bottom: 375, left: 44, right: 44, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
          <div style={{display: 'flex', flexWrap: 'wrap', justifyContent: 'center', columnGap: 18, rowGap: 6, textAlign: 'center', lineHeight: 1.2}}>
            {activeCaption.words.map((w, i) => {
              const speaking = t >= w.start && t <= w.end + 0.08;
              return (
                <span
                  key={i}
                  style={{
                    fontSize: 52,
                    fontWeight: 900,
                    letterSpacing: 0.8,
                    color: w.color || '#FFFFFF',
                    WebkitTextStroke: '8px rgba(6,8,18,0.96)',
                    paintOrder: 'stroke fill',
                    textShadow: '0 6px 20px rgba(0,0,0,0.9)',
                    transform: speaking ? 'scale(1.06)' : 'scale(1)',
                    display: 'inline-block',
                    margin: '0 4px',
                  }}
                >
                  {w.text}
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
