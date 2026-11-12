import type { PhotoKey } from './components/Photo';
import type { ShotDef } from './lib/types';

// The photos (keys = upload ids)
const A: PhotoKey = '3e09f820'; //  standing, arms crossed, smiling (room)
const N: PhotoKey = '1eb92ebb'; //  night selfie, wide
const NC: PhotoKey = 'd89dc21f'; // night close-up
const BR: PhotoKey = '13568229'; // brown shirt, frown
const WG: PhotoKey = '03a8405f'; // grey jalabiya against the mud wall, tired eyes
const LP: PhotoKey = 'f26b1ea6'; // looking up, hand behind head, wall and pipe
const SK: PhotoKey = '160dd377'; // shading eyes against the sky
const CS: PhotoKey = '29fca3b2'; // in the car, pained
const CA: PhotoKey = '2ba912f2'; // in the car, looking aside
const BL: PhotoKey = '3a6f87aa'; // light-blue jalabiya in the sun, arm reaching out
const LU: PhotoKey = '33be9f40'; // looking up at the light

/**
 * Shot list. `at` is the bar where the shot cuts in (bars come from the beat analysis; 1 bar = 2.78 s).
 * Each block follows what the lyrics are about at that point of the song, without printing the lyrics.
 */
export const SHOTS: ShotDef[] = [
  // ── INTRO + VERSE 1 (0:00–0:31): a distress call in the dark; the colours get washed away ──
  { at: 0, kind: 'photo', img: N, grade: 'night', m: { s: [1.3, 1.12] }, fx: { fadeIn: 60, parallax: -0.05 } },
  { at: 2, kind: 'photo', img: NC, grade: 'night', m: { s: [1.04, 1.16] }, fx: { parallax: 0.05 } }, // distress call
  { at: 3, kind: 'photo', img: WG, grade: 'cold', m: { s: [1.1, 1.2], p0: [0.5, 0.62], p1: [0.5, 0.5] }, fx: { parallax: 0.04 } }, // the ship is sinking
  { at: 4, kind: 'photo', img: BR, grade: 'cold', m: { s: [1.08, 1.16] }, fx: { ghost: true, shake: 3 } }, // seen as crazy: double vision
  { at: 5, kind: 'photo', img: CS, grade: 'cold', m: { s: [1.1, 1.2] }, fx: { ghost: true } }, // misunderstood
  { at: 6, kind: 'photo', img: CA, grade: 'cold', m: { s: [1.12, 1.24], rot: [-5, 5] }, fx: { circling: true } }, // vultures circling
  { at: 7.5, kind: 'photo', img: BL, grade: 'vivid', m: { s: [1.02, 1.24] }, fx: { desat: [0, 1], parallax: 0.05 }, tin: { type: 'glitch', frames: 12 } }, // break me, wash away my colours
  { at: 9.5, kind: 'photo', img: LU, grade: 'gray', m: { s: [1.12, 1.28] }, fx: { parallax: 0.04 } },
  // the band kicks in: grey cuts on the beat
  { at: 10, kind: 'photo', img: BR, grade: 'gray', m: { s: [1.32, 1.42], ease: 'out' } },
  { at: 10.25, kind: 'photo', img: WG, grade: 'gray', m: { s: [1.3, 1.42], ease: 'out' } },
  { at: 10.5, kind: 'photo', img: CA, grade: 'gray', m: { s: [1.34, 1.46], ease: 'out' } },
  { at: 10.75, kind: 'photo', img: NC, grade: 'gray', m: { s: [1.3, 1.75], ease: 'in' } },

  // ── CHORUS 1 (0:31–0:59): colour and light come back ──
  { at: 11, kind: 'photo', img: SK, grade: 'golden', flash: 0.9, m: { s: [1.28, 1.1], p0: [0.5, 0.3], p1: [0.5, 0.46] }, fx: { godrays: true, colorIn: 12, parallax: 0.05 } }, // lifted up into the light
  { at: 12, kind: 'photo', img: LU, grade: 'golden', m: { s: [1.25, 1.08], p0: [0.5, 0.45], p1: [0.5, 0.62] }, fx: { godrays: true, parallax: 0.04 } },
  { at: 13, kind: 'photo', img: BL, grade: 'warm', m: { s: [1.05, 1.2] }, fx: { leak: 'warm', parallax: 0.05 } },
  { at: 14, kind: 'photo', img: A, grade: 'warm', m: { s: [1.0, 1.65], p0: [0.5, 0.38], p1: [0.5, 0.4], ease: 'inOut' }, fx: { leak: 'warm' }, tin: { type: 'leak', frames: 16 } },
  { at: 15, kind: 'split', layout: 'h2', panels: [{ img: NC }, { img: BL }], grade: 'warm', tin: { type: 'rgb', frames: 10 } }, // two selves, one person
  { at: 16, kind: 'double', a: NC, b: BL, grade: 'warm' },
  { at: 17, kind: 'photo', img: CS, grade: 'warm', m: { s: [1.08, 1.25] }, fx: { exposure: [0, 0.85], parallax: 0.05 } }, // pain washed away
  { at: 18, kind: 'photo', img: LP, grade: 'golden', flash: 0.6, m: { s: [1.06, 1.18], p0: [0.42, 0.55], p1: [0.55, 0.5] }, fx: { glow: 0.5, parallax: 0.05, leak: 'warm' } },
  { at: 19, kind: 'photo', img: BR, grade: 'demon', m: { s: [1.06, 1.16] }, fx: { demon: { grow: [0, 1] }, creep: [0.1, 0.5] } }, // the demon starts to rise
  { at: 20, kind: 'photo', img: N, grade: 'demon', m: { s: [1.18, 1.3] }, fx: { demon: { grow: [1, 1.15], eyes: true, glitch: true, invert: true }, shake: 6 }, tin: { type: 'glitch', frames: 12 } }, // the demon

  // ── BREAK: the demon stays behind ──
  { at: 21, kind: 'void', shadowOf: WG, glitch: true },

  // ── VERSE 2 (1:01–1:24): sickness taking over, dragged into nowhere, calling for help ──
  { at: 22, kind: 'photo', img: WG, grade: 'sick', m: { s: [1.1, 1.24] }, fx: { creep: [0.05, 0.45], parallax: 0.04 } },
  { at: 23, kind: 'photo', img: NC, grade: 'sick', m: { s: [1.08, 1.2] }, fx: { creep: [0.35, 0.75] } },
  { at: 24, kind: 'photo', img: BR, grade: 'sick', m: { s: [1.12, 1.18] }, fx: { void: [1, 0.55] } },
  { at: 25.5, kind: 'photo', img: N, grade: 'sick', m: { s: [1.12, 1.2] }, fx: { void: [0.55, 0.22], fadeOut: 18 } },
  { at: 26, kind: 'photo', img: CS, grade: 'cold', focus: 'eyes', m: { s: [1.2, 1.55] }, fx: { shake: 2, parallax: 0.04 } }, // calling for help
  { at: 27, kind: 'photo', img: LU, grade: 'cold', m: { s: [1.1, 1.22] }, fx: { parallax: 0.05 } },
  { at: 28, kind: 'photo', img: CA, grade: 'night', m: { s: [1.18, 1.26], p0: [0.58, 0.45], p1: [0.4, 0.45] }, fx: { parallax: 0.04 } }, // being watched
  { at: 29, kind: 'photo', img: LP, grade: 'night', m: { s: [1.1, 1.2], p0: [0.55, 0.55], p1: [0.45, 0.5] }, fx: { parallax: 0.05 } },
  { at: 29.5, kind: 'photo', img: BR, grade: 'cold', m: { s: [1.2, 1.32], ease: 'out' } },
  { at: 29.75, kind: 'photo', img: SK, grade: 'cold', m: { s: [1.2, 1.6], ease: 'in' } },

  // ── CHORUS 2 (1:24–1:49) ──
  { at: 30, kind: 'sky', img: SK, plate: SK, rise: [0.6, 0.36], scale: [1.08, 1.16], grade: 'golden', flash: 0.9, tin: { type: 'zoom', frames: 10 } },
  { at: 31, kind: 'photo', img: LU, grade: 'golden', m: { s: [1.3, 1.1], p0: [0.5, 0.4], p1: [0.5, 0.6] }, fx: { godrays: true, parallax: 0.05 } },
  { at: 32, kind: 'photo', img: BL, grade: 'warm', m: { s: [1.2, 1.05] }, fx: { leak: 'warm', parallax: -0.04 } },
  { at: 33, kind: 'split', layout: 'v3', panels: [{ img: BR }, { img: NC }, { img: CA }], grade: 'warm', stagger: true },
  { at: 34, kind: 'photo', img: WG, grade: 'golden', m: { s: [1.1, 1.24] }, fx: { exposure: [0, 0.8], parallax: 0.05 } },
  { at: 35, kind: 'photo', img: A, grade: 'warm', flash: 0.5, m: { s: [1.65, 1.05], p0: [0.5, 0.4], p1: [0.5, 0.38], ease: 'inOut' }, fx: { leak: 'warm' } },
  { at: 36, kind: 'photo', img: SK, grade: 'vivid', m: { s: [1.3, 1.42], ease: 'out' } },
  { at: 36.25, kind: 'photo', img: LP, grade: 'vivid', m: { s: [1.3, 1.42], ease: 'out' } },
  { at: 36.5, kind: 'photo', img: BL, grade: 'vivid', m: { s: [1.3, 1.42], ease: 'out' } },
  { at: 36.75, kind: 'photo', img: LU, grade: 'vivid', m: { s: [1.3, 1.42], ease: 'out' } },
  { at: 37, kind: 'photo', img: NC, grade: 'demon', m: { s: [1.05, 1.15] }, fx: { demon: { grow: [0, 1] }, creep: [0.1, 0.45] } },
  { at: 38, kind: 'photo', img: BR, grade: 'demon', m: { s: [1.15, 1.3] }, fx: { demon: { grow: [1, 1.15], eyes: true, glitch: true, invert: true }, shake: 6 }, tin: { type: 'glitch', frames: 12 } },
  { at: 39, kind: 'void', shadowOf: CA, glitch: true, tin: { type: 'rgb', frames: 8 } },

  // ── BRIDGE (1:51–2:14): over the walls, fly, a saviour, the enemy ──
  { at: 40, kind: 'photo', img: WG, grade: 'cold', m: { s: [1.3, 1.2], p0: [0.5, 0.3], p1: [0.5, 0.75] }, fx: { parallax: 0.04 } },
  { at: 41, kind: 'photo', img: LP, grade: 'warm', m: { s: [1.3, 1.15], p0: [0.5, 0.35], p1: [0.5, 0.72] }, fx: { parallax: 0.05 } },
  { at: 42, kind: 'sky', img: SK, plate: SK, rise: [0.78, 0.3], scale: [1.1, 1.2], rot: [-3, 2], grade: 'golden', flash: 0.5 },
  { at: 43, kind: 'photo', img: BL, grade: 'golden', m: { s: [1.05, 1.25] }, fx: { parallax: 0.07, glow: 0.4 } }, // reaching out
  { at: 44, kind: 'photo', img: LU, grade: 'golden', m: { s: [1.15, 1.3] }, fx: { godrays: true, exposure: [0, 0.35], parallax: 0.05 } }, // a saviour
  { at: 45, kind: 'photo', img: CA, grade: 'golden', m: { s: [1.12, 1.22], p0: [0.45, 0.45], p1: [0.55, 0.45] }, fx: { parallax: 0.04, leak: 'warm' } },
  { at: 46, kind: 'photo', img: CS, grade: 'demon', m: { s: [1.08, 1.2] }, fx: { demon: { grow: [0, 1] }, creep: [0.1, 0.5] } }, // becoming the enemy
  { at: 47, kind: 'photo', img: NC, grade: 'demon', m: { s: [1.12, 1.3] }, fx: { demon: { grow: [1, 1.15], eyes: true, glitch: true, invert: true }, shake: 6 }, tin: { type: 'glitch', frames: 12 } },

  // ── QUIET (2:14–3:01): drifting in space, the soft chorus ──
  { at: 48, kind: 'photo', img: N, grade: 'night', m: { s: [1.15, 1.08] }, fx: { parallax: -0.04, fadeOut: 40 } },
  { at: 49, kind: 'space', actors: [{ img: NC, x: [0.5, 0.5], y: [0.62, 0.5], s: [0.62, 0.7], rot: [-2, 2], o: [0, 1] }], tin: { type: 'fade', frames: 30 } },
  { at: 53, kind: 'space', actors: [{ img: A, x: [0.5, 0.5], y: [0.42, 0.38], s: [0.95, 1.0], rot: [3, -3], o: [1, 1] }], sun: [0, 0.8], tin: { type: 'fade', frames: 20 } },
  {
    at: 57,
    kind: 'space',
    actors: [
      { img: CA, x: [0.18, 0.4], y: [0.44, 0.46], s: [0.5, 0.56], o: [0, 0.9] },
      { img: LP, x: [0.82, 0.6], y: [0.56, 0.5], s: [0.5, 0.56], o: [0, 0.9], flip: true },
    ],
    tin: { type: 'fade', frames: 20 },
  },
  { at: 61, kind: 'space', actors: [{ img: CS, x: [0.5, 0.5], y: [0.5, 0.46], s: [0.6, 0.66], o: [1, 0] }], sun: [0.2, 1], tin: { type: 'fade', frames: 20 } },
  { at: 63, kind: 'space', actors: [{ img: SK, x: [0.5, 0.5], y: [0.48, 0.42], s: [0.42, 1.3], o: [0, 1] }], warp: [0, 1], tin: { type: 'fade', frames: 16 } },

  // ── FINAL CHORUSES (3:01–3:53) ──
  { at: 65, kind: 'sky', img: SK, plate: SK, rise: [0.55, 0.36], scale: [1.12, 1.2], grade: 'golden', flash: 1 },
  { at: 66, kind: 'photo', img: LU, grade: 'golden', m: { s: [1.3, 1.45], ease: 'out' }, fx: { godrays: true } },
  { at: 66.5, kind: 'photo', img: BL, grade: 'vivid', m: { s: [1.25, 1.4], ease: 'out' }, fx: { leak: 'warm' } },
  { at: 67, kind: 'photo', img: A, grade: 'warm', m: { s: [1.0, 1.55], ease: 'inOut' }, fx: { leak: 'warm' } },
  { at: 68, kind: 'photo', img: LP, grade: 'vivid', m: { s: [1.25, 1.4], ease: 'out' }, fx: { parallax: 0.06 } },
  { at: 68.5, kind: 'photo', img: CA, grade: 'vivid', m: { s: [1.25, 1.4], ease: 'out' }, fx: { parallax: 0.06 } },
  { at: 69, kind: 'split', layout: 'grid4', panels: [{ img: BR }, { img: NC }, { img: BL }, { img: WG }], grade: 'warm', stagger: true, tin: { type: 'rgb', frames: 8 } },
  { at: 70, kind: 'double', a: N, b: SK, grade: 'warm' },
  { at: 71, kind: 'photo', img: CS, grade: 'warm', m: { s: [1.1, 1.3] }, fx: { exposure: [0, 0.9], parallax: 0.06 } },
  { at: 72, kind: 'photo', img: WG, grade: 'demon', m: { s: [1.08, 1.2] }, fx: { demon: { grow: [0, 1] }, creep: [0.1, 0.5] } },
  { at: 73, kind: 'photo', img: BR, grade: 'demon', m: { s: [1.2, 1.35] }, fx: { demon: { grow: [1, 1.2], eyes: true, glitch: true, invert: true }, shake: 7 }, tin: { type: 'glitch', frames: 12 } },
  { at: 74, kind: 'sky', img: BL, plate: SK, rise: [0.62, 0.38], scale: [1.08, 1.16], grade: 'golden', flash: 0.85 },
  { at: 75, kind: 'photo', img: SK, grade: 'vivid', m: { s: [1.3, 1.45], ease: 'out' }, fx: { godrays: true } },
  { at: 75.5, kind: 'photo', img: LU, grade: 'vivid', m: { s: [1.3, 1.45], ease: 'out' } },
  { at: 76, kind: 'photo', img: A, grade: 'golden', m: { s: [1.6, 1.0], ease: 'inOut' }, fx: { leak: 'warm' } },
  { at: 77, kind: 'photo', img: CA, grade: 'vivid', m: { s: [1.25, 1.4], ease: 'out' } },
  { at: 77.5, kind: 'photo', img: LP, grade: 'vivid', m: { s: [1.25, 1.4], ease: 'out' } },
  { at: 78, kind: 'split', layout: 'h2', panels: [{ img: N }, { img: SK }], grade: 'warm', tin: { type: 'rgb', frames: 8 } },
  { at: 79, kind: 'split', layout: 'v3', panels: [{ img: BR }, { img: WG }, { img: CS }], grade: 'warm', stagger: true },
  { at: 80, kind: 'photo', img: LU, grade: 'golden', m: { s: [1.1, 1.25] }, fx: { exposure: [0, 0.9], godrays: true } },
  { at: 81, kind: 'photo', img: SK, grade: 'vivid', m: { s: [1.3, 1.42], ease: 'out' } },
  { at: 81.25, kind: 'photo', img: BL, grade: 'vivid', m: { s: [1.3, 1.42], ease: 'out' } },
  { at: 81.5, kind: 'photo', img: LP, grade: 'vivid', m: { s: [1.3, 1.42], ease: 'out' } },
  { at: 81.75, kind: 'photo', img: A, grade: 'vivid', m: { s: [1.3, 1.5], ease: 'out' } },
  { at: 82, kind: 'photo', img: NC, grade: 'demon', m: { s: [1.06, 1.18] }, fx: { demon: { grow: [0, 1] }, creep: [0.1, 0.5] } },
  { at: 83, kind: 'photo', img: N, grade: 'demon', m: { s: [1.2, 1.38] }, fx: { demon: { grow: [1, 1.25], eyes: true, glitch: true, invert: true }, shake: 8 }, tin: { type: 'glitch', frames: 12 } },

  // ── OUTRO: the demons are beaten ──
  { at: 84, kind: 'photo', img: A, grade: 'golden', flash: 1, m: { s: [1.0, 1.2], p0: [0.5, 0.36], p1: [0.5, 0.36] }, fx: { glow: 0.35, parallax: 0.04, leak: 'warm', fadeOut: 60 } },
];
