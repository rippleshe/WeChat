import fs from 'node:fs';
import path from 'node:path';
import { Resvg } from '@resvg/resvg-js';

const ROOT = process.cwd();
const SRC_DIR = path.join(ROOT, 'design', 'source');
const OUT_DIR = path.join(ROOT, 'miniprogram', 'assets');

for (const sub of ['lanterns', 'scenes', 'icons']) {
  fs.mkdirSync(path.join(SRC_DIR, sub), { recursive: true });
  fs.mkdirSync(path.join(OUT_DIR, sub), { recursive: true });
}

const LANTERNS = [
  {
    id: 'lantern_lion',
    label: '醒狮小花灯',
    category: 'festive',
    blessing: '瑞狮纳福，岁岁安康',
    svg: `<svg width="240" height="290" viewBox="0 0 96 116" fill="none" xmlns="http://www.w3.org/2000/svg">
      <line x1="48" y1="2" x2="48" y2="20" stroke="#F5C25B" stroke-width="2" stroke-linecap="round"/>
      <circle cx="30" cy="36" r="10" fill="#F5C25B"/>
      <circle cx="66" cy="36" r="10" fill="#F5C25B"/>
      <circle cx="30" cy="36" r="5" fill="#C8362B"/>
      <circle cx="66" cy="36" r="5" fill="#C8362B"/>
      <rect x="24" y="30" width="48" height="44" rx="18" fill="#C8362B"/>
      <path d="M28 41C36 31 60 31 68 41" stroke="#FDE5A8" stroke-width="5" stroke-linecap="round"/>
      <circle cx="48" cy="37" r="4" fill="#F5C25B"/>
      <circle cx="38" cy="52" r="7" fill="#FFFBF3"/>
      <circle cx="58" cy="52" r="7" fill="#FFFBF3"/>
      <circle cx="38" cy="52" r="3.2" fill="#2B1E1A"/>
      <circle cx="58" cy="52" r="3.2" fill="#2B1E1A"/>
      <circle cx="39.5" cy="50.5" r="1.2" fill="#FFFBF3"/>
      <circle cx="59.5" cy="50.5" r="1.2" fill="#FFFBF3"/>
      <ellipse cx="48" cy="60" rx="6.5" ry="4" fill="#295641"/>
      <path d="M36 70Q48 76 60 70" stroke="#F5C25B" stroke-width="3" stroke-linecap="round"/>
      <line x1="48" y1="76" x2="48" y2="108" stroke="#F5C25B" stroke-width="2.5" stroke-linecap="round"/>
      <circle cx="48" cy="84" r="3.5" fill="#C8362B"/>
    </svg>`,
  },
  {
    id: 'lantern_sheep_2027',
    label: '丁未小羊灯',
    category: 'festive',
    blessing: '2027 丁未限定 · 喜气洋洋',
    svg: `<svg width="240" height="290" viewBox="0 0 96 116" fill="none" xmlns="http://www.w3.org/2000/svg">
      <line x1="48" y1="2" x2="48" y2="21" stroke="#F5C25B" stroke-width="2" stroke-linecap="round"/>
      <circle cx="31" cy="48" r="14" fill="#FBF4E6"/>
      <circle cx="65" cy="48" r="14" fill="#FBF4E6"/>
      <circle cx="48" cy="35" r="15" fill="#FFFBF2"/>
      <circle cx="35" cy="64" r="14" fill="#F4E6D0"/>
      <circle cx="61" cy="64" r="14" fill="#F4E6D0"/>
      <circle cx="48" cy="56" r="22" fill="#FFFDF8"/>
      <path d="M35 37C30 31 24 34 26 40" stroke="#E5B96F" stroke-width="3.2" stroke-linecap="round"/>
      <path d="M61 37C66 31 72 34 70 40" stroke="#E5B96F" stroke-width="3.2" stroke-linecap="round"/>
      <ellipse cx="48" cy="58" rx="14" ry="11" fill="#F4D7B6"/>
      <circle cx="43" cy="57" r="2.1" fill="#2B1E1A"/>
      <circle cx="53" cy="57" r="2.1" fill="#2B1E1A"/>
      <circle cx="39" cy="60" r="2.4" fill="#E36E5B" fill-opacity="0.45"/>
      <circle cx="57" cy="60" r="2.4" fill="#E36E5B" fill-opacity="0.45"/>
      <path d="M46 61Q48 63.5 50 61" stroke="#B84438" stroke-width="1.6" stroke-linecap="round"/>
      <rect x="43" y="79" width="10" height="5" rx="2" fill="#E5B96F"/>
      <line x1="48" y1="84" x2="48" y2="108" stroke="#C8362B" stroke-width="2.5" stroke-linecap="round"/>
      <circle cx="48" cy="90" r="3" fill="#F5C25B"/>
    </svg>`,
  },
  {
    id: 'lantern_persimmon',
    label: '暖橘柿子灯',
    category: 'festive',
    blessing: '柿柿如意，好柿连连',
    svg: `<svg width="240" height="290" viewBox="0 0 96 116" fill="none" xmlns="http://www.w3.org/2000/svg">
      <line x1="48" y1="2" x2="48" y2="24" stroke="#F5C25B" stroke-width="2" stroke-linecap="round"/>
      <ellipse cx="48" cy="58" rx="34" ry="27" fill="#DF6333"/>
      <ellipse cx="48" cy="58" rx="22" ry="27" fill="#EE8346"/>
      <ellipse cx="48" cy="57" rx="13" ry="18" fill="#FDE5A8" fill-opacity="0.72"/>
      <path d="M35 33C40 26 45 27 48 31C51 27 56 26 61 33C56 36 51 35 48 33C45 35 40 36 35 33Z" fill="#295641"/>
      <rect x="42" y="83" width="12" height="5" rx="2.5" fill="#E5B96F"/>
      <line x1="48" y1="88" x2="48" y2="108" stroke="#C8362B" stroke-width="2.5" stroke-linecap="round"/>
      <circle cx="48" cy="93" r="3.2" fill="#F5C25B"/>
    </svg>`,
  },
  {
    id: 'lantern_tanghulu',
    label: '冰糖葫芦灯',
    category: 'festive',
    blessing: '酸甜顺遂，红红火火',
    svg: `<svg width="240" height="290" viewBox="0 0 96 116" fill="none" xmlns="http://www.w3.org/2000/svg">
      <line x1="48" y1="2" x2="48" y2="108" stroke="#E8C284" stroke-width="2.4" stroke-linecap="round"/>
      <circle cx="48" cy="34" r="11" fill="#D13B30"/>
      <circle cx="44" cy="30" r="3" fill="#FDE5A8" fill-opacity="0.78"/>
      <circle cx="48" cy="54" r="12" fill="#E3563D"/>
      <circle cx="44" cy="50" r="3.5" fill="#FDE5A8" fill-opacity="0.78"/>
      <circle cx="48" cy="75" r="11" fill="#C8362B"/>
      <circle cx="44" cy="71" r="3" fill="#FDE5A8" fill-opacity="0.78"/>
      <path d="M38 23Q48 18 58 23" stroke="#295641" stroke-width="3" stroke-linecap="round"/>
      <circle cx="48" cy="93" r="3.5" fill="#F5C25B"/>
    </svg>`,
  },
  {
    id: 'lantern_palace',
    label: '腊梅六角宫灯',
    category: 'festive',
    blessing: '灯火可亲，长乐未央',
    svg: `<svg width="240" height="290" viewBox="0 0 96 116" fill="none" xmlns="http://www.w3.org/2000/svg">
      <line x1="48" y1="2" x2="48" y2="18" stroke="#F5C25B" stroke-width="2" stroke-linecap="round"/>
      <path d="M24 28L48 16L72 28H24Z" fill="#9B241E"/>
      <path d="M28 28H68L63 76H33L28 28Z" fill="#F9DC9F"/>
      <path d="M36 28H60L57 76H39L36 28Z" fill="#FFF3D1"/>
      <rect x="24" y="26" width="48" height="5" rx="2" fill="#C8362B"/>
      <rect x="30" y="74" width="36" height="6" rx="2" fill="#C8362B"/>
      <circle cx="48" cy="49" r="5" fill="#C8362B" fill-opacity="0.8"/>
      <circle cx="42" cy="55" r="3.2" fill="#C8362B" fill-opacity="0.65"/>
      <circle cx="53" cy="56" r="2.6" fill="#E37C3E" fill-opacity="0.75"/>
      <line x1="48" y1="80" x2="48" y2="108" stroke="#C8362B" stroke-width="2.5" stroke-linecap="round"/>
      <circle cx="48" cy="87" r="3.5" fill="#F5C25B"/>
    </svg>`,
  },
  {
    id: 'lantern_fu_knot',
    label: '福字菱花灯',
    category: 'festive',
    blessing: '五福临门，岁岁团圆',
    svg: `<svg width="240" height="290" viewBox="0 0 96 116" fill="none" xmlns="http://www.w3.org/2000/svg">
      <line x1="48" y1="2" x2="48" y2="18" stroke="#F5C25B" stroke-width="2" stroke-linecap="round"/>
      <rect x="26" y="30" width="44" height="44" rx="6" transform="rotate(45 48 52)" fill="#C8362B"/>
      <rect x="31" y="35" width="34" height="34" rx="4" transform="rotate(45 48 52)" stroke="#F5C25B" stroke-width="2"/>
      <circle cx="48" cy="52" r="12" fill="#FDE5A8" fill-opacity="0.22"/>
      <path d="M42 44H54M48 44V60M42 52H54" stroke="#FDE5A8" stroke-width="2.5" stroke-linecap="round"/>
      <line x1="48" y1="84" x2="48" y2="110" stroke="#C8362B" stroke-width="2.6" stroke-linecap="round"/>
      <circle cx="48" cy="89" r="3.5" fill="#F5C25B"/>
    </svg>`,
  },
  {
    id: 'lantern_hotpot',
    label: '暖炉小火锅',
    category: 'vibe',
    blessing: '热气腾腾，开春约饭',
    svg: `<svg width="240" height="290" viewBox="0 0 96 116" fill="none" xmlns="http://www.w3.org/2000/svg">
      <line x1="48" y1="2" x2="48" y2="24" stroke="#F5C25B" stroke-width="2" stroke-linecap="round"/>
      <path d="M40 31C40 26 43 24 43 20" stroke="#FDE5A8" stroke-width="2" stroke-linecap="round"/>
      <path d="M48 29C48 24 51 22 51 17" stroke="#FDE5A8" stroke-width="2" stroke-linecap="round"/>
      <path d="M56 31C56 26 59 24 59 20" stroke="#FDE5A8" stroke-width="2" stroke-linecap="round"/>
      <rect x="20" y="46" width="56" height="8" rx="4" fill="#E8A849"/>
      <path d="M24 50H72C72 70 62 80 48 80C34 80 24 70 24 50Z" fill="#C8362B"/>
      <ellipse cx="48" cy="50" rx="23" ry="6" fill="#F5C25B"/>
      <circle cx="41" cy="50" r="3.5" fill="#E36E3D"/>
      <circle cx="54" cy="49" r="3.2" fill="#295641"/>
      <circle cx="48" cy="52" r="2.4" fill="#FFFBF3"/>
      <line x1="48" y1="80" x2="48" y2="107" stroke="#E8A849" stroke-width="2.5" stroke-linecap="round"/>
      <circle cx="48" cy="87" r="3" fill="#F5C25B"/>
    </svg>`,
  },
  {
    id: 'lantern_koi',
    label: '摸鱼锦鲤灯',
    category: 'vibe',
    blessing: '年年有余，好运连连',
    svg: `<svg width="240" height="290" viewBox="0 0 96 116" fill="none" xmlns="http://www.w3.org/2000/svg">
      <line x1="48" y1="2" x2="48" y2="26" stroke="#F5C25B" stroke-width="2" stroke-linecap="round"/>
      <path d="M20 54C24 36 44 30 62 42C70 47 75 52 78 55C72 60 66 66 56 70C38 76 22 68 20 54Z" fill="#DF5641"/>
      <path d="M68 53L85 39C84 49 84 58 85 69L68 57Z" fill="#F5A855"/>
      <ellipse cx="44" cy="52" rx="14" ry="9" fill="#FDE5A8" fill-opacity="0.82"/>
      <circle cx="32" cy="50" r="2.6" fill="#2B1E1A"/>
      <line x1="48" y1="72" x2="48" y2="106" stroke="#F5C25B" stroke-width="2.2" stroke-linecap="round"/>
      <circle cx="48" cy="80" r="3.2" fill="#C8362B"/>
    </svg>`,
  },
  {
    id: 'lantern_teapot',
    label: '围炉青瓷茶',
    category: 'vibe',
    blessing: '围炉煮茶，慢品流年',
    svg: `<svg width="240" height="290" viewBox="0 0 96 116" fill="none" xmlns="http://www.w3.org/2000/svg">
      <line x1="48" y1="2" x2="48" y2="24" stroke="#F5C25B" stroke-width="2" stroke-linecap="round"/>
      <path d="M28 52C28 38 37 32 48 32C59 32 68 38 68 52C68 68 60 76 48 76C36 76 28 68 28 52Z" fill="#2E664E"/>
      <ellipse cx="48" cy="54" rx="13" ry="15" fill="#6AA185" fill-opacity="0.45"/>
      <path d="M68 44C76 44 78 54 72 60" stroke="#2E664E" stroke-width="4" stroke-linecap="round"/>
      <path d="M28 52L18 46" stroke="#2E664E" stroke-width="4" stroke-linecap="round"/>
      <ellipse cx="48" cy="33" rx="11" ry="4" fill="#F5C25B"/>
      <circle cx="48" cy="27" r="3.5" fill="#FDE5A8"/>
      <line x1="48" y1="76" x2="48" y2="106" stroke="#F5C25B" stroke-width="2.2" stroke-linecap="round"/>
    </svg>`,
  },
  {
    id: 'lantern_ingot',
    label: '纸折金元宝',
    category: 'vibe',
    blessing: '财源广进，暴富暴美',
    svg: `<svg width="240" height="290" viewBox="0 0 96 116" fill="none" xmlns="http://www.w3.org/2000/svg">
      <line x1="48" y1="2" x2="48" y2="28" stroke="#F5C25B" stroke-width="2" stroke-linecap="round"/>
      <ellipse cx="48" cy="48" rx="18" ry="13" fill="#FDE5A8"/>
      <path d="M18 48C22 68 32 76 48 76C64 76 74 68 78 48C66 56 30 56 18 48Z" fill="#E8A849"/>
      <path d="M24 52C30 66 38 72 48 72C58 72 66 66 72 52C62 58 34 58 24 52Z" fill="#F5C25B"/>
      <line x1="48" y1="76" x2="48" y2="107" stroke="#C8362B" stroke-width="2.4" stroke-linecap="round"/>
      <circle cx="48" cy="83" r="3.2" fill="#F5C25B"/>
    </svg>`,
  },
  {
    id: 'lantern_moon',
    label: '早睡弯月灯',
    category: 'vibe',
    blessing: '好梦安眠，不再熬夜',
    svg: `<svg width="240" height="290" viewBox="0 0 96 116" fill="none" xmlns="http://www.w3.org/2000/svg">
      <line x1="48" y1="2" x2="48" y2="20" stroke="#F5C25B" stroke-width="2" stroke-linecap="round"/>
      <path d="M58 24C40 26 28 42 30 59C32 76 48 86 66 80C52 80 42 68 43 54C44 40 50 30 58 24Z" fill="#F5C25B"/>
      <path d="M55 27C41 30 33 43 35 58C37 71 48 79 61 77C50 75 43 65 44 54C45 42 49 33 55 27Z" fill="#FFF0C4"/>
      <circle cx="63" cy="46" r="3.2" fill="#FDE5A8"/>
      <line x1="50" y1="81" x2="50" y2="107" stroke="#F5C25B" stroke-width="2" stroke-linecap="round"/>
    </svg>`,
  },
  {
    id: 'lantern_diy',
    label: '素宣手绘灯',
    category: 'diy',
    blessing: '亲手落墨，独一无二',
    svg: `<svg width="240" height="290" viewBox="0 0 96 116" fill="none" xmlns="http://www.w3.org/2000/svg">
      <line x1="48" y1="2" x2="48" y2="20" stroke="#F5C25B" stroke-width="2" stroke-linecap="round"/>
      <rect x="24" y="24" width="48" height="56" rx="16" fill="#FFFBF3" stroke="#E5B96F" stroke-width="2"/>
      <rect x="34" y="20" width="28" height="6" rx="3" fill="#C8362B"/>
      <rect x="34" y="78" width="28" height="6" rx="3" fill="#C8362B"/>
      <path d="M38 47C42 39 54 39 58 47C54 55 44 57 48 64" stroke="#C8362B" stroke-width="2.6" stroke-linecap="round"/>
      <circle cx="57" cy="60" r="2.8" fill="#F5C25B"/>
      <line x1="48" y1="84" x2="48" y2="108" stroke="#C8362B" stroke-width="2.4" stroke-linecap="round"/>
    </svg>`,
  },
];

