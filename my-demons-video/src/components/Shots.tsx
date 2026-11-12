import React from 'react';
import { AbsoluteFill, Img, interpolate, random, staticFile, useCurrentFrame } from 'remotion';
import { coverGeom, focusPoint, ImgAt, meta, scaleAround, type Geom, type PhotoKey, type Pt } from './Photo';
import {
  GRADES,
  type GradeDef,
  type DoubleShotDef,
  type PhotoShotDef,
  type ShotDef,
  type SkyShotDef,
  type SpaceShotDef,
  type SplitShotDef,
  type VoidShotDef,
} from '../lib/types';
import { W, H, barF, bassAt, clamp01, ease, lerp } from '../lib/timing';

export type ShotTiming = { cut: number; end: number; seqStart: number; atBar: number; endBar: number };
type P<T> = { def: T; f: number; p: number; t: ShotTiming };

const CL = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

/** Frames of every quarter-bar (half-time beat) inside the shot. */
const quarterMarks = (t: ShotTiming) => {
  const out: number[] = [];
  for (let b = t.atBar; b < t.endBar - 1e-6; b += 0.25) out.push(barF(b));
  return out;
};
const sinceMark = (f: number, marks: number[]) => {
  let d = Infinity;
  let idx = -1;
  marks.forEach((m, i) => {
    if (f >= m && f - m < d) {
      d = f - m;
      idx = i;
    }
  });
  return { d, idx };
};

// ───────────────────────────── shared overlays ─────────────────────────────

const Tint: React.FC<{ g: GradeDef }> = ({ g }) =>
  g.tint ? <AbsoluteFill style={{ backgroundColor: g.tint.color, mixBlendMode: g.tint.blend, opacity: g.tint.opacity, pointerEvents: 'none' }} /> : null;

export const GodRays: React.FC<{ f: number; opacity?: number; warm?: boolean }> = ({ f, opacity = 0.55, warm = true }) => {
  const a = Math.sin(f / 70) * 3;
  const c = warm ? '255,228,180' : '190,215,255';
  const mask = 'linear-gradient(to bottom, black 0%, rgba(0,0,0,0.55) 40%, transparent 82%)';
  return (
    <AbsoluteFill style={{ mixBlendMode: 'screen', opacity, pointerEvents: 'none' }}>
      <AbsoluteFill
        style={{
          background: `repeating-conic-gradient(from ${180 + a}deg at 50% -14%, rgba(${c},0) 0deg, rgba(${c},0.30) 2.4deg, rgba(${c},0) 5.5deg, rgba(${c},0) 9.5deg)`,
          WebkitMaskImage: mask,
          maskImage: mask,
        }}
      />
      <AbsoluteFill style={{ background: `radial-gradient(ellipse 75% 32% at 50% -4%, rgba(${c},0.85), rgba(${c},0) 72%)` }} />
    </AbsoluteFill>
  );
};

export const Leak: React.FC<{ f: number; p: number; opacity?: number; cool?: boolean }> = ({ f, p, opacity = 0.7, cool }) => {
  const x = lerp(-15, 115, clamp01(p));
  const y = 22 + 12 * Math.sin(f / 45);
  const c1 = cool ? '90,170,255' : '255,140,50';
  const c2 = cool ? '60,90,255' : '255,60,30';
  const c3 = cool ? '170,220,255' : '255,205,120';
  return (
    <AbsoluteFill
      style={{
        mixBlendMode: 'screen',
        opacity,
        background: `radial-gradient(circle at ${x}% ${y}%, rgba(${c1},0.55), rgba(${c2},0.22) 24%, rgba(0,0,0,0) 52%), radial-gradient(circle at ${100 - x * 0.6}% ${78 - y / 3}%, rgba(${c3},0.32), rgba(0,0,0,0) 42%)`,
      }}
    />
  );
};

