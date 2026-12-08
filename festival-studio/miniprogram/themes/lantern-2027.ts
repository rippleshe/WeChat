import type {
  AtmosphereInfo,
  CourtyardSkin,
  FortuneSlip,
  FutureThemePreview,
  LanternAsset,
  SceneSlot,
  VoucherPreset,
} from '../types/domain';

export const SPRING_LANTERN_THEME_ID = 'lantern_courtyard_2027';

/** 默认拆灯签时刻：2027 除夕夜（2027-02-05）20:00 北京时间 */
export const DEFAULT_REVEAL_AT_MS = Date.parse('2027-02-05T20:00:00+08:00');

export const UNLOCK_TIME_PRESETS = [
  { id: 'chuxi_20', label: '除夕夜 20:00（2027.02.05）', timestamp: Date.parse('2027-02-05T20:00:00+08:00') },
  { id: 'chuyi_00', label: '大年初一零点（2027.02.06）', timestamp: Date.parse('2027-02-06T00:00:00+08:00') },
  { id: 'yuanxiao_20', label: '元宵花灯夜 20:00（2027.02.20）', timestamp: Date.parse('2027-02-20T20:00:00+08:00') },
  { id: 'immediate', label: '随时可拆（无时间锁）', timestamp: Date.parse('2026-01-01T00:00:00+08:00') },
];

export const PLAQUE_PRESETS: string[] = [
  '灯火可亲',
  '岁岁常欢',
  '万事胜意',
  '平安喜乐',
  '长乐未央',
  '人间烟火',
  '顺遂无虞',
  '山海皆安',
];

export const BLESSING_PROMPTS: string[] = [
  '岁岁常欢愉，万事皆胜意',
  '开春一起吃热火锅，不见不散',
  '新的一年暴富暴美，烦恼清零',
  '谢谢这一年的陪伴，以后也要常联系',
  '愿你睡个好觉，眼里总有光',
  '山海虽远，祝你永远自由热烈',
];

export const BLESSING_PROMPT_CHIPS = [
  { short: '岁岁常欢', text: '岁岁常欢愉，万事皆胜意' },
  { short: '火锅之约', text: '开春一起吃热火锅，不见不散' },
  { short: '暴富顺遂', text: '新的一年顺风顺水，烦恼清零' },
  { short: '早睡安眠', text: '愿你睡个好觉，眼里总有光' },
  { short: '常来相聚', text: '谢谢这一年的陪伴，以后也要常联系' },
];

export const COURTYARD_SKINS: CourtyardSkin[] = [
  {
    id: 'scene_plum_courtyard',
    label: '朱檐雪梅院',
    subtitle: '红梅覆雪，故宫朱檐月门暖光',
    image: '/assets/scenes/scene_plum_courtyard.jpg',
    accentHex: '#C8362B',
    skyTopHex: '#240D12',
    warmOverlayRgb: '245, 194, 91',
  },
  {
    id: 'scene_warm_corridor',
    label: '宫墙暖灯廊',
    subtitle: '朱墙琥珀灯影，雪夜长廊长安',
    image: '/assets/scenes/scene_warm_corridor.jpg',
    accentHex: '#D64830',
    skyTopHex: '#2D110F',
    warmOverlayRgb: '253, 212, 134',
  },
];

export const LANTERN_ASSETS: LanternAsset[] = [
  { id: 'lantern_lion', label: '醒狮小花灯', category: 'festive', blessing: '瑞狮纳福，岁岁安康', image: '/assets/lanterns/lantern_lion.png' },
  { id: 'lantern_sheep_2027', label: '丁未小羊灯', category: 'festive', blessing: '2027 羊年限定 · 喜气洋洋', image: '/assets/lanterns/lantern_sheep_2027.png' },
  { id: 'lantern_persimmon', label: '暖橘柿子灯', category: 'festive', blessing: '柿柿如意，好柿连连', image: '/assets/lanterns/lantern_persimmon.png' },
  { id: 'lantern_tanghulu', label: '冰糖葫芦灯', category: 'festive', blessing: '酸甜顺遂，红红火火', image: '/assets/lanterns/lantern_tanghulu.png' },
  { id: 'lantern_palace', label: '腊梅六角宫灯', category: 'festive', blessing: '灯火可亲，长乐未央', image: '/assets/lanterns/lantern_palace.png' },
  { id: 'lantern_double_fish', label: '双鱼莲花灯', category: 'festive', blessing: '连年有余，好事成双', image: '/assets/lanterns/lantern_double_fish.png' },
  { id: 'lantern_hotpot', label: '暖炉小火锅', category: 'vibe', blessing: '热气腾腾，开春约饭', image: '/assets/lanterns/lantern_hotpot.png' },
  { id: 'lantern_koi', label: '摸鱼锦鲤灯', category: 'vibe', blessing: '年年有余，好运连连', image: '/assets/lanterns/lantern_koi.png' },
  { id: 'lantern_teapot', label: '围炉青瓷茶', category: 'vibe', blessing: '围炉煮茶，慢品流年', image: '/assets/lanterns/lantern_teapot.png' },
  { id: 'lantern_ingot', label: '纸折金元宝', category: 'vibe', blessing: '财源广进，暴富暴美', image: '/assets/lanterns/lantern_ingot.png' },
  { id: 'lantern_moon', label: '早睡弯月灯', category: 'vibe', blessing: '好梦安眠，不再熬夜', image: '/assets/lanterns/lantern_moon.png' },
  { id: 'lantern_rabbit_moon', label: '玉兔抱月灯', category: 'vibe', blessing: '温柔相伴，好梦长明', image: '/assets/lanterns/lantern_rabbit_moon.png' },
  { id: 'lantern_diy', label: '素宣手绘灯', category: 'diy', blessing: '亲手落墨，独一无二', image: '/assets/lanterns/lantern_diy.png' },
];

