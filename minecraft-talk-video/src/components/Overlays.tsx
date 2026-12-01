import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { PIXEL, RUBIK } from '../lib/fonts';
import { IsoCubes, IsoDefs } from './iso';

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

/** A pixel-bordered label that pops in at `at` and drops out at `out` (frames). */
export const Sticker: React.FC<{
  at: number; out: number; x: number; y: number; rotate?: number; bg?: string; color?: string;
  size?: number; children: React.ReactNode; align?: 'left' | 'center' | 'right';
}> = ({ at, out, x, y, rotate = 0, bg = '#ffd23f', color = '#1a1208', size = 64, children, align = 'left' }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (frame < at || frame > out + 12) return null;
  const pin = spring({ frame: frame - at, fps, config: { damping: 9, stiffness: 240, mass: 0.7 } });
  const pout = interpolate(frame, [out, out + 10], [0, 1], clamp);
  const wobble = Math.sin((frame - at) / 9) * 1.5;
  const tx = align === 'center' ? '-50%' : align === 'right' ? '-100%' : '0%';
  return (
    <div
      style={{
        position: 'absolute', left: x, top: y,
        transform: `translateX(${tx}) translateY(${pout * -60}px) rotate(${rotate + wobble}deg) scale(${pin * (1 - pout * 0.4)})`,
        opacity: 1 - pout, fontFamily: PIXEL, fontWeight: 700, fontSize: size, color, background: bg,
        padding: '14px 30px 18px', lineHeight: 1, whiteSpace: 'nowrap',
        boxShadow: '0 0 0 6px #000, 12px 12px 0 6px rgba(0,0,0,0.55)',
      }}
    >
      {children}
    </div>
  );
};

/** Opening title: the game's name in our own blocky lettering, dropped in letter by letter. */
export const Title: React.FC<{ at: number; out: number }> = ({ at, out }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (frame < at || frame > out + 10) return null;
  const word = 'MINECRAFT';
  const pout = interpolate(frame, [out, out + 8], [0, 1], clamp);
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top: 150, display: 'flex', justifyContent: 'center', gap: 4, opacity: 1 - pout }}>
      {word.split('').map((ch, i) => {
        const p = spring({ frame: frame - at - i * 1.5, fps, config: { damping: 10, stiffness: 260 } });
        return (
          <span
            key={i}
            style={{
              fontFamily: PIXEL, fontWeight: 700, fontSize: 150, lineHeight: 1, display: 'inline-block',
              transform: `translateY(${(1 - p) * -260}px) rotate(${(1 - p) * (i % 2 ? 14 : -14)}deg)`, opacity: Math.min(1, p * 2),
              color: '#c8cdd4', WebkitTextStroke: '5px #1b1d22',
              textShadow: '0 9px 0 #5d636c, 0 16px 0 #1b1d22, 10px 22px 18px rgba(0,0,0,0.45)',
            }}
          >
            {ch}
          </span>
        );
      })}
    </div>
  );
};