const makeSceneSvg = ({ skyTop, skyMid, skyBot, hill1, hill2, eaves, pillar, windowGlow, accent }) =>
`<svg width="750" height="1334" viewBox="0 0 390 694" fill="none" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="sky" x1="195" y1="0" x2="195" y2="540" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${skyTop}"/>
      <stop offset="52%" stop-color="${skyMid}"/>
      <stop offset="100%" stop-color="${skyBot}"/>
    </linearGradient>
    <radialGradient id="moonGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#FDE5A8" stop-opacity="0.44"/>
      <stop offset="100%" stop-color="#FDE5A8" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="390" height="694" fill="url(#sky)"/>
  <circle cx="324" cy="126" r="52" fill="url(#moonGlow)"/>
  <circle cx="324" cy="126" r="18" fill="#FDE5A8" fill-opacity="0.9"/>
  <circle cx="78" cy="118" r="1.8" fill="#FDE5A8" fill-opacity="0.7"/>
  <circle cx="230" cy="96" r="1.5" fill="#F5C25B" fill-opacity="0.65"/>
  <circle cx="142" cy="154" r="1.6" fill="#FFFBF3" fill-opacity="0.5"/>
  <circle cx="348" cy="196" r="2" fill="#F5C25B" fill-opacity="0.65"/>
  <path d="M0 448Q96 392 195 432T390 408V694H0V448Z" fill="${hill1}"/>
  <path d="M0 492Q126 444 248 484T390 466V694H0V492Z" fill="${hill2}"/>
  <path d="M-12 184C42 208 116 220 195 220C274 220 348 208 402 184V206C348 230 274 240 195 240C116 240 42 230 -12 206V184Z" fill="${eaves}"/>
  <path d="M-12 184C42 208 116 220 195 220C274 220 348 208 402 184" stroke="#F5C25B" stroke-width="2.2" stroke-opacity="0.8"/>
  <rect x="0" y="204" width="15" height="390" fill="${pillar}"/>
  <rect x="375" y="204" width="15" height="390" fill="${pillar}"/>
  <line x1="15" y1="208" x2="15" y2="590" stroke="#F5C25B" stroke-opacity="0.32" stroke-width="1"/>
  <line x1="375" y1="208" x2="375" y2="590" stroke="#F5C25B" stroke-opacity="0.32" stroke-width="1"/>
  <path d="M12 280C72 264 128 288 196 280C262 272 318 258 378 274" stroke="${pillar}" stroke-width="5.5" stroke-linecap="round"/>
  <path d="M12 396C86 380 158 406 232 398C294 390 338 376 378 390" stroke="${pillar}" stroke-width="5" stroke-linecap="round"/>
  <path d="M12 496C96 480 182 504 268 494C316 488 352 480 378 488" stroke="${pillar}" stroke-width="4.5" stroke-linecap="round"/>
  <circle cx="42" cy="274" r="4.5" fill="${accent}"/>
  <circle cx="51" cy="280" r="3.2" fill="#FDE5A8"/>
  <circle cx="344" cy="268" r="4.5" fill="${accent}"/>
  <circle cx="336" cy="275" r="3" fill="#FDE5A8"/>
  <path d="M24 516L68 494L112 516V576H24V516Z" fill="${hill2}"/>
  <path d="M16 518L68 488L120 518H16Z" fill="${eaves}" stroke="#F5C25B" stroke-opacity="0.55" stroke-width="1"/>
  <rect x="52" y="526" width="32" height="28" rx="3" fill="${windowGlow}" fill-opacity="0.88"/>
  <line x1="68" y1="526" x2="68" y2="554" stroke="${hill2}" stroke-width="1.6"/>
  <line x1="52" y1="540" x2="84" y2="540" stroke="${hill2}" stroke-width="1.6"/>
  <path d="M0 572Q195 548 390 572V694H0V572Z" fill="#F2E4CE"/>
  <path d="M0 588Q195 568 390 588V694H0V588Z" fill="#FAF3E6"/>
</svg>`;

