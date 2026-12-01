/**
 * B-roll dioramas for the split-screen lines, all built from IsoCubes.
 * Every scene is an original blocky world drawn from code.
 */
import React from 'react';
import { Easing, interpolate, interpolateColors, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Cube, IsoCubes, IsoDefs, IsoView, project } from './iso';
import { PIXEL } from '../lib/fonts';

export const PANEL_W = 1080;
export const PANEL_H = 860;

const hash = (a: number, b: number) => {
  const s = Math.sin(a * 91.7 + b * 47.3) * 43758.5453;
  return s - Math.floor(s);
};
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

// ---------- terrain ----------
const SIZE = 12;
const heightAt = (x: number, y: number) => {
  const h = 2.2 + Math.sin(x * 0.55) * 1.1 + Math.cos(y * 0.45 + 1) * 1.0 + Math.sin((x + y) * 0.3) * 0.6;
  return Math.max(0, Math.round(h));
};
const TREES = [[2, 3], [8, 2], [4, 8], [9, 9], [6, 5]];

const terrain = (): Cube[] => {
  const cubes: Cube[] = [];
  for (let x = 0; x < SIZE; x++) {
    for (let y = 0; y < SIZE; y++) {
      const h = heightAt(x, y);
      if (h <= 1) {
        cubes.push({ x, y, z: 0, b: 'sand' });
        cubes.push({ x, y, z: 1, b: 'water' });
        continue;
      }
      for (let z = 0; z < h; z++) cubes.push({ x, y, z, b: z === h - 1 ? 'grass' : z < h - 2 ? 'stone' : 'dirt' });
    }
  }
  for (const [tx, ty] of TREES) {
    const h = heightAt(tx, ty);
    if (h <= 1) continue;
    for (let z = h; z < h + 3; z++) cubes.push({ x: tx, y: ty, z, b: 'log' });
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
      cubes.push({ x: tx + dx, y: ty + dy, z: h + 3, b: 'leaves' });
      if (Math.abs(dx) + Math.abs(dy) < 2) cubes.push({ x: tx + dx, y: ty + dy, z: h + 4, b: 'leaves' });
    }
  }
  return cubes;
};
const TERRAIN = terrain();

