import beatmap from '../data/beatmap.json';

export const FPS = 30;
export const W = 1080;
export const H = 1920;
export const TOTAL: number = beatmap.frames;
export const DURATION: number = beatmap.duration;

/** Bar starts in seconds (one bar = 8 detected beats at 172 bpm, i.e. a 4/4 bar of the half-time feel). */
const BARS: number[] = beatmap.bars;

/** Seconds at a (fractional) bar index: 10.5 = half way through bar 10. */
export const barSec = (b: number): number => {
  const i = Math.floor(b);
  const f = b - i;
  const t0 = i < BARS.length ? BARS[i] : DURATION;
  const t1 = i + 1 < BARS.length ? BARS[i + 1] : DURATION;
  return t0 + (t1 - t0) * f;
};
export const barF = (b: number): number => Math.round(barSec(b) * FPS);

const pick = (arr: number[], f: number) => arr[Math.max(0, Math.min(arr.length - 1, Math.round(f)))] ?? 0;
/** Kick/bass envelope (0..1) at a video frame. */
export const bassAt = (f: number) => pick(beatmap.bass, f);
/** Hi-hat/snare flux (0..1.5) at a video frame. */
export const hiAt = (f: number) => pick(beatmap.hi, f);
/** Smoothed loudness (0..1). */
export const rmsAt = (f: number) => pick(beatmap.rms, f);

/** Strong percussive hits (frame, strength). */
export const HITS: [number, number][] = (beatmap.hits as number[][]).map(([t, s]) => [Math.round(t * FPS), s]);

export type SectionName =
  | 'intro' | 'v1' | 'build1' | 'c1' | 'break' | 'v2' | 'c2' | 'trans2' | 'bridge' | 'trans3' | 'quiet' | 'c3' | 'c4' | 'outro';

/** Song map, in bars. Found by energy + bar-level self-similarity analysis of the track. */
export const SECTIONS: { name: SectionName; from: number; to: number }[] = [
  { name: 'intro', from: 0, to: 6 },    // synth intro, "mayday"
  { name: 'v1', from: 6, to: 10 },      // verse 1
  { name: 'build1', from: 10, to: 11 }, // band kicks in
  { name: 'c1', from: 11, to: 21 },     // chorus 1
  { name: 'break', from: 21, to: 22 },
  { name: 'v2', from: 22, to: 30 },     // verse 2
  { name: 'c2', from: 30, to: 39 },     // chorus 2
  { name: 'trans2', from: 39, to: 40 },
  { name: 'bridge', from: 40, to: 48 },
  { name: 'trans3', from: 48, to: 49 },
  { name: 'quiet', from: 49, to: 65 },  // breakdown / soft chorus
  { name: 'c3', from: 65, to: 74 },     // final choruses
  { name: 'c4', from: 74, to: 84 },
  { name: 'outro', from: 84, to: 999 },
];

export const sectionAt = (f: number) => {
  for (const s of SECTIONS) {
    if (f >= barF(s.from) && f < barF(Math.min(s.to, 86))) return s;
  }
  return SECTIONS[SECTIONS.length - 1];
};

/** Frames of each bar start between two bar indices (inclusive start, exclusive end). */
export const barFrames = (from: number, to: number, step = 1): number[] => {
  const out: number[] = [];
  for (let b = from; b < to - 1e-6; b += step) out.push(barF(b));
  return out;
};

/** 0..1 decay since the latest mark at or before f (exp decay with `tau` frames). */
export const decaySince = (f: number, marks: number[], tau: number): number => {
  let best = -1;
  for (const m of marks) {
    if (m <= f && m > best) best = m;
  }
  if (best < 0) return 0;
  return Math.exp(-(f - best) / tau);
};

export const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const ease = {
  linear: (t: number) => t,
  out: (t: number) => 1 - Math.pow(1 - t, 3),
  in: (t: number) => t * t * t,
  inOut: (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
};