const SCENES = [
  {
    id: 'scene_plum_courtyard',
    label: '朱檐雪梅院',
    subtitle: '红梅覆雪，故宫朱檐暖光',
    svg: makeSceneSvg({
      skyTop: '#240D12', skyMid: '#45171F', skyBot: '#6B2326',
      hill1: '#3B151C', hill2: '#521D22', eaves: '#821F1D',
      pillar: '#641717', windowGlow: '#F5C25B', accent: '#E35648',
    }),
  },
  {
    id: 'scene_warm_corridor',
    label: '宫墙暖灯廊',
    subtitle: '朱墙琥珀灯影，岁岁长安',
    svg: makeSceneSvg({
      skyTop: '#2D110F', skyMid: '#561E19', skyBot: '#822F22',
      hill1: '#491915', hill2: '#63221C', eaves: '#9C2B20',
      pillar: '#701D18', windowGlow: '#FDE5A8', accent: '#F5C25B',
    }),
  },
  {
    id: 'scene_moon_river',
    label: '月夜放河灯',
    subtitle: '绛紫上元夜，流光映月',
    svg: makeSceneSvg({
      skyTop: '#1A1328', skyMid: '#311E42', skyBot: '#57283D',
      hill1: '#261835', hill2: '#3B1F3A', eaves: '#7A2532',
      pillar: '#521A28', windowGlow: '#F5C25B', accent: '#EF7C65',
    }),
  },
  {
    id: 'scene_reunion_eaves',
    label: '青瓦团圆窗',
    subtitle: '松柏青瓦，守岁灯火可亲',
    svg: makeSceneSvg({
      skyTop: '#13221E', skyMid: '#213B33', skyBot: '#394D3E',
      hill1: '#1A3029', hill2: '#274238', eaves: '#8A2520',
      pillar: '#5B1F1B', windowGlow: '#F6C86E', accent: '#E35648',
    }),
  },
];

