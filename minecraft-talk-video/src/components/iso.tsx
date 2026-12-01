/**
 * Isometric voxels in SVG: an original blocky look, drawn from code.
 *
 * Each cube face is a unit square drawn under an affine transform, filled with a
 * pixel pattern defined once per block face, so a few hundred cubes stay cheap.
 * Faces hidden by a neighbour are skipped; cubes are painted back to front.
 */
import React from 'react';

export type Block =
  | 'grass' | 'dirt' | 'stone' | 'plank' | 'log' | 'leaves' | 'water' | 'sand'
  | 'gem' | 'roof' | 'glass' | 'cloud' | 'cobble' | 'torch' | 'skin' | 'shirtA'
  | 'shirtB' | 'shirtC' | 'pants' | 'hair' | 'flag' | 'gold';

export interface Cube {
  x: number; y: number; z: number;
  b: Block;
  /** edge length in grid units (default 1) */
  k?: number;
  /** extra screen offset in px, for drops and explosions */
  dx?: number; dy?: number;
  opacity?: number;
  /** darken 0..1 (night) */
  dark?: number;
  /** glow halo colour */
  glow?: string;
}

type Face = 'top' | 'left' | 'right';

// Palette: [top, left, right] base colours plus a pixel-noise colour per face.
const PAL: Record<Block, { top: string[]; side: string[] }> = {
  grass: { top: ['#6cc04a', '#5aa83c', '#7fd25a'], side: ['#8b5a2b', '#74481f', '#a06a36'] },
  dirt: { top: ['#8b5a2b', '#74481f', '#a06a36'], side: ['#8b5a2b', '#74481f', '#a06a36'] },
  stone: { top: ['#8f949c', '#7c8189', '#a3a8b0'], side: ['#8f949c', '#7c8189', '#a3a8b0'] },
  cobble: { top: ['#7a7f86', '#61656b', '#979ca3'], side: ['#7a7f86', '#61656b', '#979ca3'] },
  plank: { top: ['#c08a4f', '#a87540', '#d39c5d'], side: ['#c08a4f', '#a87540', '#d39c5d'] },
  log: { top: ['#b88a52', '#9c7343', '#cf9f62'], side: ['#6b4a2b', '#573a20', '#7d5834'] },
  leaves: { top: ['#3f9a3a', '#2f7f2c', '#55b14c'], side: ['#3f9a3a', '#2f7f2c', '#55b14c'] },
  water: { top: ['#3f86e0', '#3576c9', '#5598ea'], side: ['#2f69b8', '#295ea6', '#3d79c8'] },
  sand: { top: ['#e6d79c', '#d6c588', '#f1e4b0'], side: ['#e6d79c', '#d6c588', '#f1e4b0'] },
  gem: { top: ['#8f949c', '#5ff3ea', '#a3a8b0'], side: ['#8f949c', '#5ff3ea', '#a3a8b0'] },
  gold: { top: ['#8f949c', '#ffd23f', '#a3a8b0'], side: ['#8f949c', '#ffd23f', '#a3a8b0'] },
  roof: { top: ['#b5482f', '#963a25', '#c95a3e'], side: ['#b5482f', '#963a25', '#c95a3e'] },
  glass: { top: ['#cdeeff', '#b4e2fb', '#e6f7ff'], side: ['#a9dcf5', '#8fcbe9', '#c4e9fb'] },
  cloud: { top: ['#ffffff', '#f2f5fa', '#ffffff'], side: ['#e6ebf3', '#dbe2ec', '#eef2f8'] },
  torch: { top: ['#ffd25a', '#ffb52e', '#fff08a'], side: ['#7d5834', '#6b4a2b', '#ffcf4a'] },
  skin: { top: ['#a8724e', '#9a6646', '#b57d57'], side: ['#a8724e', '#9a6646', '#b57d57'] },
  hair: { top: ['#2a1d17', '#1f1511', '#36261d'], side: ['#2a1d17', '#1f1511', '#36261d'] },
  shirtA: { top: ['#ff7a2e', '#e8681f', '#ff9248'], side: ['#ff7a2e', '#e8681f', '#ff9248'] },
  shirtB: { top: ['#3d7bf2', '#2f68d6', '#5a91ff'], side: ['#3d7bf2', '#2f68d6', '#5a91ff'] },
  shirtC: { top: ['#b04ee0', '#9640c4', '#c46af0'], side: ['#b04ee0', '#9640c4', '#c46af0'] },
  pants: { top: ['#36405a', '#2b3349', '#424d6b'], side: ['#36405a', '#2b3349', '#424d6b'] },
  flag: { top: ['#ff4d4d', '#e03b3b', '#ff6b6b'], side: ['#ff4d4d', '#e03b3b', '#ff6b6b'] },
};

const SHADE: Record<Face, number> = { top: 0, left: 0.16, right: 0.32 };
const N = 6; // pixels per face edge

// Deterministic noise so every render paints the same pixels
const hash = (a: number, b: number, c: number) => {
  const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
  return s - Math.floor(s);
};

