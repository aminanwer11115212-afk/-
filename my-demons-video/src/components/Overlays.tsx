import React from 'react';
import { AbsoluteFill, Img, interpolate, random, staticFile, useCurrentFrame } from 'remotion';
import { Vignette } from '../toolkit';
import { AR_FONT, TITLE_FONT, UI_FONT } from '../lib/fonts';
import { TOTAL, barF, barFrames, clamp01, sectionAt, type SectionName } from '../lib/timing';
import { SHOTS } from '../timeline';

const CL = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

// ───────── flashes ─────────
type Flash = { f: number; o: number; tau: number; red?: boolean };
const DEMON_BARS = [20, 38, 47, 73, 83];
const FLASHES: Flash[] = (() => {
  const out: Flash[] = [];
  for (const s of SHOTS) if (s.flash) out.push({ f: barF(s.at), o: s.flash, tau: 6 });
  // a soft white kick on every bar of the choruses
  const chorusBars = [[12, 19], [31, 37], [66, 72], [75, 82]];
  for (const [a, b] of chorusBars) for (const f of barFrames(a, b)) out.push({ f, o: 0.16, tau: 4 });
  // red pulses on the half-time beats of each "my demons" bar (<= 2.9 per second)
  for (const b of DEMON_BARS) for (const f of barFrames(b, b + 1, 0.25)) out.push({ f, o: 0.22, tau: 4, red: true });
  return out;
})();

const Flashes: React.FC<{ f: number }> = ({ f }) => {
  let w = 0;
  let r = 0;
  for (const fl of FLASHES) {
    if (f < fl.f || f - fl.f > fl.tau * 5) continue;
    const v = fl.o * Math.exp(-(f - fl.f) / fl.tau);
    if (fl.red) r = Math.max(r, v);
    else w = Math.max(w, v);
  }
  return (
    <>
      {w > 0.005 ? <AbsoluteFill style={{ backgroundColor: '#fffaf0', opacity: w }} /> : null}
      {r > 0.005 ? <AbsoluteFill style={{ backgroundColor: '#ff1030', opacity: r, mixBlendMode: 'screen' }} /> : null}
    </>
  );
};

// ───────── red distress beacon (intro "mayday", the breaks) ─────────
const BEACON: [number, number][] = [[0, 3.5], [21, 22], [39, 40]];
const Beacon: React.FC<{ f: number }> = ({ f }) => {
  const r = BEACON.find(([a, b]) => f >= barF(a) && f < barF(b));
  if (!r) return null;
  const marks = barFrames(r[0], r[1], 0.5);
  let since = Infinity;
  for (const m of marks) if (f >= m) since = f - m;
  const pulse = Math.exp(-since / 9);
  const fadeIn = interpolate(f, [barF(r[0]), barF(r[0]) + 30], [0, 1], CL);
  return (
    <AbsoluteFill
      style={{
        mixBlendMode: 'screen',
        opacity: (0.25 + 0.75 * pulse) * fadeIn,
        background: 'radial-gradient(ellipse 95% 38% at 50% -6%, rgba(255,25,45,0.62), rgba(255,0,30,0) 72%)',
      }}
    />
  );
};

// ───────── titles ─────────
const Letters: React.FC<{ text: string; f: number; start: number; step: number; style: React.CSSProperties }> = ({ text, f, start, step, style }) => (
  <div style={{ display: 'flex', ...style }}>
    {text.split('').map((ch, i) => {
      const t0 = start + i * step;
      const o = interpolate(f, [t0, t0 + 10], [0, 1], CL);
      const jitter = f < t0 + 10 && random(`lt-${i}-${Math.floor(f / 2)}`) > 0.6 ? (random(`lj-${i}-${f}`) - 0.5) * 16 : 0;
      return (
        <span key={i} style={{ opacity: o, transform: `translateX(${jitter}px)`, display: 'inline-block', minWidth: ch === ' ' ? '0.5em' : undefined }}>
          {ch}
        </span>
      );
    })}
  </div>
);