const Sky: React.FC<{ night?: number; children?: React.ReactNode }> = ({ night = 0, children }) => {
  const top = interpolateColors(night, [0, 0.5, 1], ['#5fb4ff', '#f08a5d', '#0b1033']);
  const bottom = interpolateColors(night, [0, 0.5, 1], ['#bfe6ff', '#ffcf8a', '#1d2558']);
  return (
    <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(${top}, ${bottom})` }}>{children}</div>
  );
};

const Clouds: React.FC<{ t: number; night?: number }> = ({ t, night = 0 }) => (
  <svg width={PANEL_W} height={PANEL_H} style={{ position: 'absolute', inset: 0, opacity: 1 - night * 0.8 }}>
    {[0, 1, 2, 3].map((i) => {
      const x = ((i * 330 + t * (14 + i * 4)) % 1400) - 200;
      const y = 70 + i * 55;
      return (
        <g key={i} opacity={0.9}>
          <rect x={x} y={y} width={180} height={34} fill="#fff" />
          <rect x={x + 40} y={y - 22} width={90} height={22} fill="#fff" />
        </g>
      );
    })}
  </svg>
);

const Stars: React.FC<{ on: number; frame: number }> = ({ on, frame }) => (
  <svg width={PANEL_W} height={PANEL_H} style={{ position: 'absolute', inset: 0, opacity: on }}>
    {Array.from({ length: 60 }).map((_, i) => {
      const tw = 0.5 + 0.5 * Math.sin(frame * 0.2 + i);
      return <rect key={i} x={hash(i, 1) * PANEL_W} y={hash(i, 2) * PANEL_H * 0.5} width={6} height={6} fill="#fff" opacity={0.4 + tw * 0.6} />;
    })}
  </svg>
);

const Panel: React.FC<{ id: string; children: React.ReactNode; shake?: number }> = ({ id, children, shake = 0 }) => {
  const frame = useCurrentFrame();
  const sx = shake ? Math.sin(frame * 2.1) * shake : 0;
  const sy = shake ? Math.cos(frame * 2.7) * shake : 0;
  return (
    <svg width={PANEL_W} height={PANEL_H} viewBox={`0 0 ${PANEL_W} ${PANEL_H}`} style={{ position: 'absolute', inset: 0 }}>
      <IsoDefs id={id} />
      <g transform={`translate(${sx} ${sy})`}>{children}</g>
    </svg>
  );
};

/** Scene A: the world rises out of nothing, block column by column. */
export const WorldRise: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const view: IsoView = { ox: PANEL_W / 2, oy: 250 + interpolate(frame, [0, dur], [10, -20]), s: 38 + interpolate(frame, [0, dur], [0, 4]) };
  const cubes = TERRAIN.map((c) => {
    const d = Math.hypot(c.x - SIZE / 2, c.y - SIZE / 2);
    const start = 4 + d * 3.2 + c.z * 1.5;
    const p = spring({ frame: frame - start, fps, config: { damping: 12, stiffness: 140 } });
    return { ...c, dy: (1 - p) * -260, opacity: Math.min(1, p * 2) };
  }).filter((c) => (c.opacity ?? 0) > 0.01);
  return (
    <>
      <Sky />
      <Clouds t={t} />
      <Panel id="wr">
        <IsoCubes id="wr" view={view} cubes={cubes} />
      </Panel>
    </>
  );
};

/** Scene B: one block lands, then the choices fan out around it. */
export const OneBlock: React.FC<{ chooseAt: number }> = ({ chooseAt }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const land = spring({ frame: frame - 2, fps, config: { damping: 9, stiffness: 120 } });
  const choices: Cube['b'][] = ['stone', 'plank', 'gem', 'glass', 'sand', 'log', 'gold', 'leaves'];
  const r = 300;
  const shake = interpolate(frame, [12, 16, 22], [0, 6, 0], clamp);
  return (
    <>
      <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(circle at 50% 55%, #3a4a6b, #141a2b 70%)' }} />
      <Panel id="ob" shake={shake}>
        {choices.map((b, i) => {
          const p = spring({ frame: frame - chooseAt - i * 2, fps, config: { damping: 12, stiffness: 160 } });
          const a = (i / choices.length) * Math.PI * 2 - Math.PI / 2;
          const cx = PANEL_W / 2 + Math.cos(a) * r * p;
          const cy = PANEL_H / 2 + Math.sin(a) * r * 0.62 * p;
          return p > 0.01 ? (
            <IsoCubes key={b} id="ob" view={{ ox: cx, oy: cy - 40, s: 44 * p }} cubes={[{ x: 0, y: 0, z: 0, b }]} />
          ) : null;
        })}
        <IsoCubes id="ob" view={{ ox: PANEL_W / 2, oy: PANEL_H / 2 - 120 - (1 - land) * 600, s: 120 }} cubes={[{ x: 0, y: 0, z: 0, b: 'grass' }]} />
      </Panel>
    </>
  );
};

// ---------- house ----------
export const house = (ox = 0, oy = 0, z0 = 1): Cube[] => {
  const c: Cube[] = [];
  const Wd = 5, D = 4;
  for (let z = z0; z < z0 + 3; z++) {
    for (let x = 0; x < Wd; x++) for (let y = 0; y < D; y++) {
      const edge = x === 0 || y === 0 || x === Wd - 1 || y === D - 1;
      if (!edge) continue;
      const corner = (x === 0 || x === Wd - 1) && (y === 0 || y === D - 1);
      const door = x === 2 && y === D - 1 && z < z0 + 2;
      const win = ((x === Wd - 1 && y === 1) || (x === 1 && y === D - 1)) && z === z0 + 1;
      if (door) continue;
      c.push({ x: ox + x, y: oy + y, z, b: corner ? 'log' : win ? 'glass' : 'plank' });
    }
  }
  for (let l = 0; l < 2; l++) {
    for (let x = l; x < Wd - l; x++) for (let y = l; y < D - l; y++) c.push({ x: ox + x, y: oy + y, z: z0 + 3 + l, b: 'roof' });
  }
  return c;
};

const ground = (n: number, m: number): Cube[] => {
  const c: Cube[] = [];
  for (let x = 0; x < n; x++) for (let y = 0; y < m; y++) {
    c.push({ x, y, z: 0, b: 'grass' });
  }
  return c;
};

/** Scene C: a little house builds itself, then a castle floats in the sky. */
export const BuildHouse: React.FC<{ castleAt: number }> = ({ castleAt }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  if (frame >= castleAt) return <FloatingCastle from={castleAt} />;
  const base = ground(9, 8);
  const hb = house(2, 2);
  const per = Math.max(0.6, (castleAt - 10) / hb.length);
  const view: IsoView = { ox: PANEL_W / 2, oy: 300, s: 52 };
  const cubes = [
    ...base,
    ...hb.map((c, i) => {
      const p = spring({ frame: frame - 4 - i * per, fps, config: { damping: 11, stiffness: 200 } });
      return { ...c, dy: (1 - p) * -140, opacity: p > 0.02 ? Math.min(1, p * 1.6) : 0 };
    }).filter((c) => c.opacity > 0),
  ];
  return (
    <>
      <Sky />
      <Clouds t={t} />
      <Panel id="bh">
        <IsoCubes id="bh" view={view} cubes={cubes} />
      </Panel>
    </>
  );
};

const castle = (): Cube[] => {
  const c: Cube[] = [];
  // island: grass top, tapering dirt/stone underneath
  const R = 5;
  for (let x = -R; x <= R; x++) for (let y = -R; y <= R; y++) {
    const d = Math.hypot(x, y);
    if (d > R + 0.3) continue;
    c.push({ x, y, z: 0, b: 'grass' });
    const depth = Math.round((R + 0.5 - d) * 1.1);
    for (let z = 1; z <= depth; z++) c.push({ x, y, z: -z, b: z > depth - 1 ? 'stone' : 'dirt' });
  }
  // walls
  for (let x = -3; x <= 3; x++) for (let y = -3; y <= 3; y++) {
    const edge = Math.abs(x) === 3 || Math.abs(y) === 3;
    if (!edge) continue;
    const tower = Math.abs(x) === 3 && Math.abs(y) === 3;
    const h = tower ? 6 : 3;
    for (let z = 1; z <= h; z++) c.push({ x, y, z, b: tower ? 'cobble' : 'stone' });
    if (!tower && (x + y) % 2 === 0) c.push({ x, y, z: 4, b: 'stone' });
  }
  // keep
  for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = 1; z <= 7; z++) c.push({ x, y, z, b: z === 5 && x === 1 && y === 0 ? 'glass' : 'cobble' });
  c.push({ x: 0, y: 0, z: 8, b: 'log' }, { x: 0, y: 0, z: 9, b: 'flag' }, { x: 0, y: -1, z: 9, b: 'flag' });
  return c;
};
const CASTLE = castle();

const FloatingCastle: React.FC<{ from: number }> = ({ from }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const local = frame - from;
  const p = spring({ frame: local, fps, config: { damping: 14, stiffness: 90 } });
  const bob = Math.sin(local / 14) * 10;
  const view: IsoView = { ox: PANEL_W / 2, oy: 470 + bob + (1 - p) * 500, s: 34 };
  return (
    <>
      <Sky />
      <Clouds t={frame / fps} />
      <svg width={PANEL_W} height={PANEL_H} style={{ position: 'absolute', inset: 0 }}>
        {[0, 1, 2].map((i) => (
          <rect key={i} x={((i * 400 + local * (3 + i)) % 1300) - 150} y={560 + i * 70} width={220} height={40} fill="#fff" opacity={0.85} />
        ))}
      </svg>
      <Panel id="fc">
        <IsoCubes id="fc" view={view} cubes={CASTLE} />
      </Panel>
    </>
  );
};

/** Scene D: deep underground, gems glinting, then something behind you. */
export const Cave: React.FC<{ gemAt: number; dangerAt: number }> = ({ gemAt, dangerAt }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cubes: Cube[] = [];
  const N = 9;
  for (let x = 0; x < N; x++) for (let y = 0; y < N; y++) {
    cubes.push({ x, y, z: 0, b: 'stone' });
    const wall = x === 0 || y === 0;
    if (wall) for (let z = 1; z < 5; z++) {
      const gem = (x === 0 && (y === 3 || y === 6) && z === 2) || (y === 0 && x === 5 && z === 3) || (y === 0 && x === 2 && z === 1);
      const gold = x === 0 && y === 1 && z === 3;
      cubes.push({ x, y, z, b: gem ? 'gem' : gold ? 'gold' : hash(x * 7 + z, y) > 0.6 ? 'cobble' : 'stone' });
    }
  }
  cubes.push({ x: 4, y: 4, z: 1, b: 'gem' }, { x: 5, y: 4, z: 1, b: 'stone' }, { x: 2, y: 6, z: 1, b: 'cobble' });
  cubes.push({ x: 1, y: 4, z: 1, b: 'torch', k: 0.35, glow: '#ffb52e' });
  const flick = 0.85 + 0.15 * Math.sin(frame * 0.9) * Math.sin(frame * 0.37);
  const gemOn = interpolate(frame, [gemAt, gemAt + 8], [0, 1], clamp);
  const danger = interpolate(frame, [dangerAt, dangerAt + 6], [0, 1], clamp);
  const shake = danger * (frame - dangerAt < 18 ? 9 : 3);
  const view: IsoView = { ox: PANEL_W / 2 + 40, oy: 250 + interpolate(frame, [0, 200], [0, -30], clamp), s: 46 };
  const glints = cubes.filter((c) => c.b === 'gem').map((c) => project(view, c.x, c.y, c.z));
  return (
    <>
      <div style={{ position: 'absolute', inset: 0, background: '#07080d' }} />
      <Panel id="cv" shake={shake}>
        <IsoCubes id="cv" view={view} cubes={cubes.map((c) => ({ ...c, dark: c.b === 'torch' ? 0 : 0.45 * (1 - flick * 0.4) }))} />
        {glints.map((g, i) => {
          const tw = 0.5 + 0.5 * Math.sin(frame * 0.35 + i * 2);
          const s = (14 + tw * 14) * gemOn;
          return (
            <g key={i} opacity={gemOn}>
              <circle cx={g.x} cy={g.y + 25} r={70} fill="#5ff3ea" opacity={0.18} style={{ filter: 'blur(18px)' }} />
              <rect x={g.x - s / 2} y={g.y + 25 - 3} width={s} height={6} fill="#e9fffd" />
              <rect x={g.x - 3} y={g.y + 25 - s / 2} width={6} height={s} fill="#e9fffd" />
            </g>
          );
        })}
      </Panel>
      {/* torchlight falloff */}
      <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(circle at 38% 52%, rgba(255,170,60,${0.16 * flick}), rgba(0,0,0,0.55) 62%)` }} />
      {danger > 0 ? (
        <>
          <div style={{ position: 'absolute', inset: 0, boxShadow: `inset 0 0 ${180 * danger}px rgba(255,30,30,${0.75 * danger})` }} />
          <div style={{
            position: 'absolute', right: 70, top: 60, fontFamily: PIXEL, fontWeight: 700, fontSize: 190, color: '#ff3b3b',
            textShadow: '8px 8px 0 #000', transform: `scale(${spring({ frame: frame - dangerAt, fps, config: { damping: 8, stiffness: 260 } })})`,
          }}>!</div>
        </>
      ) : null}
    </>
  );
};

