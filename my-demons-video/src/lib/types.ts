import type { Focus, PhotoKey, Pt } from '../components/Photo';

export type Grade =
  | 'none' | 'night' | 'cold' | 'gray' | 'warm' | 'golden' | 'sick' | 'demon' | 'vivid' | 'space' | 'dream';

/**
 * Colour grades: a cheap colour-matrix filter on the photo, plus a tint layer blended over the shot
 * (soft-light keeps skin natural instead of rotating its hue).
 */
export type GradeDef = { filter: string; tint?: { color: string; blend: 'soft-light' | 'overlay' | 'multiply' | 'color' | 'screen'; opacity: number } };
export const GRADES: Record<Grade, GradeDef> = {
  none: { filter: '' },
  night: { filter: 'brightness(0.84) contrast(1.18) saturate(0.78)', tint: { color: '#163a8c', blend: 'soft-light', opacity: 0.7 } },
  cold: { filter: 'brightness(0.9) contrast(1.14) saturate(0.68)', tint: { color: '#1f5f96', blend: 'soft-light', opacity: 0.6 } },
  gray: { filter: 'grayscale(1) contrast(1.25) brightness(0.95)' },
  warm: { filter: 'saturate(1.16) contrast(1.06) brightness(1.04)', tint: { color: '#ff9a40', blend: 'soft-light', opacity: 0.32 } },
  golden: { filter: 'saturate(1.18) contrast(1.08) brightness(1.06)', tint: { color: '#ffae4a', blend: 'soft-light', opacity: 0.5 } },
  sick: { filter: 'brightness(0.84) contrast(1.18) saturate(0.55)', tint: { color: '#5f7d22', blend: 'soft-light', opacity: 0.6 } },
  demon: { filter: 'brightness(0.7) contrast(1.3) saturate(0.7)', tint: { color: '#a3101c', blend: 'soft-light', opacity: 0.75 } },
  vivid: { filter: 'saturate(1.32) contrast(1.12)' },
  space: { filter: 'brightness(0.92) contrast(1.12) saturate(0.85)', tint: { color: '#3552c8', blend: 'soft-light', opacity: 0.5 } },
  dream: { filter: 'saturate(0.85) contrast(1.05)', tint: { color: '#6a5ad0', blend: 'soft-light', opacity: 0.4 } },
};

export type Motion = {
  /** zoom from -> to (1 = photo just covers the frame) */
  s?: [number, number];
  /** where the focus point sits on screen at the start / end (fractions of the frame) */
  p0?: Pt;
  p1?: Pt;
  /** rotation in degrees from -> to */
  rot?: [number, number];
  ease?: 'linear' | 'out' | 'in' | 'inOut';
};

export type FX = {
  /** extra zoom of the AI cut-out over the shot (2.5D parallax against the inpainted background plate) */
  parallax?: number;
  /** double vision ("they think I'm crazy") */
  ghost?: boolean;
  /** grayscale amount from -> to ("wash away my colors") */
  desat?: [number, number];
  /** white wash from -> to ("take all of the pain away") */
  exposure?: [number, number];
  /** darkness closing in from -> to ("sickness taking over") */
  creep?: [number, number];
  /** the shadow demon behind him: grow from -> to (0 = hidden, 1 = full) */
  demon?: { grow: [number, number]; eyes?: boolean; glitch?: boolean; invert?: boolean };
  /** jitter in px on the beat */
  shake?: number;
  godrays?: boolean;
  leak?: 'warm' | 'cool';
  /** shadows circling ("circling like vultures") */
  circling?: boolean;
  /** halo behind the person */
  glow?: number;
  /** frame shrinks into the void from -> to ("drags me into nowhere") */
  void?: [number, number];
  fadeIn?: number;
  fadeOut?: number;
  /** colour returns from grey over n frames */
  colorIn?: number;
};

type Base = {
  /** bar index (fractional) where this shot cuts in */
  at: number;
  /** transition into this shot (toolkit presentations) */
  tin?: { type: 'glitch' | 'leak' | 'zoom' | 'rgb' | 'fade'; frames: number };
  /** white flash at the cut (opacity) */
  flash?: number;
};

export type PhotoShotDef = Base & { kind: 'photo'; img: PhotoKey; focus?: Focus; m?: Motion; grade?: Grade; fx?: FX };
export type SplitShotDef = Base & {
  kind: 'split';
  layout: 'h2' | 'v3' | 'grid4';
  panels: { img: PhotoKey; focus?: Focus; grade?: Grade }[];
  grade?: Grade;
  /** panels arrive one per beat */
  stagger?: boolean;
};
export type DoubleShotDef = Base & { kind: 'double'; a: PhotoKey; b: PhotoKey; grade?: Grade };
export type SkyShotDef = Base & {
  kind: 'sky';
  img: PhotoKey;
  plate: PhotoKey;
  /** screen y of the face from -> to */
  rise?: [number, number];
  scale?: [number, number];
  rot?: [number, number];
  grade?: Grade;
};
export type SpaceActor = {
  img: PhotoKey;
  /** screen position of the face, from -> to */
  x: [number, number];
  y: [number, number];
  /** actor height as a fraction of the frame height, from -> to */
  s: [number, number];
  rot?: [number, number];
  o?: [number, number];
  /** mirror the actor */
  flip?: boolean;
};
export type SpaceShotDef = Base & {
  kind: 'space';
  actors: SpaceActor[];
  /** hyperspace streaks from -> to (0..1 of the shot) */
  warp?: [number, number];
  /** warm sun rising from -> to (opacity) */
  sun?: [number, number];
};
export type VoidShotDef = Base & { kind: 'void'; shadowOf?: PhotoKey; glitch?: boolean };

export type ShotDef = PhotoShotDef | SplitShotDef | DoubleShotDef | SkyShotDef | SpaceShotDef | VoidShotDef;