const ICONS = [
  { id: 'keepsake', svg: `<svg width="48" height="48" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="3" y="7" width="18" height="13" rx="2.5" stroke="#FDE5A8" stroke-width="1.8"/><path d="M3 11H21M9 7V5.5C9 4.7 9.7 4 10.5 4H13.5C14.3 4 15 4.7 15 5.5V7" stroke="#FDE5A8" stroke-width="1.8" stroke-linecap="round"/><circle cx="12" cy="15" r="1.5" fill="#F5C25B"/></svg>` },
  { id: 'settings', svg: `<svg width="48" height="48" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="12" cy="12" r="3.2" stroke="#FDE5A8" stroke-width="1.8"/><path d="M12 3V5.5M12 18.5V21M3 12H5.5M18.5 12H21M5.6 5.6L7.4 7.4M16.6 16.6L18.4 18.4M18.4 5.6L16.6 7.4M7.4 16.6L5.6 18.4" stroke="#FDE5A8" stroke-width="1.8" stroke-linecap="round"/></svg>` },
  { id: 'fortune', svg: `<svg width="48" height="48" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M7 9H17L15.8 20H8.2L7 9Z" stroke="#B83329" stroke-width="1.8" stroke-linejoin="round"/><path d="M9.5 9V4.5M12 9V3M14.5 9V5" stroke="#B83329" stroke-width="1.8" stroke-linecap="round"/></svg>` },
  { id: 'poster', svg: `<svg width="48" height="48" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="4" y="3.5" width="16" height="17" rx="2.5" stroke="#B83329" stroke-width="1.8"/><circle cx="9.5" cy="9.5" r="1.8" fill="#E8A849"/><path d="M4.5 16.5L9.5 12.5L13.5 15.5L16.5 13L19.5 16" stroke="#B83329" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>` },
  { id: 'brush', svg: `<svg width="48" height="48" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M16.5 3.5L20.5 7.5L9.5 18.5L4.5 19.5L5.5 14.5L16.5 3.5Z" stroke="#FDE5A8" stroke-width="1.8" stroke-linejoin="round"/></svg>` },
  { id: 'back_light', svg: `<svg width="48" height="48" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M15 5L8 12L15 19" stroke="#FFFBF3" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>` },
  { id: 'back_dark', svg: `<svg width="48" height="48" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M15 5L8 12L15 19" stroke="#2B1E1A" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>` },
  { id: 'lock', svg: `<svg width="48" height="48" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="5" y="10.5" width="14" height="10" rx="2.5" stroke="#C8362B" stroke-width="1.8"/><path d="M8.5 10.5V7.5C8.5 5.6 10.1 4 12 4C13.9 4 15.5 5.6 15.5 7.5V10.5" stroke="#C8362B" stroke-width="1.8" stroke-linecap="round"/></svg>` },
];

