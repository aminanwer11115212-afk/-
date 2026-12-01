import vo from '../data/voiceover.json';

export const FPS = 30;
export const W = 1080;
export const H = 1920;

export interface Word { word: string; start: number; end: number }
export interface Line { index: number; text: string; start: number; end: number; words: Word[] }

export const LINES = vo.lines as Line[];
export const WORDS: Word[] = LINES.flatMap((l) => l.words);
export const DURATION = vo.duration as number;
// hold the end card a moment past the last breath
export const TOTAL = Math.ceil((DURATION + 0.6) * FPS);

export const f = (sec: number) => Math.round(sec * FPS);

const clean = (s: string) => s.toLowerCase().replace(/[^a-z0-9']/g, '');

/** Start of line n (1-based), in seconds */
export const lineStart = (n: number) => LINES[n - 1].start;
export const lineEnd = (n: number) => LINES[n - 1].end;

/** When `word` is spoken in line n (the k-th time it occurs there), in seconds */
export const wordAt = (n: number, word: string, k = 0): number => {
  const hits = LINES[n - 1].words.filter((w) => clean(w.word) === clean(word));
  if (!hits[k]) throw new Error(`"${word}" not in line ${n}`);
  return hits[k].start;
};