const Creep: React.FC<{ c: number }> = ({ c }) => {
  const a = lerp(58, 4, c);
  const b = lerp(105, 48, c);
  return <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 44%, rgba(0,0,0,0) ${a}%, rgba(0,0,0,0.94) ${b}%)` }} />;
};

const Circling: React.FC<{ f: number }> = ({ f }) => {
  const a = f * 1.6;
  return (
    <AbsoluteFill
      style={{
        background: `conic-gradient(from ${a}deg at 50% 45%, rgba(0,0,0,0.72) 0deg, rgba(0,0,0,0) 55deg, rgba(0,0,0,0) 105deg, rgba(0,0,0,0.6) 165deg, rgba(0,0,0,0) 220deg, rgba(0,0,0,0) 270deg, rgba(0,0,0,0.66) 330deg, rgba(0,0,0,0.72) 360deg)`,
      }}
    />
  );
};

export const Particles: React.FC<{ f: number; n?: number; seed: string; dir?: 'down' | 'up' | 'drift'; speed?: number; size?: number; color?: string; opacity?: number }> = ({
  f, n = 40, seed, dir = 'drift', speed = 1.5, size = 6, color = '255,240,220', opacity = 0.8,
}) => (
  <AbsoluteFill style={{ mixBlendMode: 'screen', opacity, pointerEvents: 'none' }}>
    {Array.from({ length: n }, (_, i) => {
      const r = (k: string) => random(`${seed}-${i}-${k}`);
      const sp = (0.35 + 0.65 * r('s')) * speed;
      const sz = 1.5 + r('z') * size;
      const sign = dir === 'down' ? 1 : dir === 'up' ? -1 : 0;
      const yRaw = r('y') * (H + 80) + sign * sp * f + (dir === 'drift' ? Math.sin(f / 50 + i) * 20 : 0);
      const y = ((yRaw % (H + 80)) + (H + 80)) % (H + 80) - 40;
      const x = r('x') * W + Math.sin(f / 40 + i * 1.7) * 14;
      const tw = 0.45 + 0.55 * Math.abs(Math.sin(f / (12 + r('t') * 20) + i));
      return (
        <div
          key={i}
          style={{
            position: 'absolute',
            left: x,
            top: y,
            width: sz * 4,
            height: sz * 4,
            borderRadius: '50%',
            opacity: tw,
            background: `radial-gradient(circle, rgba(${color},1) 0%, rgba(${color},0.35) 22%, rgba(${color},0) 60%)`,
          }}
        />
      );
    })}
  </AbsoluteFill>
);

const DemonEyes: React.FC<{ pts: Pt[]; r: number; f: number; o: number }> = ({ pts, r, f, o }) => {
  const flick = 0.75 + 0.25 * Math.abs(Math.sin(f * 0.9)) * (random(`eye-${Math.floor(f / 3)}`) > 0.15 ? 1 : 0.2);
  return (
    <>
      {pts.map(([x, y], i) => (
        <div
          key={i}
          style={{
            position: 'absolute',
            left: x - r * 3,
            top: y - r * 3,
            width: r * 6,
            height: r * 6,
            borderRadius: '50%',
            mixBlendMode: 'screen',
            opacity: o * flick,
            background:
              'radial-gradient(circle, rgba(255,245,215,1) 0%, rgba(255,70,40,0.95) 13%, rgba(225,0,25,0.55) 30%, rgba(150,0,10,0) 66%)',
          }}
        />
      ))}
    </>
  );
};

/** Horizontal slice glitch: copies of the content clipped into bands and shoved sideways. */
const Sliced: React.FC<{ active: boolean; seed: string; amount?: number; children: React.ReactNode }> = ({ active, seed, amount = 150, children }) => {
  if (!active) return <>{children}</>;
  const n = 8;
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const off = (random(`${seed}-${i}`) - 0.5) * amount * (random(`${seed}-j${i}`) > 0.55 ? 2.2 : 1);
        const top = (i / n) * 100;
        const bottom = 100 - ((i + 1) / n) * 100;
        return (
          <AbsoluteFill key={i} style={{ clipPath: `inset(${top}% 0 ${bottom}% 0)`, transform: `translateX(${off}px)` }}>
            {children}
          </AbsoluteFill>
        );
      })}
    </>
  );
};

/** Which side the demon leans to: away from where the face sits in the photo. */
const demonSide = (k: PhotoKey) => ((meta(k).face?.cx ?? 0.5) > 0.5 ? -1 : 1);

/**
 * "Save me if I become my demons": the camera pulls back, the room goes dark, and his own shadow
 * (from the AI person mask) rises behind him, bigger, until its red eyes sit above his head.
 * grow 0 = plain photo, 1 = the demon fully risen, >1 = it keeps swelling.
 */
const DemonLayers: React.FC<{ k: PhotoKey; fit: Geom; f: number; grow: number; filter: string; eyes: boolean }> = ({ k, fit, f, grow, filter, eyes }) => {
  const pull = ease.inOut(clamp01(grow));
  const extra = Math.max(0, grow - 1);
  const face = meta(k).face;
  // him: shrinks towards the bottom of the frame
  const pg = scaleAround(fit, lerp(1, 0.74, pull), W / 2, H);
  const em: Pt = face ? [(face.eyes[0][0] + face.eyes[1][0]) / 2, (face.eyes[0][1] + face.eyes[1][1]) / 2] : [0.5, 0.4];
  const ex = pg.x + em[0] * pg.w;
  const ey = pg.y + em[1] * pg.h;
  // the shadow: a bigger copy of him whose eyes rise above his head
  const kS = lerp(1, 1.38, pull) * (1 + extra * 0.8);
  const tx = lerp(ex, W * (0.5 + demonSide(k) * 0.05), pull);
  const ty = lerp(ey, H * 0.2, pull) - extra * 0.25 * H * 0.2;
  const s0 = scaleAround(pg, kS, ex, ey);
  const sg: Geom = { ...s0, x: s0.x + (tx - ex), y: s0.y + (ty - ey) };
  const shadowEyes: Pt[] = face ? face.eyes.map(([a, b]) => [sg.x + a * sg.w, sg.y + b * sg.h] as Pt) : [];
  const flick = 0.85 + 0.15 * random(`dm-${Math.floor(f / 2)}`);
  const maskS = 'radial-gradient(ellipse 60% 62% at 50% 36%, black 52%, transparent 98%)';
  const maskP = `radial-gradient(ellipse 62% 70% at 50% 40%, black ${lerp(150, 60, pull)}%, transparent ${lerp(200, 102, pull)}%)`;
  return (
    <>
      <ImgAt src={`photos/${k}_bgblur.jpg`} g={fit} style={{ filter: `${filter} brightness(${lerp(1, 0.45, pull).toFixed(3)})` }} />
      <ImgAt src={`photos/${k}_bg.jpg`} g={fit} style={{ filter, opacity: 1 - clamp01(pull * 1.6) }} />
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse 80% 55% at 50% 22%, rgba(120,0,16,0.5), rgba(6,0,2,0.97) 72%)', opacity: pull * 0.92 }} />
      <ImgAt src={`photos/${k}_shadow.webp`} g={sg} style={{ opacity: clamp01(grow * 1.3) * flick, WebkitMaskImage: maskS, maskImage: maskS }} />
      {eyes ? <DemonEyes pts={shadowEyes} r={face ? face.w * sg.w * 0.045 : 10} f={f} o={clamp01((grow - 0.55) * 3)} /> : null}
      <ImgAt src={`photos/${k}_cut.webp`} g={pg} style={{ filter, WebkitMaskImage: maskP, maskImage: maskP }} />
    </>
  );
};

// ───────────────────────────── shot kinds ─────────────────────────────

const PhotoShot: React.FC<P<PhotoShotDef>> = ({ def, f, p, t }) => {
  const m = def.m ?? {};
  const fx = def.fx ?? {};
  const k = def.img;
  const e = ease[m.ease ?? 'linear'](clamp01(p));
  const rot = m.rot ? lerp(m.rot[0], m.rot[1], e) : 0;
  const rotBoost = 1 + 1.9 * Math.abs(Math.sin((rot * Math.PI) / 180));
  const s = lerp(m.s?.[0] ?? 1.08, m.s?.[1] ?? 1.16, e) * rotBoost;
  const p0 = m.p0 ?? [0.5, 0.42];
  const p1 = m.p1 ?? p0;
  const pp: Pt = [lerp(p0[0], p1[0], e), lerp(p0[1], p1[1], e)];
  const focus = focusPoint(k, def.focus);
  const g = coverGeom(k, W, H, s, focus, pp);

  // colour grade
  const grade = GRADES[def.grade ?? 'none'];
  let filter = grade.filter;
  const gray = fx.desat ? lerp(fx.desat[0], fx.desat[1], ease.inOut(clamp01(p))) : 0;
  const colorIn = fx.colorIn ? clamp01(1 - (f - t.cut) / fx.colorIn) : 0;
  const gTot = Math.max(gray, colorIn);
  if (gTot > 0.001) filter += ` grayscale(${gTot.toFixed(3)})`;

  // layers
  const layered = !!(fx.parallax || fx.demon || fx.glow);
  const anchorX = pp[0] * W + (g.fit.x - g.raw.x);
  const anchorY = pp[1] * H + (g.fit.y - g.raw.y);
  const fg = scaleAround(g.fit, 1 + (fx.parallax ?? 0) * clamp01(p), anchorX, anchorY);

  const body = fx.demon ? (
    <DemonLayers
      k={k}
      fit={g.fit}
      f={f}
      grow={lerp(fx.demon.grow[0], fx.demon.grow[1], ease.inOut(clamp01(p)))}
      filter={filter}
      eyes={!!fx.demon.eyes}
    />
  ) : layered ? (
    <>
      <ImgAt src={fx.parallax ? `photos/${k}_bg.jpg` : `photos/${k}.jpg`} g={g.fit} style={{ filter }} />
      {fx.glow ? <ImgAt src={`photos/${k}_glow.webp`} g={fg} style={{ opacity: fx.glow, mixBlendMode: 'screen' }} /> : null}
      <ImgAt src={`photos/${k}_cut.webp`} g={fg} style={{ filter }} />
    </>
  ) : (
    <ImgAt src={`photos/${k}.jpg`} g={g.fit} style={{ filter }} />
  );

  const ghosts = fx.ghost ? (
    <>
      {[-1, 1].map((sgn) => {
        const off = sgn * (34 + 22 * Math.sin(f / 9 + sgn)) * (0.7 + bassAt(f));
        return (
          <ImgAt
            key={sgn}
            src={`photos/${k}.jpg`}
            g={{ ...g.fit, x: g.fit.x + off, y: g.fit.y + sgn * 6 }}
            style={{ filter, opacity: 0.42, mixBlendMode: sgn > 0 ? 'screen' : 'normal' }}
          />
        );
      })}
    </>
  ) : null;

  // beat-synced jitter
  let shakeX = 0;
  let shakeY = 0;
  if (fx.shake) {
    const b = bassAt(f);
    shakeX = (random(`sx-${f}`) - 0.5) * 2 * fx.shake * b;
    shakeY = (random(`sy-${f}`) - 0.5) * 2 * fx.shake * b;
  }

  // demon glitch / invert on the half-time beats
  const marks = quarterMarks(t);
  const { d, idx } = sinceMark(f, marks);
  const glitchOn = !!fx.demon?.glitch && d < 3 && idx >= 0;
  const invertOn = !!fx.demon?.invert && d < 2 && (idx === 1 || idx === 3);

  const voidScale = fx.void ? lerp(fx.void[0], fx.void[1], ease.inOut(clamp01(p))) : 1;
  const inner = (
    <AbsoluteFill style={{ transform: `translate(${shakeX}px, ${shakeY}px) rotate(${rot}deg)` }}>
      <Sliced active={glitchOn} seed={`g-${def.at}-${idx}`}>
        {body}
        {ghosts}
      </Sliced>
    </AbsoluteFill>
  );

  return (
    <AbsoluteFill style={{ overflow: 'hidden', backgroundColor: '#000', filter: invertOn ? 'invert(1)' : undefined }}>
      {fx.void ? (
        <AbsoluteFill
          style={{
            transform: `scale(${voidScale}) rotate(${(1 - voidScale) * -8}deg)`,
            overflow: 'hidden',
            boxShadow: '0 0 60px rgba(160,255,200,0.25)',
          }}
        >
          {inner}
        </AbsoluteFill>
      ) : (
        inner
      )}
      <Tint g={grade} />
      {fx.circling ? <Circling f={f} /> : null}
      {fx.creep ? <Creep c={lerp(fx.creep[0], fx.creep[1], ease.inOut(clamp01(p)))} /> : null}
      {fx.godrays ? <GodRays f={f} /> : null}
      {fx.leak ? <Leak f={f} p={p} cool={fx.leak === 'cool'} /> : null}
      {fx.demon ? (
        <AbsoluteFill style={{ mixBlendMode: 'multiply', background: 'radial-gradient(ellipse at 50% 40%, rgba(255,120,120,1) 20%, rgba(120,0,10,1) 100%)', opacity: 0.22 }} />
      ) : null}
      {fx.exposure ? (
        <AbsoluteFill style={{ backgroundColor: '#fff8ec', opacity: lerp(fx.exposure[0], fx.exposure[1], ease.in(clamp01(p))) }} />
      ) : null}
      {fx.fadeIn ? <AbsoluteFill style={{ backgroundColor: '#000', opacity: interpolate(f - t.cut, [0, fx.fadeIn], [1, 0], CL) }} /> : null}
      {fx.fadeOut ? <AbsoluteFill style={{ backgroundColor: '#000', opacity: interpolate(f, [t.end - fx.fadeOut, t.end], [0, 1], CL) }} /> : null}
    </AbsoluteFill>
  );
};

const LAYOUTS: Record<SplitShotDef['layout'], { x: number; y: number; w: number; h: number }[]> = {
  h2: [
    { x: 0, y: 0, w: W, h: H / 2 },
    { x: 0, y: H / 2, w: W, h: H / 2 },
  ],
  v3: [0, 1, 2].map((i) => ({ x: (W / 3) * i, y: 0, w: W / 3, h: H })),
  grid4: [0, 1, 2, 3].map((i) => ({ x: (i % 2) * (W / 2), y: Math.floor(i / 2) * (H / 2), w: W / 2, h: H / 2 })),
};

const SplitShot: React.FC<P<SplitShotDef>> = ({ def, f, p, t }) => {
  const boxes = LAYOUTS[def.layout];
  const q = barF(t.atBar + 0.25) - t.cut;
  return (
    <AbsoluteFill style={{ backgroundColor: '#000', overflow: 'hidden' }}>
      {def.panels.map((pan, i) => {
        const b = boxes[i];
        const enter = def.stagger ? t.cut + i * q : t.cut;
        const local = f - enter;
        if (local < -1) return null;
        const inP = ease.out(clamp01(local / 7));
        const dirX = def.layout === 'h2' ? (i === 0 ? -1 : 1) : 0;
        const dirY = def.layout === 'h2' ? 0 : i % 2 === 0 ? -1 : 1;
        const tx = (1 - inP) * dirX * b.w;
        const ty = (1 - inP) * dirY * b.h;
        const drift = (i % 2 === 0 ? -1 : 1) * 0.06 * p;
        const g = coverGeom(pan.img, b.w, b.h, lerp(1.08, 1.2, p), focusPoint(pan.img, pan.focus), [0.5 + drift, 0.45]).fit;
        const flash = interpolate(local, [0, 6], [0.6, 0], CL);
        return (
          <div key={i} style={{ position: 'absolute', left: b.x, top: b.y, width: b.w, height: b.h, overflow: 'hidden', transform: `translate(${tx}px, ${ty}px)` }}>
            <ImgAt src={`photos/${pan.img}.jpg`} g={g} style={{ filter: GRADES[pan.grade ?? def.grade ?? 'none'].filter }} />
            <Tint g={GRADES[pan.grade ?? def.grade ?? 'none']} />
            <div style={{ position: 'absolute', inset: 0, backgroundColor: '#fff', opacity: flash }} />
          </div>
        );
      })}
      {/* light seams between panels */}
      {boxes.slice(1).map((b, i) => (
        <div
          key={`seam-${i}`}
          style={{
            position: 'absolute',
            left: def.layout === 'h2' ? 0 : b.x - 2,
            top: def.layout === 'h2' ? b.y - 2 : def.layout === 'grid4' && i === 1 ? H / 2 - 2 : 0,
            width: def.layout === 'h2' || (def.layout === 'grid4' && i === 1) ? W : 4,
            height: def.layout === 'h2' || (def.layout === 'grid4' && i === 1) ? 4 : H,
            backgroundColor: 'rgba(255,248,235,0.9)',
            boxShadow: '0 0 22px rgba(255,220,170,0.9)',
          }}
        />
      ))}
    </AbsoluteFill>
  );
};

const DoubleShot: React.FC<P<DoubleShotDef>> = ({ def, p }) => {
  const gd = GRADES[def.grade ?? 'none'];
  const filter = gd.filter;
  const a = coverGeom(def.a, W, H, lerp(1.1, 1.24, p), focusPoint(def.a), [0.5, 0.42]).fit;
  const b = coverGeom(def.b, W, H, lerp(1.3, 1.1, p), focusPoint(def.b), [0.5, 0.42]).fit;
  const ob = interpolate(p, [0, 0.45], [0.15, 0.9], CL);
  const oa = interpolate(p, [0.5, 0.97], [1, 0], CL);
  return (
    <AbsoluteFill style={{ backgroundColor: '#000', overflow: 'hidden' }}>
      <ImgAt src={`photos/${def.a}.jpg`} g={a} style={{ filter, opacity: oa }} />
      <ImgAt src={`photos/${def.b}.jpg`} g={b} style={{ filter, opacity: ob, mixBlendMode: 'screen' }} />
      <Tint g={gd} />
    </AbsoluteFill>
  );
};

const SkyShot: React.FC<P<SkyShotDef>> = ({ def, f, p }) => {
  const e = ease.inOut(clamp01(p));
  const gd = GRADES[def.grade ?? 'golden'];
  const grade = gd.filter;
  const plate = coverGeom(def.plate, W, H, 1.32, [0.5, 0.5], [0.5, lerp(0.4, 0.62, e)]).fit;
  const pm = meta(def.img);
  const focus = focusPoint(def.img);
  const py = lerp(def.rise?.[0] ?? 0.58, def.rise?.[1] ?? 0.38, e);
  // keep the cut-out's bottom edge below the frame
  const baseH = pm.h * Math.max(W / pm.w, H / pm.h);
  const sNeed = (H * (1 - py)) / ((1 - focus[1]) * baseH) + 0.02;
  const s = Math.max(lerp(def.scale?.[0] ?? 1.08, def.scale?.[1] ?? 1.16, e), sNeed);
  const ga = coverGeom(def.img, W, H, s, focus, [0.5, py]);
  const actor: Geom = { ...ga.raw, x: ga.fit.x };
  const rot = def.rot ? lerp(def.rot[0], def.rot[1], e) : 0;
  return (
    <AbsoluteFill style={{ backgroundColor: '#000', overflow: 'hidden' }}>
      <ImgAt src={`photos/${def.plate}_bgblur.jpg`} g={plate} style={{ filter: `${grade} brightness(1.12)` }} />
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse 90% 45% at 50% 0%, rgba(255,236,200,0.85), rgba(255,200,140,0) 70%)', mixBlendMode: 'screen' }} />
      <GodRays f={f} opacity={0.6} />
      <Particles f={f} seed={`sky-${def.at}`} dir="down" speed={7} n={36} size={5} opacity={0.7} />
      <AbsoluteFill style={{ transform: `rotate(${rot}deg)` }}>
        <ImgAt src={`photos/${def.img}_glow.webp`} g={actor} style={{ opacity: 0.6, mixBlendMode: 'screen' }} />
        <ImgAt src={`photos/${def.img}_cut.webp`} g={actor} style={{ filter: grade }} />
      </AbsoluteFill>
      <Tint g={gd} />
      <Leak f={f} p={p} opacity={0.45} />
    </AbsoluteFill>
  );
};

const Warp: React.FC<{ f: number; f0: number; f1: number }> = ({ f, f0, f1 }) => {
  const a = clamp01((f - f0) / Math.max(1, f1 - f0));
  const dist = 2 * (f - f0) + 10 * (f1 - f0) * a * a * a;
  const cx = W / 2;
  const cy = H * 0.45;
  const maxR = 1250;
  return (
    <svg width={W} height={H} style={{ position: 'absolute', inset: 0, mixBlendMode: 'screen' }}>
      {Array.from({ length: 150 }, (_, i) => {
        const ang = random(`wa-${i}`) * Math.PI * 2;
        const sp = 0.5 + random(`ws-${i}`);
        const r = (random(`wr-${i}`) * maxR + dist * sp * 6) % maxR;
        const len = (8 + a * a * 340) * sp * (0.25 + r / maxR);
        const x1 = cx + Math.cos(ang) * r;
        const y1 = cy + Math.sin(ang) * r;
        const x2 = cx + Math.cos(ang) * (r + len);
        const y2 = cy + Math.sin(ang) * (r + len);
        const o = (0.25 + 0.75 * a) * Math.min(1, r / 160);
        return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={`rgba(205,228,255,${o.toFixed(3)})`} strokeWidth={1.2 + 2.2 * a * sp} strokeLinecap="round" />;
      })}
    </svg>
  );
};

const SpaceShot: React.FC<P<SpaceShotDef>> = ({ def, f, p, t }) => {
  const e = ease.inOut(clamp01(p));
  const dur = t.end - t.cut;
  const nebS = 1.32;
  const nebW = 1400 * Math.max(W / 1400, H / 2500) * nebS;
  const nebH = 2500 * Math.max(W / 1400, H / 2500) * nebS;
  const twinkle = 0.7 + 0.3 * Math.sin(f / 7);
  return (
    <AbsoluteFill style={{ backgroundColor: '#03030a', overflow: 'hidden' }}>
      <Img
        src={staticFile('space/nebula.jpg')}
        style={{
          position: 'absolute', left: (W - nebW) / 2, top: (H - nebH) / 2, width: nebW, height: nebH,
          transform: `rotate(${Math.max(-4, Math.min(4, ((f - t.cut) / 30) * 0.35 - 1.5))}deg) translateY(${-(f - t.cut) * 0.3}px)`,
        }}
      />
      <Img src={staticFile('space/stars_0.png')} style={{ position: 'absolute', left: -160, top: -300 + (f - t.cut) * 0.4, width: 1400, height: 2500 }} />
      <Img src={staticFile('space/stars_1.png')} style={{ position: 'absolute', left: -160, top: -520 + (f - t.cut) * 1.1, width: 1400, height: 2500, opacity: twinkle }} />
      {def.sun ? (
        <AbsoluteFill
          style={{
            mixBlendMode: 'screen',
            opacity: lerp(def.sun[0], def.sun[1], e),
            background: `radial-gradient(ellipse 85% 42% at 50% ${lerp(118, 86, e)}%, rgba(255,214,150,0.95), rgba(255,130,70,0.4) 34%, rgba(0,0,0,0) 72%)`,
          }}
        />
      ) : null}
      {def.warp ? <Warp f={f} f0={t.cut + def.warp[0] * dur} f1={t.cut + def.warp[1] * dur} /> : null}
      {def.actors.map((a, i) => {
        const pm = meta(a.img);
        const focus = focusPoint(a.img);
        const h = H * lerp(a.s[0], a.s[1], e);
        const w = h * (pm.w / pm.h);
        const bob = Math.sin(f / 38 + i * 2) * 10;
        const fxp = a.flip ? 1 - focus[0] : focus[0];
        const x = lerp(a.x[0], a.x[1], e) * W - fxp * w;
        const y = lerp(a.y[0], a.y[1], e) * H - focus[1] * h + bob;
        const rot = a.rot ? lerp(a.rot[0], a.rot[1], e) : 0;
        const o = !a.o ? 1 : a.o[0] < a.o[1]
          ? lerp(a.o[0], a.o[1], ease.out(clamp01(p / 0.22)))
          : lerp(a.o[0], a.o[1], ease.inOut(clamp01((p - 0.55) / 0.45)));
        const mask = 'linear-gradient(to bottom, black 48%, rgba(0,0,0,0.6) 66%, transparent 86%)';
        const box: React.CSSProperties = {
          position: 'absolute', left: 0, top: 0, width: w, height: h,
          transform: `translate(${x}px, ${y}px) rotate(${rot}deg)${a.flip ? ' scaleX(-1)' : ''}`,
          WebkitMaskImage: mask, maskImage: mask,
        };
        return (
          <React.Fragment key={i}>
            <Img src={staticFile(`photos/${a.img}_glowblue.webp`)} style={{ ...box, opacity: 0.85 * o, mixBlendMode: 'screen' }} />
            <Img src={staticFile(`photos/${a.img}_cut.webp`)} style={{ ...box, opacity: o, filter: GRADES.space.filter }} />
          </React.Fragment>
        );
      })}
      <Particles f={f} seed={`sp-${def.at}`} dir="up" speed={0.6} n={30} size={4} color="200,220,255" opacity={0.55} />
    </AbsoluteFill>
  );
};

const VoidShot: React.FC<P<VoidShotDef>> = ({ def, f, t }) => {
  const marks = quarterMarks(t);
  const { d, idx } = sinceMark(f, marks);
  const glitchOn = !!def.glitch && d < 3 && idx >= 0;
  let content: React.ReactNode = null;
  if (def.shadowOf) {
    const k = def.shadowOf;
    const g = coverGeom(k, W, H, 1.06, focusPoint(k), [0.5, 0.45]).fit;
    const face = meta(k).face;
    const eyes: Pt[] = face ? face.eyes.map(([ex, ey]) => [g.x + ex * g.w, g.y + ey * g.h] as Pt) : [];
    const breathe = 0.55 + 0.2 * Math.sin((f - t.cut) / 8);
    content = (
      <>
        <ImgAt src={`photos/${k}_shadow.webp`} g={g} style={{ opacity: breathe }} />
        <DemonEyes pts={eyes} r={face ? face.w * g.w * 0.045 : 10} f={f} o={0.9} />
      </>
    );
  }
  return (
    <AbsoluteFill style={{ backgroundColor: '#000', overflow: 'hidden' }}>
      <Sliced active={glitchOn} seed={`v-${def.at}-${idx}`} amount={120}>
        {content}
      </Sliced>
    </AbsoluteFill>
  );
};

export const ShotView: React.FC<{ def: ShotDef; t: ShotTiming }> = ({ def, t }) => {
  const local = useCurrentFrame();
  const f = t.seqStart + local;
  const p = (f - t.cut) / Math.max(1, t.end - t.cut);
  switch (def.kind) {
    case 'photo':
      return <PhotoShot def={def} f={f} p={p} t={t} />;
    case 'split':
      return <SplitShot def={def} f={f} p={p} t={t} />;
    case 'double':
      return <DoubleShot def={def} f={f} p={p} t={t} />;
    case 'sky':
      return <SkyShot def={def} f={f} p={p} t={t} />;
    case 'space':
      return <SpaceShot def={def} f={f} p={p} t={t} />;
    case 'void':
      return <VoidShot def={def} f={f} p={p} t={t} />;
  }
};
