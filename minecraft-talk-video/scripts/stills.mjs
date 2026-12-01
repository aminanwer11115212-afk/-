// Render QC stills at given seconds: node scripts/stills.mjs <outDir> <scale> <sec> [sec...]
import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition } from '@remotion/renderer';
import fs from 'node:fs';
import path from 'node:path';

const [outDir, scaleArg, ...secs] = process.argv.slice(2);
fs.mkdirSync(outDir, { recursive: true });
const serveUrl = await bundle({ entryPoint: path.resolve('src/index.ts') });
const browserExecutable = process.env.REMOTION_BROWSER;
const composition = await selectComposition({ serveUrl, id: 'MinecraftTalk', browserExecutable });
for (const s of secs) {
  const frame = Math.min(composition.durationInFrames - 1, Math.round(Number(s) * 30));
  const output = path.join(outDir, `t${String(s).padStart(5, '0')}.jpg`);
  const t = Date.now();
  await renderStill({ composition, serveUrl, frame, output, imageFormat: 'jpeg', jpegQuality: 85, scale: Number(scaleArg), browserExecutable });
  console.log(output, `${Date.now() - t}ms`);
}