/** A comment box that types out the question, for "tell me in the comments". */
export const CommentCard: React.FC<{ at: number; out: number; text: string }> = ({ at, out, text }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (frame < at || frame > out + 12) return null;
  const pin = spring({ frame: frame - at, fps, config: { damping: 12, stiffness: 200 } });
  const pout = interpolate(frame, [out, out + 10], [0, 1], clamp);
  const chars = Math.floor(interpolate(frame, [at + 6, at + 6 + text.length * 1.1], [0, text.length], clamp));
  const caret = Math.floor(frame / 8) % 2 === 0;
  const hearts = interpolate(frame, [at + 6 + text.length * 1.1, at + 20 + text.length * 1.1], [0, 1], clamp);
  return (
    <div
      style={{
        position: 'absolute', left: 60, right: 60, top: 110, background: '#fffdf6', borderRadius: 0,
        boxShadow: '0 0 0 6px #000, 14px 14px 0 6px rgba(0,0,0,0.5)', padding: '30px 34px', display: 'flex', gap: 26,
        transform: `translateY(${(1 - pin) * -320 - pout * 80}px) rotate(${-1.5 + pout * 4}deg)`, opacity: 1 - pout,
      }}
    >
      <svg width={110} height={110} viewBox="0 0 110 110" style={{ flex: 'none' }}>
        <IsoDefs id="av" />
        <rect width={110} height={110} fill="#7CFF6B" />
        <IsoCubes id="av" view={{ ox: 55, oy: 30, s: 40 }} cubes={[{ x: 0, y: 0, z: 0, b: 'grass' }]} />
      </svg>
      <div style={{ flex: 1 }}>
        <div style={{ fontFamily: RUBIK, fontWeight: 800, fontSize: 34, color: '#7a7f86', marginBottom: 10 }}>Add a comment…</div>
        <div style={{ fontFamily: PIXEL, fontWeight: 700, fontSize: 56, lineHeight: 1.12, color: '#15110c' }}>
          {text.slice(0, chars)}
          <span style={{ opacity: caret ? 1 : 0, color: '#3fae2a' }}>▌</span>
        </div>
        <div style={{ display: 'flex', gap: 18, marginTop: 14, fontFamily: PIXEL, fontWeight: 700, fontSize: 44, opacity: hearts }}>
          <span style={{ color: '#ff3b5c', transform: `scale(${0.6 + hearts * 0.4})`, display: 'inline-block' }}>♥ 1K</span>
          <span style={{ color: '#3fae2a' }}>REPLY</span>
        </div>
      </div>
    </div>
  );
};

/** XP-style progress bar along the bottom edge. */
export const XPBar: React.FC<{ total: number }> = ({ total }) => {
  const frame = useCurrentFrame();
  const p = frame / total;
  const segs = 18;
  const level = Math.min(10, Math.floor(p * 10) + 1);
  return (
    <div style={{ position: 'absolute', left: 80, right: 80, bottom: 46, height: 22 }}>
      <div style={{ position: 'absolute', inset: 0, background: '#1b1d22', boxShadow: '0 0 0 4px #000' }} />
      <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${p * 100}%`, background: 'linear-gradient(#b6ff6b, #49c22c)' }} />
      {Array.from({ length: segs - 1 }).map((_, i) => (
        <div key={i} style={{ position: 'absolute', top: 0, bottom: 0, left: `${((i + 1) / segs) * 100}%`, width: 4, background: '#000', opacity: 0.6 }} />
      ))}
      <div style={{
        position: 'absolute', left: '50%', top: -58, transform: 'translateX(-50%)', fontFamily: PIXEL, fontWeight: 700, fontSize: 48,
        color: '#7CFF6B', textShadow: '4px 4px 0 #000, -3px -3px 0 #000, 3px -3px 0 #000, -3px 3px 0 #000',
      }}>{level}</div>
    </div>
  );
};

/** A wipe of square pixels that covers the frame at `at` and clears 8 frames later. */
export const PixelWipe: React.FC<{ at: number; top?: number; height: number; color?: string }> = ({ at, top = 0, height, color = '#000' }) => {
  const frame = useCurrentFrame();
  const d = frame - at;
  if (d < -8 || d > 8) return null;
  const cell = 90;
  const cols = Math.ceil(1080 / cell);
  const rows = Math.ceil(height / cell);
  return (
    <div style={{ position: 'absolute', left: 0, top, width: 1080, height, overflow: 'hidden' }}>
      {Array.from({ length: cols * rows }).map((_, i) => {
        const c = i % cols;
        const r = Math.floor(i / cols);
        const delay = ((c * 7 + r * 13) % 5) - 2;
        const s = interpolate(d - delay, [-6, -1, 1, 6], [0, 1, 1, 0], clamp);
        return s > 0 ? (
          <div key={i} style={{ position: 'absolute', left: c * cell + (cell * (1 - s)) / 2, top: r * cell + (cell * (1 - s)) / 2, width: cell * s + 1, height: cell * s + 1, background: color }} />
        ) : null;
      })}
    </div>
  );
};