const pixelsFor = (b: Block, face: Face) => {
  const p = face === 'top' ? PAL[b].top : PAL[b].side;
  const out: { i: number; j: number; c: string }[] = [];
  const seed = b.length * 13 + (face === 'top' ? 1 : face === 'left' ? 2 : 3);
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < N; j++) {
      const h = hash(i, j, seed);
      // grass sides: green fringe on the top row
      if (b === 'grass' && face !== 'top' && j === 0) {
        out.push({ i, j, c: h < 0.5 ? '#6cc04a' : '#5aa83c' });
        continue;
      }
      if (b === 'grass' && face !== 'top' && j === 1 && h < 0.35) {
        out.push({ i, j, c: '#5aa83c' });
        continue;
      }
      if (b === 'plank' && j % 3 === 2) { out.push({ i, j, c: '#8f6233' }); continue; }
      if (b === 'log' && face !== 'top' && i % 2 === 0 && h < 0.5) { out.push({ i, j, c: '#4a321c' }); continue; }
      if ((b === 'gem' || b === 'gold') && h > 0.8) { out.push({ i, j, c: p[1] }); continue; }
      if (b === 'glass' && (i === 0 || j === 0 || i === N - 1 || j === N - 1)) { out.push({ i, j, c: '#ffffff' }); continue; }
      if (b === 'torch' && face !== 'top' && j < 2) { out.push({ i, j, c: '#ffcf4a' }); continue; }
      if (h < 0.22) out.push({ i, j, c: p[1] });
      else if (h > 0.84) out.push({ i, j, c: p[2] });
    }
  }
  return out;
};

const BLOCKS = Object.keys(PAL) as Block[];
const FACES: Face[] = ['top', 'left', 'right'];

/** <defs> with one pixel pattern per block face. Render once per <svg>. */
export const IsoDefs: React.FC<{ id: string }> = ({ id }) => (
  <defs>
    {BLOCKS.flatMap((b) =>
      FACES.map((face) => {
        const p = face === 'top' ? PAL[b].top : PAL[b].side;
        return (
          <pattern key={`${b}-${face}`} id={`${id}-${b}-${face}`} patternUnits="userSpaceOnUse" width={1} height={1}>
            <rect width={1} height={1} fill={p[0]} />
            {pixelsFor(b, face).map(({ i, j, c }) => (
              <rect key={`${i}-${j}`} x={i / N} y={j / N} width={1 / N + 0.004} height={1 / N + 0.004} fill={c} />
            ))}
          </pattern>
        );
      }),
    )}
  </defs>
);

export interface IsoView {
  /** screen position of grid origin */
  ox: number; oy: number;
  /** half tile width in px */
  s: number;
}

/** Screen position of the centre of a cube's top face */
export const project = (v: IsoView, x: number, y: number, z: number) => ({
  x: v.ox + (x - y) * v.s,
  y: v.oy + (x + y) * (v.s / 2) - z * v.s,
});

const key = (x: number, y: number, z: number) => `${x},${y},${z}`;

export const IsoCubes: React.FC<{ id: string; view: IsoView; cubes: Cube[]; outline?: number }> = ({
  id, view, cubes, outline = 0.5,
}) => {
  const solid = new Set<string>();
  for (const c of cubes) {
    if ((c.k ?? 1) === 1 && !c.dx && !c.dy && (c.opacity ?? 1) >= 1 && c.b !== 'glass' && c.b !== 'water') {
      solid.add(key(c.x, c.y, c.z));
    }
  }
  const sorted = [...cubes].sort((a, b) => a.x + a.y + a.z - (b.x + b.y + b.z) || a.z - b.z);
  return (
    <g>
      {sorted.map((c, idx) => {
        const k = c.k ?? 1;
        const s = view.s * k;
        const q = s / 2;
        const h = s;
        const p = project(view, c.x + (k - 1) / 2, c.y + (k - 1) / 2, c.z + (k - 1));
        const cx = p.x + (c.dx ?? 0);
        const cy = p.y + (c.dy ?? 0) - (k - 1) * 0; // top-face centre
        const W = { x: cx - s, y: cy };
        const S = { x: cx, y: cy + q };
        const unit = k === 1 && !c.dx && !c.dy;
        const showTop = !(unit && solid.has(key(c.x, c.y, c.z + 1)));
        const showLeft = !(unit && solid.has(key(c.x, c.y + 1, c.z)));
        const showRight = !(unit && solid.has(key(c.x + 1, c.y, c.z)));
        if (!showTop && !showLeft && !showRight) return null;
        const dark = c.dark ?? 0;
        const faces: [Face, string, boolean][] = [
          ['top', `matrix(${s} ${-q} ${s} ${q} ${W.x} ${W.y})`, showTop],
          ['left', `matrix(${s} ${q} 0 ${h} ${W.x} ${W.y})`, showLeft],
          ['right', `matrix(${s} ${-q} 0 ${h} ${S.x} ${S.y})`, showRight],
        ];
        return (
          <g key={idx} opacity={c.opacity ?? 1}>
            {c.glow ? (
              <circle cx={cx} cy={cy + q} r={s * 2.2} fill={c.glow} opacity={0.35} style={{ filter: 'blur(14px)' }} />
            ) : null}
            {faces.map(([face, m, show]) =>
              show ? (
                <g key={face} transform={m}>
                  <rect width={1} height={1} fill={`url(#${id}-${c.b}-${face})`}
                    stroke="#1b1410" strokeOpacity={0.35} strokeWidth={outline / s} />
                  {SHADE[face] + dark > 0 ? (
                    <rect width={1} height={1} fill={dark > 0 ? '#0b1030' : '#000'} opacity={Math.min(0.92, SHADE[face] + dark * 0.75)} />
                  ) : null}
                </g>
              ) : null,
            )}
          </g>
        );
      })}
    </g>
  );
};
