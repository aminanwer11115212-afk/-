import { continueRender, delayRender, staticFile } from 'remotion';

let started = false;

/** Load the local woff2 files (no network at render time). */
export const loadFonts = () => {
  if (started || typeof document === 'undefined') return;
  started = true;
  const handle = delayRender('Loading fonts');
  const faces = [
    new FontFace('Michroma', `url(${staticFile('fonts/michroma.woff2')}) format('woff2')`),
    new FontFace('ReemKufi', `url(${staticFile('fonts/reemkufi-ar.woff2')}) format('woff2')`, { weight: '500' }),
    new FontFace('Oxanium', `url(${staticFile('fonts/oxanium.woff2')}) format('woff2')`, { weight: '200 800' }),
  ];
  Promise.all(faces.map((face) => face.load().then((f) => (document.fonts as unknown as { add: (x: FontFace) => void }).add(f))))
    .then(() => continueRender(handle))
    .catch((err) => {
      console.error('font load failed', err);
      continueRender(handle);
    });
};

export const TITLE_FONT = 'Michroma, sans-serif';
export const UI_FONT = 'Oxanium, sans-serif';
export const AR_FONT = 'ReemKufi, sans-serif';
