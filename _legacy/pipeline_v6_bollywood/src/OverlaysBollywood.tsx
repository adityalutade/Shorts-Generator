import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import timelineRaw from './timeline.json';
import type { TimelineDataBollywood } from './typesBollywood';

const timeline = timelineRaw as TimelineDataBollywood;

export const OverlaysBollywood: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const time = frame / fps;

  const activeBeat =
    timeline.beats.find((b) => time >= b.start && time < b.end) ??
    timeline.beats[timeline.beats.length - 1];

  const activeCaption = timeline.captions.find((c) => time >= c.start && time <= c.end + 0.06);
  const charMeta = activeCaption ? timeline.characters[activeCaption.char] : null;

  const isFinale = activeBeat?.scene_id === 'scene_05';
  const showTag = Boolean(activeBeat?.on_screen_text && activeBeat.on_screen_text.trim().length > 0);

  return (
    <AbsoluteFill style={{ pointerEvents: 'none', fontFamily: 'Montserrat, Arial Black, sans-serif' }}>
      {/* Top Safe-Zone Educational / Comedy Stamp Banner (below YT Shorts top status bar) */}
      {showTag && (
        <div
          style={{
            position: 'absolute',
            top: 120,
            left: 56,
            right: 56,
            display: 'flex',
            justifyContent: 'center',
          }}
        >
          <div
            style={{
              background: isFinale
                ? 'linear-gradient(135deg, rgba(21,128,61,0.94), rgba(180,83,9,0.94))'
                : 'rgba(15, 23, 42, 0.88)',
              border: `3px solid ${isFinale ? '#fde047' : '#f59e0b'}`,
              borderRadius: 20,
              padding: '14px 28px',
              boxShadow: '0 10px 28px rgba(0,0,0,0.48)',
              textAlign: 'center',
            }}
          >
            <div
              style={{
                color: '#ffffff',
                fontSize: isFinale ? 38 : 34,
                fontWeight: 900,
                letterSpacing: 1.2,
                textShadow: '0 3px 8px rgba(0,0,0,0.65)',
                lineHeight: 1.2,
              }}
            >
              {activeBeat.on_screen_text}
            </div>
            {activeBeat.scene_id === 'scene_03' && (
              <div
                style={{
                  marginTop: 6,
                  color: '#fde047',
                  fontSize: 22,
                  fontWeight: 800,
                  letterSpacing: 0.8,
                }}
              >
                Dietary Iron vs. Red Blood Cell
              </div>
            )}
          </div>
        </div>
      )}

      {/* YouTube Shorts Safe-Zone Speaker Tag + Word-Highlighted Hinglish Subtitles */}
      {activeCaption && charMeta && (
        <div
          style={{
            position: 'absolute',
            bottom: 375,
            left: 52,
            right: 130, // Keep clear of YT Shorts right-side action buttons
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <div
            style={{
              backgroundColor: charMeta.bg,
              border: `2.5px solid ${charMeta.color}`,
              color: '#ffffff',
              fontSize: 24,
              fontWeight: 900,
              letterSpacing: 1.5,
              padding: '6px 18px',
              borderRadius: 999,
              boxShadow: '0 4px 12px rgba(0,0,0,0.45)',
            }}
          >
            {charMeta.name}
          </div>

          <div
            style={{
              backgroundColor: 'rgba(9, 9, 11, 0.80)',
              borderRadius: 20,
              padding: '14px 24px',
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'center',
              gap: '10px 14px',
              boxShadow: '0 8px 24px rgba(0,0,0,0.55)',
            }}
          >
            {activeCaption.words.map((w, idx) => {
              const spoken = time >= w.start;
              const activeNow = time >= w.start && time <= w.end + 0.08;
              const baseColor = w.color || '#ffffff';
              return (
                <span
                  key={idx}
                  style={{
                    color: spoken ? baseColor : 'rgba(255,255,255,0.68)',
                    fontSize: 44,
                    fontWeight: 900,
                    lineHeight: 1.15,
                    transform: activeNow ? 'scale(1.10)' : 'scale(1)',
                    transition: 'transform 60ms ease',
                    textShadow: '0 4px 10px rgba(0,0,0,0.85)',
                  }}
                >
                  {w.text}
                </span>
              );
            })}
          </div>
        </div>
      )}

      {/* Brief Educational Disclaimer Footer in Scene 5 above YT Shorts bottom bar */}
      {isFinale && (
        <div
          style={{
            position: 'absolute',
            bottom: 240,
            left: 56,
            right: 120,
            textAlign: 'center',
          }}
        >
          <span
            style={{
              display: 'inline-block',
              backgroundColor: 'rgba(15, 23, 42, 0.78)',
              color: '#e2e8f0',
              fontSize: 20,
              fontWeight: 600,
              padding: '6px 14px',
              borderRadius: 10,
            }}
          >
            Educational content. Suspected iron deficiency requires medical evaluation.
          </span>
        </div>
      )}
    </AbsoluteFill>
  );
};