const renderSvg = (svgStr, width) => {
  const resvg = new Resvg(svgStr, { fitTo: { mode: 'width', value: width } });
  return resvg.render().asPng();
};

const manifest = {
  version: '0.2.0',
  themeId: 'lantern_courtyard_2027',
  themeName: '一院暖灯（2027 丁未新春·元宵喜庆纸艺版）',
  generatedAt: new Date().toISOString(),
  lanterns: [],
  scenes: [],
  icons: [],
};

let totalBytes = 0;

for (const item of LANTERNS) {
  const svgPath = path.join(SRC_DIR, 'lanterns', `${item.id}.svg`);
  const pngPath = path.join(OUT_DIR, 'lanterns', `${item.id}.png`);
  fs.writeFileSync(svgPath, item.svg, 'utf8');
  const png = renderSvg(item.svg, 240);
  fs.writeFileSync(pngPath, png);
  totalBytes += png.length;
  manifest.lanterns.push({
    id: item.id,
    label: item.label,
    category: item.category,
    blessing: item.blessing,
    source: `design/source/lanterns/${item.id}.svg`,
    export: `miniprogram/assets/lanterns/${item.id}.png`,
    bytes: png.length,
    anchor: [0.5, 0.05],
    status: 'ready',
  });
}

for (const sc of SCENES) {
  const svgPath = path.join(SRC_DIR, 'scenes', `${sc.id}.svg`);
  const pngPath = path.join(OUT_DIR, 'scenes', `${sc.id}.png`);
  fs.writeFileSync(svgPath, sc.svg, 'utf8');
  const png = renderSvg(sc.svg, 600);
  fs.writeFileSync(pngPath, png);
  totalBytes += png.length;
  manifest.scenes.push({
    id: sc.id,
    label: sc.label,
    subtitle: sc.subtitle,
    source: `design/source/scenes/${sc.id}.svg`,
    export: `miniprogram/assets/scenes/${sc.id}.png`,
    bytes: png.length,
    status: 'ready',
  });
}

for (const ic of ICONS) {
  const svgPath = path.join(SRC_DIR, 'icons', `${ic.id}.svg`);
  const pngPath = path.join(OUT_DIR, 'icons', `${ic.id}.png`);
  fs.writeFileSync(svgPath, ic.svg, 'utf8');
  const png = renderSvg(ic.svg, 48);
  fs.writeFileSync(pngPath, png);
  totalBytes += png.length;
  manifest.icons.push({
    id: ic.id,
    source: `design/source/icons/${ic.id}.svg`,
    export: `miniprogram/assets/icons/${ic.id}.png`,
    bytes: png.length,
    status: 'ready',
  });
}

fs.writeFileSync(path.join(ROOT, 'design', 'asset-manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');
console.log(`Built ${LANTERNS.length} lanterns, ${SCENES.length} scenes, ${ICONS.length} icons.`);
console.log(`Total PNG asset size: ${(totalBytes / 1024).toFixed(1)} KB`);