/** Scene E: the sun goes down; eyes open in the dark. */
export const Nightfall: React.FC<{ downAt: number; surviveAt: number }> = ({ downAt, surviveAt }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const night = interpolate(frame, [downAt - 6, downAt + 40], [0, 1], { ...clamp, easing: Easing.inOut(Easing.quad) });
  const sunY = interpolate(night, [0, 1], [120, 620]);
  const sunC = interpolateColors(night, [0, 0.5, 1], ['#fff3a8', '#ff9a3d', '#ff5a3d']);
  const moon = interpolate(frame, [downAt + 30, downAt + 55], [0, 1], clamp);
  const eyes = interpolate(frame, [surviveAt, surviveAt + 10], [0, 1], clamp);
  const view: IsoView = { ox: PANEL_W / 2, oy: 250, s: 40 };
  const eyeSpots = [[1, 10, 3], [10, 6, 4], [5, 11, 3], [11, 1, 4]].map(([x, y, z]) => project(view, x, y, z));
  return (
    <>
      <Sky night={night} />
      <Stars on={interpolate(night, [0.6, 1], [0, 1], clamp)} frame={frame} />
      <svg width={PANEL_W} height={PANEL_H} style={{ position: 'absolute', inset: 0 }}>
        <rect x={820} y={sunY} width={110} height={110} fill={sunC} opacity={1 - moon} />
        <g opacity={moon}>
          <rect x={150} y={90} width={90} height={90} fill="#eef3ff" />
          <rect x={172} y={112} width={22} height={22} fill="#c9d3ea" />
          <rect x={206} y={146} width={16} height={16} fill="#c9d3ea" />
        </g>
      </svg>
      <Clouds t={frame / fps} night={night} />
      <Panel id="nf">
        <IsoCubes id="nf" view={view} cubes={TERRAIN.map((c) => ({ ...c, dark: night * 0.8 }))} />
        {eyeSpots.map((p, i) => {
          const blink = Math.sin(frame * 0.11 + i * 1.7) > 0.93 ? 0.15 : 1;
          const on = interpolate(eyes, [i * 0.15, i * 0.15 + 0.4], [0, 1], clamp);
          return (
            <g key={i} opacity={on}>
              <rect x={p.x - 22} y={p.y} width={14} height={10 * blink} fill="#ff2d2d" />
              <rect x={p.x + 8} y={p.y} width={14} height={10 * blink} fill="#ff2d2d" />
              <circle cx={p.x} cy={p.y + 5} r={34} fill="#ff2d2d" opacity={0.18} style={{ filter: 'blur(10px)' }} />
            </g>
          );
        })}
      </Panel>
    </>
  );
};