/** 单幕 9 个放射聚光挂灯槽位（C位主灯放大 1.24x，环抱对称零重叠） */
export const COURTYARD_SLOTS: SceneSlot[] = [
  { slotIndex: 0, x: 50, y: 52, scale: 1.24, swayDelayMs: 0, isHero: true },
  { slotIndex: 1, x: 22, y: 34, scale: 0.90, swayDelayMs: 520, isHero: false },
  { slotIndex: 2, x: 78, y: 34, scale: 0.90, swayDelayMs: 1080, isHero: false },
  { slotIndex: 3, x: 24, y: 72, scale: 0.90, swayDelayMs: 360, isHero: false },
  { slotIndex: 4, x: 76, y: 72, scale: 0.90, swayDelayMs: 920, isHero: false },
  { slotIndex: 5, x: 50, y: 34, scale: 0.76, swayDelayMs: 700, isHero: false },
  { slotIndex: 6, x: 18, y: 54, scale: 0.78, swayDelayMs: 1320, isHero: false },
  { slotIndex: 7, x: 82, y: 54, scale: 0.78, swayDelayMs: 1580, isHero: false },
  { slotIndex: 8, x: 50, y: 76, scale: 0.78, swayDelayMs: 1180, isHero: false },
];

export const VOUCHER_PRESETS: VoucherPreset[] = [
  { id: 'v_hotpot', shortTitle: '请吃热火锅', title: '开春请你吃一顿热火锅', note: '见面时轻点撕下票根兑现，不许推辞' },
  { id: 'v_tea', shortTitle: '喝第一杯春茶', title: '请你喝开春第一杯春茶', note: '晒着太阳慢慢聊完今年的新故事' },
  { id: 'v_movie', shortTitle: '看一场电影', title: '陪你看一场想看的电影', note: '爆米花与选片权全归你' },
  { id: 'v_forgive', shortTitle: '免生气特权', title: '免生气一次特权券', note: '亮出此券，立刻和好如初' },
  { id: 'v_walk', shortTitle: '晚风散步', title: '晚风散步倾听券', note: '随时喊我下楼走一圈，专门听你吐槽' },
  { id: 'v_praise', shortTitle: '夸夸三分钟', title: '无条件夸你三分钟券', note: '诚意满满，绝不敷衍' },
  { id: 'v_call', shortTitle: '语音树洞', title: '深夜语音树洞券', note: '睡不着随时拨通，陪你聊到困为止' },
  { id: 'v_trip', shortTitle: '说走就走', title: '说走就走短途游券', note: '挑一个晴朗周末，去城外看山看海' },
];

