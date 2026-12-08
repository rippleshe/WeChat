import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const outDir = path.join(process.cwd(), '.tmp-test');
fs.rmSync(outDir, { recursive: true, force: true });

execSync(
  `pnpm exec tsc tests/store.test.ts --outDir .tmp-test --module CommonJS --target ES2020 --esModuleInterop --skipLibCheck --types miniprogram-api-typings`,
  { stdio: 'inherit' }
);

try {
  execSync(`node .tmp-test/tests/store.test.js`, { stdio: 'inherit' });
  execSync(`node tests/gateway.test.mjs`, { stdio: 'inherit' });
} finally {
  fs.rmSync(outDir, { recursive: true, force: true });
}