// ---------- friends ----------
const buddy = (x: number, y: number, shirt: Cube['b'], hop = 0): Cube[] => {
  const k = 0.5;
  return [
    { x, y, z: 1, b: 'pants', k, dy: -hop },
    { x, y, z: 1.5, b: shirt, k, dy: -hop },
    { x, y, z: 2, b: 'skin', k, dy: -hop },
    { x, y, z: 2.5, b: 'hair', k: 0.5, dy: -hop },
  ];
};

/** Scene F: three friends build, explore, and blow the house up. */
export const Friends: React.FC<{ buildAt: number; exploreAt: number; boomAt: number }> = ({ buildAt, exploreAt, boomAt }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const view: IsoView = { ox: PANEL_W / 2, oy: 290, s: 50 };
  const base = ground(10, 9);
  const hb = house(4, 1);
  const built = interpolate(frame, [buildAt, exploreAt], [0.35, 1], clamp);
  const boom = frame - boomAt;
  const hop = (i: number) => Math.max(0, Math.sin((frame + i * 7) * 0.45)) * 18 * (frame > buildAt ? 1 : 0);
  const walk = interpolate(frame, [exploreAt, exploreAt + 30], [0, 1], { ...clamp, easing: Easing.inOut(Easing.quad) });
  const houseCubes: Cube[] = hb.slice(0, Math.round(hb.length * built)).map((c, i) => {
    if (boom < 0) return c;
    const a = hash(i, 3) * Math.PI * 2;
    const v = 18 + hash(i, 5) * 26;
    const tt = boom;
    return { ...c, dx: Math.cos(a) * v * tt, dy: Math.sin(a) * v * tt * 0.6 - 30 * tt + 1.6 * tt * tt, opacity: Math.max(0, 1 - tt / 26) };
  });
  const friends = [
    ...buddy(1 + walk * 1.5, 6 - walk * 2, 'shirtA', hop(0)),
    ...buddy(2.5 + walk * 0.5, 7.5 - walk * 0.5, 'shirtB', hop(1)),
    ...buddy(0.5 + walk * 3, 4 + walk * 3.5, 'shirtC', hop(2)),
  ];
  const flash = boom >= 0 ? interpolate(boom, [0, 2, 10], [0, 1, 0], clamp) : 0;
  const shake = boom >= 0 ? interpolate(boom, [0, 4, 20], [0, 14, 0], clamp) : 0;
  const center = project(view, 6.5, 2.5, 3);
  return (
    <>
      <Sky />
      <Clouds t={frame / fps} />
      <Panel id="fr" shake={shake}>
        <IsoCubes id="fr" view={view} cubes={[...base, ...houseCubes, ...friends]} />
        {boom >= 0
          ? Array.from({ length: 9 }).map((_, i) => {
              const a = (i / 9) * Math.PI * 2;
              const r = 40 + boom * 9;
              const s = Math.max(0, 90 - boom * 2.5);
              return (
                <rect key={i} x={center.x + Math.cos(a) * r - s / 2} y={center.y + Math.sin(a) * r * 0.6 - s / 2} width={s} height={s}
                  fill={i % 2 ? '#dcdcdc' : '#9a9a9a'} opacity={Math.max(0, 0.85 - boom / 34)} />
              );
            })
          : null}
      </Panel>
      <div style={{ position: 'absolute', inset: 0, background: '#fff6d8', opacity: flash }} />
    </>
  );
};