const TitleBlock: React.FC<{ f: number; start: number; opacity: number; bottom: number }> = ({ f, start, opacity, bottom }) => (
  <AbsoluteFill style={{ justifyContent: 'flex-end', alignItems: 'center', paddingBottom: bottom, opacity }}>
    <AbsoluteFill style={{ background: 'linear-gradient(to top, rgba(0,0,0,0.75) 0%, rgba(0,0,0,0.45) 28%, rgba(0,0,0,0) 48%)' }} />
    <div style={{ fontFamily: UI_FONT, fontWeight: 300, fontSize: 34, letterSpacing: '0.85em', paddingLeft: '0.85em', color: 'rgba(225,232,255,0.9)', marginBottom: 30, position: 'relative', opacity: interpolate(f, [start, start + 20], [0, 1], CL) }}>
      STARSET
    </div>
    <Letters
      text="MY DEMONS"
      f={f}
      start={start + 6}
      step={3}
      style={{ position: 'relative', fontFamily: TITLE_FONT, fontSize: 82, letterSpacing: '0.14em', paddingLeft: '0.14em', color: '#f5f7ff', textShadow: '0 0 34px rgba(120,160,255,0.6), 0 0 4px rgba(255,255,255,0.6)' }}
    />
    <div
      style={{
        fontFamily: AR_FONT, fontWeight: 500, fontSize: 60, direction: 'rtl', marginTop: 26, position: 'relative', color: 'rgba(255,92,92,0.95)',
        textShadow: '0 0 26px rgba(255,0,40,0.7)', opacity: interpolate(f, [start + 34, start + 54], [0, 1], CL),
      }}
    >
      شياطيني
    </div>
  </AbsoluteFill>
);

const Titles: React.FC<{ f: number }> = ({ f }) => {
  const open = interpolate(f, [20, 40, barF(1.7), barF(2) - 4], [0, 1, 1, 0], CL);
  const endStart = barF(84.45);
  const close = interpolate(f, [endStart, endStart + 15, TOTAL - 40, TOTAL - 10], [0, 1, 1, 0], CL);
  return (
    <>
      {open > 0 ? <TitleBlock f={f} start={24} opacity={open} bottom={330} /> : null}
      {close > 0 ? <TitleBlock f={f} start={endStart} opacity={close} bottom={250} /> : null}
    </>
  );
};

// "MAYDAY" distress text, blinking on the half-time beat, with S-O-S under it
const Mayday: React.FC<{ f: number }> = ({ f }) => {
  const a = barF(2);
  const b = barF(3.45);
  if (f < a || f >= b) return null;
  const marks = barFrames(2, 3.45, 0.25);
  const on = marks.some((m) => f >= m && f < m + 11);
  const fade = interpolate(f, [b - 25, b], [1, 0], CL);
  const glitch = random(`md-${Math.floor(f / 2)}`) > 0.8 ? (random(`mdx-${f}`) - 0.5) * 18 : 0;
  return (
    <AbsoluteFill style={{ alignItems: 'center', paddingTop: 230, opacity: (on ? 1 : 0.18) * fade }}>
      <div style={{ fontFamily: TITLE_FONT, fontSize: 58, letterSpacing: '0.42em', paddingLeft: '0.42em', color: '#ff3d47', textShadow: `${glitch}px 0 0 rgba(0,255,255,0.55), 0 0 28px rgba(255,20,40,0.85)` }}>
        MAYDAY
      </div>
      <div style={{ fontFamily: UI_FONT, fontWeight: 500, fontSize: 30, letterSpacing: '0.5em', color: 'rgba(255,120,120,0.85)', marginTop: 18 }}>
        ··· ——— ···
      </div>
    </AbsoluteFill>
  );
};

// ───────── texture ─────────
const Grain: React.FC<{ f: number; opacity: number }> = ({ f, opacity }) => (
  <Img
    src={staticFile(`fx/grain_${f % 6}.png`)}
    style={{ position: 'absolute', left: 0, top: 0, width: 1080, height: 1920, opacity, mixBlendMode: 'overlay', pointerEvents: 'none' }}
  />
);

const VIG: Partial<Record<SectionName, number>> = { intro: 0.6, v1: 0.6, v2: 0.62, break: 0.7, quiet: 0.5, c1: 0.4, c2: 0.4, c3: 0.38, c4: 0.38, bridge: 0.45 };

export const Overlays: React.FC = () => {
  const f = useCurrentFrame();
  const sec = sectionAt(f).name;
  const endFade = interpolate(f, [TOTAL - 45, TOTAL - 4], [0, 1], CL);
  return (
    <>
      <Beacon f={f} />
      <Flashes f={f} />
      <Vignette intensity={VIG[sec] ?? 0.5} centerSize={42} />
      <Grain f={f} opacity={sec === 'quiet' ? 0.07 : 0.11} />
      <Mayday f={f} />
      <Titles f={f} />
      {endFade > 0 ? <AbsoluteFill style={{ backgroundColor: '#000', opacity: clamp01(endFade) }} /> : null}
    </>
  );
};
