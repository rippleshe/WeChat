/**
 * 将 design/source/ui/*.svg 经 @resvg/resvg-js 渲染为 3x Retina 无损透明 PNG 至 miniprogram/assets/ui/
 * 并生成一张可视化检视拼图供设计验收。
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Resvg } from '@resvg/resvg-js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SRC_DIR = path.join(ROOT, 'design', 'source', 'ui');
const OUT_DIR = path.join(ROOT, 'miniprogram', 'assets', 'ui');

fs.mkdirSync(OUT_DIR, { recursive: true });

const svgFiles = fs.readdirSync(SRC_DIR).filter((f) => f.endsWith('.svg')).sort();
const results = [];

for (const file of svgFiles) {
  const srcPath = path.join(SRC_DIR, file);
  const svg = fs.readFileSync(srcPath, 'utf8');
  const wMatch = svg.match(/width="(\d+(?:\.\d+)?)"/);
  const baseW = wMatch ? Number(wMatch[1]) : 100;
  const targetW = Math.round(baseW * 3);

  const resvg = new Resvg(svg, {
    fitTo: { mode: 'width', value: targetW },
    background: 'rgba(0, 0, 0, 0)',
  });
  const rendered = resvg.render();
  const pngBuffer = rendered.asPng();
  const outName = file.replace(/\.svg$/, '.png');
  const outPath = path.join(OUT_DIR, outName);
  fs.writeFileSync(outPath, pngBuffer);

  results.push({
    id: file.replace(/\.svg$/, ''),
    file: outName,
    width: rendered.width,
    height: rendered.height,
    bytes: pngBuffer.length,
  });
}

let totalBytes = 0;
for (const r of results) {
  totalBytes += r.bytes;
  console.log(`${r.file.padEnd(32)} ${String(r.width).padStart(4)}x${String(r.height).padEnd(4)}  ${(r.bytes / 1024).toFixed(1).padStart(5)} KB`);
}
console.log(`Total ${results.length} UI 3x PNGs: ${(totalBytes / 1024).toFixed(1)} KB`);
