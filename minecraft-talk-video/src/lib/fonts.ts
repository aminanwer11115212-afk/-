import { loadFont } from '@remotion/fonts';
import { continueRender, delayRender } from 'remotion';
// @ts-ignore woff2 imports resolve to URLs through Remotion's webpack config
import pixel700 from '@fontsource/pixelify-sans/files/pixelify-sans-latin-700-normal.woff2';
// @ts-ignore
import pixel500 from '@fontsource/pixelify-sans/files/pixelify-sans-latin-500-normal.woff2';
// @ts-ignore
import rubik800 from '@fontsource/rubik/files/rubik-latin-800-normal.woff2';

export const PIXEL = '"Pixelify Sans", monospace';
export const RUBIK = 'Rubik, sans-serif';

const handle = delayRender('fonts');
Promise.all([
  loadFont({ family: 'Pixelify Sans', url: pixel700, weight: '700' }),
  loadFont({ family: 'Pixelify Sans', url: pixel500, weight: '500' }),
  loadFont({ family: 'Rubik', url: rubik800, weight: '800' }),
]).then(() => continueRender(handle));
