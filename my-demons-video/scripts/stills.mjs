// Render QC stills at bar positions: node scripts/stills.mjs <outDir> <scale> <bar> [bar...]
import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition } from '@remotion/renderer';
import fs from 'node:fs';
import path from 'node:path';

const [outDir, scaleArg, ...bars] = process.argv.slice(2);
const beatmap = JSON.parse(fs.readFileSync('src/data/beatmap.json', 'utf8'));
const barSec = (b) => {
  const i = Math.floor(b), f = b - i;
  const t0 = beatmap.bars[i] ?? beatmap.duration, t1 = beatmap.bars[i + 1] ?? beatmap.duration;
  return t0 + (t1 - t0) * f;
};
fs.mkdirSync(outDir, { recursive: true });
const serveUrl = await bundle({ entryPoint: path.resolve('src/index.ts') });
const browserExecutable = process.env.REMOTION_BROWSER;
const composition = await selectComposition({ serveUrl, id: 'MyDemons', browserExecutable });
for (const b of bars) {
  const frame = b.startsWith('f') ? Number(b.slice(1)) : Math.round(barSec(Number(b)) * 30);
  const output = path.join(outDir, `b${b}_f${frame}.jpg`);
  const t = Date.now();
  await renderStill({ composition, serveUrl, frame, output, imageFormat: 'jpeg', jpegQuality: 85, scale: Number(scaleArg), browserExecutable });
  console.log(output, `${Date.now() - t}ms`);
}
