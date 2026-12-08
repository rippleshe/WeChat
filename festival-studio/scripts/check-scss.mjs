import fs from 'node:fs';
import path from 'node:path';
import * as sass from 'sass';

const ROOT = path.join(process.cwd(), 'miniprogram');

function walk(dir, acc = []) {
  if (!fs.existsSync(dir)) return acc;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, acc);
    else if (entry.name.endsWith('.scss') && !entry.name.startsWith('_')) acc.push(full);
  }
  return acc;
}

const files = walk(ROOT);
let failed = 0;
for (const file of files) {
  try {
    sass.compile(file, { style: 'expanded' });
  } catch (err) {
    failed++;
    console.error(`SCSS error in ${path.relative(process.cwd(), file)}:\n`, err.message);
  }
}

if (failed > 0) {
  process.exit(1);
}
console.log(`SCSS check passed for ${files.length} files.`);