export const FORTUNE_SLIPS: FortuneSlip[] = [
  {
    id: 'f1',
    rank: '上上签',
    title: '灯火可亲',
    poem: '旧岁千般风雪尽，今朝一院暖灯明。',
    goodFor: '宜约老友吃热火锅、宜给想念的人挂盏灯',
  },
  {
    id: 'f2',
    rank: '大吉签',
    title: '柿柿如意',
    poem: '好柿压枝春意早，所念之人皆在旁。',
    goodFor: '宜把心里话写进灯签、宜早睡半小时',
  },
  {
    id: 'f3',
    rank: '上吉签',
    title: '喜气洋洋',
    poem: '丁未新春添福运，眉间无事挂心头。',
    goodFor: '宜亲手画一盏素灯、宜买一杯热奶茶',
  },
  {
    id: 'f4',
    rank: '上上签',
    title: '围炉相逢',
    poem: '山海虽远有回响，灯签拆处见真情。',
    goodFor: '宜建一方小群共创灯院、宜晒冬日太阳',
  },
  {
    id: 'f5',
    rank: '吉签',
    title: '长乐未央',
    poem: '清茶半盏听新雨，万事从容慢慢来。',
    goodFor: '宜兑现一张约定卡、宜放下焦虑',
  },
  {
    id: 'f6',
    rank: '大吉签',
    title: '年年有余',
    poem: '锦鲤跃波生瑞气，钱包鼓鼓梦香甜。',
    goodFor: '宜发给闺蜜/室友讨盏锦鲤灯',
  },
  {
    id: 'f7',
    rank: '上上签',
    title: '好事成双',
    poem: '双鱼戏莲春水暖，喜讯连连入画来。',
    goodFor: '宜表白心意、宜给远方好友寄祝福',
  },
  {
    id: 'f8',
    rank: '上吉签',
    title: '月下安眠',
    poem: '玉兔抱月风波静，一夜好梦至天明。',
    goodFor: '宜早早放下手机、宜泡脚听轻音乐',
  },
  {
    id: 'f9',
    rank: '大吉签',
    title: '青云顺遂',
    poem: '雪梅傲骨迎新岁，努力皆有好回声。',
    goodFor: '宜立下今年最想完成的一件小事',
  },
  {
    id: 'f10',
    rank: '上吉签',
    title: '糖甜日暖',
    poem: '冰糖一串红如火，平凡日子也发光。',
    goodFor: '宜奖励自己一份甜点、宜拍张雪夜照',
  },
  {
    id: 'f11',
    rank: '上上签',
    title: '山海皆安',
    poem: '所行之处皆坦途，所遇之人皆温柔。',
    goodFor: '宜规划一次春季短途出游',
  },
  {
    id: 'f12',
    rank: '大吉签',
    title: '满院春风',
    poem: '朱门一开福气满，岁岁年年常相见。',
    goodFor: '宜邀请三位老友来点亮你的庭院',
  },
];

export const CROSS_FESTIVAL_CATALOG: FutureThemePreview[] = [
  {
    themeId: 'lantern_courtyard_2027',
    seasonTag: '2027 春节·元宵',
    title: '一院暖灯',
    subtitle: '共点十二纸灯，除夕夜拆灯签',
    statusText: '当前主题',
    accentHex: '#C8362B',
    active: true,
  },
  {
    themeId: 'valentine_postbox_2027',
    seasonTag: '2027 情人节',
    title: '双人复古信箱',
    subtitle: '手绘邮票明信片与火漆约定',
    statusText: '02.14 即将开启',
    accentHex: '#9E3B4F',
    active: false,
  },
  {
    themeId: 'birthday_cake_anytime',
    seasonTag: '全年常驻',
    title: '纸艺生日蛋糕',
    subtitle: '好友一起插满蜡烛，零点许愿',
    statusText: '筹备中',
    accentHex: '#D48A3B',
    active: false,
  },
  {
    themeId: 'mid_autumn_sky_2027',
    seasonTag: '2027 中秋',
    title: '月夜孔明灯',
    subtitle: '向远方放飞一盏写满牵挂的灯',
    statusText: '筹备中',
    accentHex: '#3A4B6C',
    active: false,
  },
];

export function computeAtmosphere(count: number): AtmosphereInfo {
  const pageCapacity = COURTYARD_SLOTS.length;
  const progressPercent = Math.min(100, Math.round((count / pageCapacity) * 100));
  if (count <= 0) {
    return { level: 0, title: '初暮微光', warmOpacity: 0.14, progressPercent, count, pageCapacity };
  }
  if (count <= 3) {
    return { level: 1, title: '灯影初暖', warmOpacity: 0.3, progressPercent, count, pageCapacity };
  }
  if (count <= 6) {
    return { level: 2, title: '万家灯火', warmOpacity: 0.46, progressPercent, count, pageCapacity };
  }
  return { level: 3, title: '上元星海', warmOpacity: 0.62, progressPercent, count, pageCapacity };
}

export function getSkinById(skinId: string): CourtyardSkin {
  return COURTYARD_SKINS.find((s) => s.id === skinId) || COURTYARD_SKINS[0];
}

export function getLanternById(lanternId: string): LanternAsset {
  return LANTERN_ASSETS.find((l) => l.id === lanternId) || LANTERN_ASSETS[0];
}
