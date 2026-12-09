/**
 * 首发上线前静态自检脚本（零妥协）：
 * 1. 校验所有代码引用的 /assets/... 文件在磁盘上 100% 存在；
 * 2. 校验不存在已废弃页面/组件/低清场景残留引用；
 * 3. 校验无点击缩放晃动 (:active transform: scale) 及 Windows 宋体回退 ("Songti SC")；
 * 4. 校验隐私框架 (__usePrivacyCheck__)、sitemap.json、云函数配置与安全权限声明；
 * 5. 校验全仓零个人邮箱、AppSecret 或密钥泄露；
 * 6. 明确报告当前 CLOUD_ENV_ID 处于「本地预览模式」还是「云开发正式模式」。
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const MP = path.join(ROOT, 'miniprogram');

let failures = 0;
function fail(msg) {
  console.error('FAIL:', msg);
  failures += 1;
}
function pass(msg) {
  console.log('PASS:', msg);
}

function walkFiles(dir, exts, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name.startsWith('.')) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkFiles(full, exts, out);
    else if (exts.some((ext) => entry.name.endsWith(ext))) out.push(full);
  }
  return out;
}

// 1. Every /assets/... path referenced in miniprogram must exist on disk
const codeFiles = walkFiles(MP, ['.wxml', '.ts', '.scss', '.json']);
const assetRe = /\/assets\/[a-zA-Z0-9_./-]+\.(?:png|jpg|jpeg|svg)/g;
let assetRefs = 0;
for (const file of codeFiles) {
  const txt = fs.readFileSync(file, 'utf8');
  const matches = txt.match(assetRe) || [];
  for (const rel of matches) {
    assetRefs += 1;
    const diskPath = path.join(MP, rel.replace(/^\//, ''));
    if (!fs.existsSync(diskPath)) {
      fail(`Broken asset reference "${rel}" in ${path.relative(ROOT, file)}`);
    }
  }
}
if (failures === 0) pass(`All ${assetRefs} runtime /assets/... references resolve on disk.`);

// 2. Zero stale references to deleted detour pages/components/low-res scenes
const forbiddenRefs = [
  'pages/setup/setup',
  'pages/theme/theme',
  'capsule-stage',
  'letter-card-stage',
  'memory-book-stage',
  'scene_moon_river',
  'scene_reunion_eaves',
];
const beforeStale = failures;
for (const file of codeFiles) {
  const txt = fs.readFileSync(file, 'utf8');
  for (const bad of forbiddenRefs) {
    if (txt.includes(bad)) {
      fail(`Stale reference "${bad}" found in ${path.relative(ROOT, file)}`);
    }
  }
}
if (failures === beforeStale) pass('Zero stale references to deleted pages/components/low-res scenes.');

// 3. Zero :active scale jiggle & zero Songti SC font declarations (ignoring comments)
const scssFiles = walkFiles(MP, ['.scss']);
const beforeScss = failures;
for (const file of scssFiles) {
  const raw = fs.readFileSync(file, 'utf8');
  const noComments = raw.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  if (/:active\s*\{[^}]*transform\s*:\s*scale\(/s.test(noComments)) {
    fail(`Tap-jiggle ":active transform: scale(" found in ${path.relative(ROOT, file)}`);
  }
  if (noComments.includes('"Songti SC"') || noComments.includes("'Songti SC'")) {
    fail(`Windows SimSun fallback "Songti SC" found in ${path.relative(ROOT, file)}`);
  }
}
if (failures === beforeScss) pass('Zero tap-jiggle rules and zero Songti SC fallback in SCSS.');

// 4. Privacy & CloudBase gateway config check
const beforeConfig = failures;
const appJson = JSON.parse(fs.readFileSync(path.join(MP, 'app.json'), 'utf8'));
if (appJson.__usePrivacyCheck__ !== true) {
  fail('miniprogram/app.json missing "__usePrivacyCheck__": true');
}
if (!fs.existsSync(path.join(MP, 'sitemap.json'))) {
  fail('miniprogram/sitemap.json is missing');
}
const gwDir = path.join(ROOT, 'cloudfunctions', 'lanternGateway');
for (const f of ['index.js', 'package.json', 'config.json']) {
  if (!fs.existsSync(path.join(gwDir, f))) {
    fail(`Missing cloudfunctions/lanternGateway/${f}`);
  }
}
const gwConfig = JSON.parse(fs.readFileSync(path.join(gwDir, 'config.json'), 'utf8'));
const openapis = (gwConfig.permissions && gwConfig.permissions.openapi) || [];
if (!openapis.includes('security.msgSecCheck')) {
  fail('cloudfunctions/lanternGateway/config.json missing security.msgSecCheck permission');
}
if (failures === beforeConfig) pass('Privacy check flag, sitemap.json, and CloudBase gateway configs present.');

// 5. Zero private email / secret leaks across tracked project files
const beforeSecret = failures;
const allTextFiles = walkFiles(ROOT, ['.ts', '.js', '.mjs', '.json', '.wxml', '.scss', '.md']);
const secretPatterns = [
  /[a-zA-Z0-9._%+-]+@(?:qq|gmail|163|126|outlook|icloud)\.com/i,
  /appsecret\s*[:=]\s*["'][a-f0-9]{20,}["']/i,
];
for (const file of allTextFiles) {
  if (file.includes('project.private.config.json') || file.endsWith('audit-release.mjs')) continue;
  const txt = fs.readFileSync(file, 'utf8');
  for (const re of secretPatterns) {
    if (re.test(txt)) {
      fail(`Potential private credential/email leak in ${path.relative(ROOT, file)}`);
    }
  }
}
if (failures === beforeSecret) pass('Zero private email or secret leaks detected across project files.');

// 6. Report CLOUD_ENV_ID status clearly (never hide mock status before launch!)
const repoTxt = fs.readFileSync(path.join(MP, 'services', 'repository.ts'), 'utf8');
const envMatch = repoTxt.match(/export const CLOUD_ENV_ID\s*=\s*['"]([^'"]*)['"]/);
const cloudEnvId = envMatch ? envMatch[1] : '';
if (cloudEnvId) {
  pass(`CLOUD_ENV_ID configured ("${cloudEnvId}") — CloudBase production mode active.`);
} else {
  console.log('NOTICE: CLOUD_ENV_ID is currently empty (LocalMockRepository preview mode). Must fill CLOUD_ENV_ID and deploy lanternGateway before submitting v1 to WeChat.');
}

// 7. Custom component styleIsolation & zero native <picker> UI regressions
const beforeComponents = failures;
const componentDirs = fs.readdirSync(path.join(MP, 'components'), { withFileTypes: true }).filter((d) => d.isDirectory());
for (const d of componentDirs) {
  const tsPath = path.join(MP, 'components', d.name, `${d.name}.ts`);
  if (fs.existsSync(tsPath)) {
    const tsSrc = fs.readFileSync(tsPath, 'utf8');
    if (!/styleIsolation\s*:\s*['"]apply-shared['"]/.test(tsSrc)) {
      fail(`Component ${d.name} missing styleIsolation: 'apply-shared' (causes isolated components to lose shared CTA styles).`);
    }
  }
}
const wxmlFiles = walkFiles(MP, ['.wxml']);
for (const wf of wxmlFiles) {
  const src = fs.readFileSync(wf, 'utf8');
  if (/<picker\b/.test(src)) {
    fail(`Native <picker> found in ${path.relative(ROOT, wf)}; use <xuan-choice-sheet> instead.`);
  }
}
if (failures === beforeComponents) {
  pass(`All ${componentDirs.length} components enable apply-shared & zero native <picker> tags remain.`);
}

if (failures > 0) {
  console.error(`\nRelease preflight audit FAILED with ${failures} issue(s).`);
  process.exit(1);
}
console.log('\nRelease preflight static audit PASSED.');
