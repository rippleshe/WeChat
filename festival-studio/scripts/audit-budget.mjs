import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const manifestPath = path.join(ROOT, 'design', 'asset-manifest.json');
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

let missing = 0;
let oversized = 0;
let assetBytes = 0;
const MAX_SINGLE_ASSET_BYTES = 200 * 1024; // 微信开发者工具「代码质量」单图上限 200 KB

for (const group of ['lanterns', 'scenes', 'icons', 'ui', 'share', 'brand']) {
  for (const item of manifest[group] || []) {
    const full = path.join(ROOT, item.export);
    if (!fs.existsSync(full)) {
      console.error('MISSING ASSET:', item.export);
      missing++;
    } else {
      const sz = fs.statSync(full).size;
      assetBytes += sz;
      if (sz > MAX_SINGLE_ASSET_BYTES) {
        console.error(`OVERSIZED ASSET (>200KB): ${item.export} (${(sz / 1024).toFixed(1)} KB)`);
        oversized++;
      }
    }
  }
}

// Measure entire miniprogram/ directory size against WeChat 2MB main package cap
function dirSize(dir) {
  let total = 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) total += dirSize(full);
    else total += fs.statSync(full).size;
  }
  return total;
}

const mpBytes = dirSize(path.join(ROOT, 'miniprogram'));
console.log(`Manifest assets: ${(assetBytes / 1024).toFixed(1)} KB`);
console.log(`Total miniprogram/ size: ${(mpBytes / 1024).toFixed(1)} KB / 2048 KB WeChat limit`);

if (missing > 0) {
  console.error(`Failed: ${missing} manifest asset(s) missing.`);
  process.exit(1);
}
if (oversized > 0) {
  console.error(`Failed: ${oversized} asset(s) exceed WeChat 200 KB single-image quality gate.`);
  process.exit(1);
}
if (mpBytes > 1600 * 1024) {
  console.error(`Failed: miniprogram/ exceeds safe 1.6MB budget (${(mpBytes / 1024).toFixed(1)} KB).`);
  process.exit(1);
}
console.log('Asset manifest and WeChat package budget audit PASSED.');
