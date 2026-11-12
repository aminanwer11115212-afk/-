import React from 'react';
import { Img, staticFile } from 'remotion';
import photos from '../data/photos.json';

export type PhotoKey = keyof typeof photos;
export type Pt = [number, number];
/** Where a shot frames the photo: the face (from the AI face landmarks), the eyes, the whole person, or a point. */
export type Focus = 'face' | 'eyes' | 'body' | Pt;

export const meta = (k: PhotoKey) => photos[k];

export const focusPoint = (k: PhotoKey, focus: Focus = 'face'): Pt => {
  if (Array.isArray(focus)) return focus;
  const m = photos[k];
  const f = m.face;
  if (focus === 'body' && m.person) return [(m.person.x0 + m.person.x1) / 2, (m.person.y0 + m.person.y1) / 2];
  if (!f) return [0.5, 0.42];
  if (focus === 'eyes') return [(f.eyes[0][0] + f.eyes[1][0]) / 2, (f.eyes[0][1] + f.eyes[1][1]) / 2];
  return [f.cx, f.cy];
};

export type Geom = { x: number; y: number; w: number; h: number };

/**
 * Cover-fit geometry: the photo fills a bw x bh box at zoom `s` (1 = just covering), with photo point `f`
 * placed at box point `p` (both as fractions). `fit` is clamped so no edge shows; `raw` is unclamped.
 */
export const coverGeom = (k: PhotoKey, bw: number, bh: number, s: number, f: Pt, p: Pt): { raw: Geom; fit: Geom } => {
  const m = photos[k];
  const base = Math.max(bw / m.w, bh / m.h);
  const w = m.w * base * s;
  const h = m.h * base * s;
  const x = p[0] * bw - f[0] * w;
  const y = p[1] * bh - f[1] * h;
  const fx = w >= bw ? Math.min(0, Math.max(bw - w, x)) : (bw - w) / 2;
  const fy = h >= bh ? Math.min(0, Math.max(bh - h, y)) : (bh - h) / 2;
  return { raw: { x, y, w, h }, fit: { x: fx, y: fy, w, h } };
};

/** Scale geometry g by k around screen point (ax, ay), then shift by (dx, dy). */
export const scaleAround = (g: Geom, k: number, ax: number, ay: number, dx = 0, dy = 0): Geom => ({
  x: ax + (g.x - ax) * k + dx,
  y: ay + (g.y - ay) * k + dy,
  w: g.w * k,
  h: g.h * k,
});

export const ImgAt: React.FC<{ src: string; g: Geom; style?: React.CSSProperties }> = ({ src, g, style }) => (
  <Img
    src={staticFile(src)}
    style={{
      position: 'absolute',
      left: 0,
      top: 0,
      width: g.w,
      height: g.h,
      transform: `translate(${g.x}px, ${g.y}px)`,
      ...style,
    }}
  />
);
