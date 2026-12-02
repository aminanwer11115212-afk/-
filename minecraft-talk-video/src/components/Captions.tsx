/**
 * Pixel karaoke captions from the voiceover's word timings.
 * Pages end at sentence/clause punctuation, a pause, or 4 words.
 */
import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { PIXEL } from '../lib/fonts';
import { WORDS, Word } from '../lib/timing';

const MAX_WORDS = 4;
const PAUSE = 0.45;

const pages: Word[][] = (() => {
  const out: Word[][] = [];
  let cur: Word[] = [];
  WORDS.forEach((w, i) => {
    const prev = WORDS[i - 1];
    if (cur.length && (cur.length >= MAX_WORDS || (prev && w.start - prev.end > PAUSE))) {
      out.push(cur);
      cur = [];
    }
    cur.push(w);
    if (/[.!?:,]$/.test(w.word) && cur.length >= 2) {
      out.push(cur);
      cur = [];
    }
  });
  if (cur.length) out.push(cur);
  return out;
})();

// Words that get the gold treatment
const HOT = new Set(['minecraft', 'blocks', 'magic', 'choice', 'castle', 'diamonds', 'creeper', 'survive', 'rules',
  'world', 'imagination', 'friends', 'blew', 'comments', 'built']);

export const Captions: React.FC<{ y: number }> = ({ y }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const idx = pages.findIndex((p, i) => {
    const end = Math.min(p[p.length - 1].end + 0.35, pages[i + 1]?.[0].start ?? Infinity);
    return t >= p[0].start - 0.06 && t < end;
  });
  if (idx < 0) return null;
  const page = pages[idx];
  const inF = Math.round((page[0].start - 0.06) * fps);
  const pop = spring({ frame: frame - inF, fps, config: { damping: 14, stiffness: 220, mass: 0.6 } });
  return (
    <div
      style={{
        position: 'absolute', left: 40, right: 40, top: y, display: 'flex', justifyContent: 'center',
        flexWrap: 'wrap', gap: '0 22px', transform: `translateY(-50%) scale(${interpolate(pop, [0, 1], [0.82, 1])})`,
        fontFamily: PIXEL, fontWeight: 700, fontSize: 84, lineHeight: 1.08, textAlign: 'center',
      }}
    >
      {page.map((w, i) => {
        const active = t >= w.start - 0.03 && t < (page[i + 1]?.start ?? w.end + 0.35);
        const said = t >= w.start - 0.03;
        const hot = HOT.has(w.word.toLowerCase().replace(/[^a-z]/g, ''));
        const color = active ? (hot ? '#ffd23f' : '#7CFF6B') : said ? '#ffffff' : 'rgba(255,255,255,0.72)';
        const lift = active ? interpolate(frame - Math.round(w.start * fps), [0, 3, 7], [0, -10, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) : 0;
        return (
          <span
            key={i}
            style={{
              color, display: 'inline-block', transform: `translateY(${lift}px)`,
              textShadow: '6px 6px 0 #000, -3px -3px 0 #000, 3px -3px 0 #000, -3px 3px 0 #000, 0 0 24px rgba(0,0,0,0.5)',
            }}
          >
            {w.word.toUpperCase()}
          </span>
        );
      })}
    </div>
  );
};
