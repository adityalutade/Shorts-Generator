import React from 'react';
import {CharIdV7, TimelineDataV7} from './typesV7';
import {clamp, easeOutBack, easeOutCubic} from '../../src/utils';

interface OverlaysV7Props {
  t: number;
  timeline: TimelineDataV7;
  spk: CharIdV7 | null;
}

const panelStyle: React.CSSProperties = {
  background: 'rgba(12, 8, 22, 0.86)',
  borderRadius: 20,
  backdropFilter: 'blur(8px)',
  fontFamily: 'Montserrat, Liberation Sans, sans-serif',
  boxShadow: '0 10px 28px rgba(0, 0, 0, 0.48)',
};

export const OverlaysV7: React.FC<OverlaysV7Props> = ({t, timeline, spk}) => {
  const beats = timeline.beats;
  const activeBeat = beats.find((b) => t >= b.start && t < b.end) || beats[beats.length - 1];
  const sid = activeBeat.id;
  const lt = t - activeBeat.start;

  const activeCaption = timeline.captions.find((c) => t >= c.start && t <= c.end) || null;
  const charInfo = activeCaption ? timeline.characters[activeCaption.char as CharIdV7] : null;
  const progressPct = clamp(t / timeline.total_duration) * 100;

  return (
    <div style={{position: 'absolute', inset: 0, pointerEvents: 'none', fontFamily: 'Montserrat, Liberation Sans, sans-serif'}}>
      {/* Top progress bar */}
      <div style={{position: 'absolute', top: 0, left: 0, right: 0, height: 6, background: 'rgba(255,255,255,0.18)'}}>
        <div style={{height: '100%', width: `${progressPct}%`, background: 'linear-gradient(90deg, #F59E0B, #E2E8F0, #FFD43B, #22C55E)'}} />
      </div>

      {/* Bottom dark gradient cushion */}
      <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 610, background: 'linear-gradient(180deg, rgba(10,6,18,0) 0%, rgba(10,6,18,0.65) 48%, rgba(6,4,14,0.94) 100%)'}} />

      {/* SCENE 1 */}
      {sid === 1 && (
        <div style={{position: 'absolute', top: 72, left: 0, right: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10}}>
          <div style={{...panelStyle, padding: '12px 42px', border: '3px solid #FFD43B', borderRadius: 999, fontSize: 42, fontWeight: 900, color: '#fff', transform: `scale(${easeOutBack(lt / 0.32)})`}}>
            CHAI vs. IRON
          </div>
          <div style={{...panelStyle, padding: '7px 26px', border: '2px solid #F59E0B', background: 'rgba(120,53,15,0.88)', borderRadius: 999, fontSize: 18, fontWeight: 800, color: '#FEF08A'}}>
            THE FOOD FIGHT NOBODY ASKED FOR!
          </div>
        </div>
      )}

      {/* SCENE 2 */}
      {sid === 2 && (
        <div style={{position: 'absolute', top: 76, left: 48, right: 48, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
          <div style={{...panelStyle, padding: '14px 30px', border: '3px solid #F59E0B', textAlign: 'center', transform: `scale(${easeOutCubic(lt / 0.32)})`}}>
            <div style={{fontSize: 27, fontWeight: 900, color: '#FFD43B'}}>POLYPHENOLS &amp; TANNINS</div>
            <div style={{fontSize: 19, fontWeight: 700, color: '#F1F5F9', marginTop: 4}}>Can reduce non-heme iron absorption in the gut</div>
          </div>
        </div>
      )}

      {/* SCENE 3 */}
      {sid === 3 && (
        <div style={{position: 'absolute', top: 76, left: 48, right: 48, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
          <div style={{...panelStyle, padding: '14px 34px', border: '3px solid #FFD43B', textAlign: 'center', transform: `scale(${easeOutCubic(lt / 0.32)})`}}>
            <div style={{fontSize: 30, fontWeight: 900, color: '#FFD43B'}}>NON-HEME IRON</div>
            <div style={{fontSize: 19, fontWeight: 700, color: '#F8FAFC', marginTop: 4}}>Plant-based &amp; fortified food sources</div>
          </div>
        </div>
      )}

      {/* SCENE 4 */}
      {sid === 4 && (
        <div style={{position: 'absolute', top: 76, left: 48, right: 48, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
          <div style={{...panelStyle, padding: '14px 30px', border: '3px solid #38BDF8', textAlign: 'center', transform: `scale(${easeOutCubic(lt / 0.32)})`}}>
            <div style={{fontSize: 26, fontWeight: 900, color: '#FFD43B'}}>SMALL INTESTINE (DUODENUM)</div>
            <div style={{fontSize: 19, fontWeight: 700, color: '#E2E8F0', marginTop: 4}}>Villi &amp; Enterocytes • Healthy RBC circulation</div>
          </div>
        </div>
      )}

      {/* SCENE 5 */}
      {sid === 5 && (
        <div style={{position: 'absolute', top: 76, left: 40, right: 40, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
          <div style={{...panelStyle, padding: '14px 32px', border: '3px solid #22C55E', textAlign: 'center', transform: `scale(${easeOutBack(lt / 0.34)})`}}>
            <div style={{fontSize: 28, fontWeight: 900, color: '#FFD43B'}}>VITAMIN C HELPS IRON ABSORPTION</div>
            <div style={{fontSize: 19, fontWeight: 700, color: '#BBF7D0', marginTop: 4}}>Helps convert Fe³⁺ → Fe²⁺ for better uptake</div>
          </div>
        </div>
      )}

      {/* SCENE 6 */}
      {sid === 6 && (
        <div style={{position: 'absolute', top: 76, left: 48, right: 48, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
          <div style={{...panelStyle, padding: '14px 32px', border: '3px solid #FFD43B', textAlign: 'center', transform: `scale(${easeOutCubic(lt / 0.32)})`}}>
            <div style={{fontSize: 23, fontWeight: 900, color: '#FFFFFF'}}>IRON-RICH MEAL • KEEP TEA SEPARATE</div>
            <div style={{fontSize: 30, fontWeight: 900, color: '#FFD43B', marginTop: 4}}>ABOUT 1 HOUR GAP</div>
            <div style={{fontSize: 17, fontWeight: 700, color: '#CBD5E1', marginTop: 4}}>Practical tip for low iron or higher risk</div>
          </div>
        </div>
      )}

      {/* SCENE 7 */}
      {sid === 7 && (
        <>
          <div style={{position: 'absolute', top: 76, left: 48, right: 48, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
            <div style={{...panelStyle, padding: '16px 36px', border: '3px solid #FFD43B', textAlign: 'center', transform: `scale(${easeOutBack(lt / 0.35)})`}}>
              <div style={{fontSize: 32, fontWeight: 900, color: '#FFFFFF'}}>CHAI CHHODO MAT.</div>
              <div style={{fontSize: 36, fontWeight: 900, color: '#FFD43B', marginTop: 4}}>TIMING SAHI RAKHO!</div>
            </div>
          </div>
          <div style={{position: 'absolute', bottom: 230, left: 48, right: 48, textAlign: 'center', fontSize: 18, fontWeight: 700, color: 'rgba(226,232,240,0.92)', textShadow: '0 2px 8px rgba(0,0,0,0.9)'}}>
            Educational content. Suspected iron deficiency requires proper medical evaluation.
          </div>
        </>
      )}

      {/* Character Speaker Pill + Mobile-Safe Comedy Subtitles */}
      {activeCaption && charInfo && (
        <div style={{position: 'absolute', bottom: 370, left: 44, right: 44, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14}}>
          <div style={{padding: '7px 26px', borderRadius: 999, background: charInfo.bg, border: `3px solid ${charInfo.color}`, fontSize: 21, fontWeight: 900, color: '#fff'}}>
            {charInfo.name}
          </div>
          <div style={{display: 'flex', flexWrap: 'wrap', justifyContent: 'center', columnGap: 18, rowGap: 6, textAlign: 'center', lineHeight: 1.18}}>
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
                    transform: speaking ? 'scale(1.07)' : 'scale(1)',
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
