/**
 * 1:1 微信小程序仓储与云网关浏览器仿真内核
 * 完整复刻 sceneService.ts + cloudfunctions/lanternGateway/index.js 安全规则，
 * 并补充「多小院档案切换（不再覆盖好友旧祝福）」能力。
 */
export const SPRING_LANTERN_THEME_ID = 'lantern_courtyard_2027';
export const DEFAULT_REVEAL_AT_MS = Date.parse('2027-02-05T20:00:00+08:00');
const STORAGE_KEY = 'festival_studio_sandbox_state_v1';
const BLOCKED_KEYWORDS = ['违禁测试词', '暴力广告', '赌博链接'];

export const UNLOCK_TIME_PRESETS = [
  { id: 'chuxi_20', label: '除夕夜 20:00', fullLabel: '除夕夜 20:00（2027.02.05）', timestamp: Date.parse('2027-02-05T20:00:00+08:00') },
  { id: 'chuyi_00', label: '大年初一 00:00', fullLabel: '大年初一零点（2027.02.06）', timestamp: Date.parse('2027-02-06T00:00:00+08:00') },
  { id: 'yuanxiao_20', label: '元宵夜 20:00', fullLabel: '元宵花灯夜 20:00（2027.02.20）', timestamp: Date.parse('2027-02-20T20:00:00+08:00') },
  { id: 'immediate', label: '随时可拆', fullLabel: '随时可拆（无时间锁）', timestamp: Date.parse('2026-01-01T00:00:00+08:00') },
];

export const PLAQUE_PRESETS = [
  '灯火可亲', '岁岁常欢', '万事胜意', '平安喜乐',
  '长乐未央', '人间烟火', '顺遂无虞', '山海皆安',
];

export const BLESSING_PROMPTS = [
  { short: '岁岁常欢', text: '岁岁常欢愉，万事皆胜意' },
  { short: '火锅之约', text: '开春一起吃热火锅，不见不散' },
  { short: '暴富顺遂', text: '新的一年顺风顺水，烦恼清零' },
  { short: '早睡安眠', text: '愿你睡个好觉，眼里总有光' },
  { short: '常来相聚', text: '谢谢这一年陪伴，今年也要常聚' },
];

export const COURTYARD_SKINS = [
  {
    id: 'scene_plum_courtyard',
    label: '朱檐雪梅院',
    image: '/miniprogram/assets/scenes/scene_plum_courtyard.jpg',
    skyTopHex: '#240D12',
    plaqueTopPct: 16.5,
  },
  {
    id: 'scene_warm_corridor',
    label: '宫墙暖灯廊',
    image: '/miniprogram/assets/scenes/scene_warm_corridor.jpg',
    skyTopHex: '#2D110F',
    plaqueTopPct: 16.5,
  },
];

export const LANTERN_ASSETS = [
  { id: 'lantern_lion', label: '醒狮小花灯', category: 'festive', blessing: '瑞狮纳福，岁岁安康', image: '/miniprogram/assets/lanterns/lantern_lion.png' },
  { id: 'lantern_sheep_2027', label: '丁未小羊灯', category: 'festive', blessing: '丁未羊年 · 喜气洋洋', image: '/miniprogram/assets/lanterns/lantern_sheep_2027.png' },
  { id: 'lantern_persimmon', label: '暖橘柿子灯', category: 'festive', blessing: '柿柿如意，好柿连连', image: '/miniprogram/assets/lanterns/lantern_persimmon.png' },
  { id: 'lantern_tanghulu', label: '冰糖葫芦灯', category: 'festive', blessing: '酸甜顺遂，红红火火', image: '/miniprogram/assets/lanterns/lantern_tanghulu.png' },
  { id: 'lantern_palace', label: '腊梅六角宫灯', category: 'festive', blessing: '灯火可亲，长乐未央', image: '/miniprogram/assets/lanterns/lantern_palace.png' },
  { id: 'lantern_double_fish', label: '双鱼莲花灯', category: 'festive', blessing: '连年有余，好事成双', image: '/miniprogram/assets/lanterns/lantern_double_fish.png' },
  { id: 'lantern_hotpot', label: '暖炉小火锅', category: 'vibe', blessing: '热气腾腾，开春约饭', image: '/miniprogram/assets/lanterns/lantern_hotpot.png' },
  { id: 'lantern_koi', label: '摸鱼锦鲤灯', category: 'vibe', blessing: '年年有余，好运连连', image: '/miniprogram/assets/lanterns/lantern_koi.png' },
  { id: 'lantern_teapot', label: '围炉青瓷茶', category: 'vibe', blessing: '围炉煮茶，慢品流年', image: '/miniprogram/assets/lanterns/lantern_teapot.png' },
  { id: 'lantern_ingot', label: '纸折金元宝', category: 'vibe', blessing: '财源广进，暴富暴美', image: '/miniprogram/assets/lanterns/lantern_ingot.png' },
  { id: 'lantern_moon', label: '早睡弯月灯', category: 'vibe', blessing: '好梦安眠，不再熬夜', image: '/miniprogram/assets/lanterns/lantern_moon.png' },
  { id: 'lantern_rabbit_moon', label: '玉兔抱月灯', category: 'vibe', blessing: '温柔相伴，好梦长明', image: '/miniprogram/assets/lanterns/lantern_rabbit_moon.png' },
  { id: 'lantern_diy', label: '素宣手绘灯', category: 'diy', blessing: '亲手落墨，独一无二', image: '/design/source/lanterns/lantern_diy.svg' },
];

/**
 * 精准避开月亮、匾额与底坞边缘的九宫檐拱挂灯坐标（100% 落在月洞门内景）
 * cordHeight: 上方丝绦挂绳视觉高度(px)，让灯笼自然垂挂于檐柱/月洞门弧线下方
 */
export const COURTYARD_SLOTS = [
  // C位焦点主灯（居中放大 + 暖金主光晕，第一盏或中心灯永远成为视觉焦距核心）
  { slotIndex: 0, x: 50, y: 52, cordH: 24, scale: 1.24, swayDelayMs: 0, isHero: true },
  // 四角拱翼次主灯（环抱中心对称分布）
  { slotIndex: 1, x: 22, y: 34, cordH: 18, scale: 0.90, swayDelayMs: 520, isHero: false },
  { slotIndex: 2, x: 78, y: 34, cordH: 18, scale: 0.90, swayDelayMs: 1080, isHero: false },
  { slotIndex: 3, x: 24, y: 72, cordH: 18, scale: 0.90, swayDelayMs: 360, isHero: false },
  { slotIndex: 4, x: 76, y: 72, cordH: 18, scale: 0.90, swayDelayMs: 920, isHero: false },
  // 环绕星伴小灯（78% 精致尺寸点缀四周，零拥挤零遮挡）
  { slotIndex: 5, x: 50, y: 34, cordH: 14, scale: 0.76, swayDelayMs: 700, isHero: false },
  { slotIndex: 6, x: 18, y: 54, cordH: 15, scale: 0.78, swayDelayMs: 1320, isHero: false },
  { slotIndex: 7, x: 82, y: 54, cordH: 15, scale: 0.78, swayDelayMs: 1580, isHero: false },
  { slotIndex: 8, x: 50, y: 76, cordH: 14, scale: 0.78, swayDelayMs: 1180, isHero: false },
];

export const VOUCHER_PRESETS = [
  { id: 'v_hotpot', shortTitle: '请吃热火锅', title: '开春请你吃一顿热火锅', note: '见面时轻点撕下票根兑现，不许推辞' },
  { id: 'v_tea', shortTitle: '喝第一杯春茶', title: '请你喝开春第一杯春茶', note: '晒着太阳慢慢聊完今年的新故事' },
  { id: 'v_movie', shortTitle: '看一场电影', title: '陪你看一场想看的电影', note: '爆米花与选片权全归你' },
  { id: 'v_forgive', shortTitle: '免生气特权', title: '免生气一次特权券', note: '亮出此券，立刻和好如初' },
  { id: 'v_walk', shortTitle: '晚风散步', title: '晚风散步倾听券', note: '随时喊我下楼走一圈，专门听你吐槽' },
];

export const FORTUNE_SLIPS = [
  { id: 'f1', rank: '上上签', numLabel: '第一签', title: '灯火可亲', poem: '旧岁千般风雪尽，\n今朝一院暖灯明。', goodFor: '宜约老友吃热火锅、宜给想念的人挂盏灯' },
  { id: 'f2', rank: '大吉签', numLabel: '第二签', title: '柿柿如意', poem: '好柿压枝春意早，\n所念之人皆在旁。', goodFor: '宜把心里话写进灯签、宜早睡半小时' },
  { id: 'f3', rank: '上吉签', numLabel: '第四签', title: '喜气洋洋', poem: '丁未新春添福运，\n眉间无事挂心头。', goodFor: '宜亲手画一盏素灯、宜买一杯热奶茶' },
  { id: 'f4', rank: '上上签', numLabel: '第七签', title: '围炉相逢', poem: '山海虽远有回响，\n灯签拆处见真情。', goodFor: '宜建一方小群共创灯院、宜晒冬日太阳' },
  { id: 'f5', rank: '吉签', numLabel: '第九签', title: '长乐未央', poem: '清茶半盏听新雨，\n万事从容慢慢来。', goodFor: '宜兑现一张约定卡、宜放下焦虑' },
  { id: 'f6', rank: '大吉签', numLabel: '第十二签', title: '年年有余', poem: '锦鲤跃波生瑞气，\n钱包鼓鼓梦香甜。', goodFor: '宜发给闺蜜/室友讨盏锦鲤灯' },
];

export const CROSS_FESTIVAL_CATALOG = [
  { themeId: 'lantern_courtyard_2027', seasonTag: '2027 春节·元宵', title: '一院暖灯', subtitle: '共点十二纸灯，除夕夜拆灯签', statusText: '当前进行中', active: true },
  { themeId: 'valentine_postbox_2027', seasonTag: '2027 情人节', title: '双人复古信箱', subtitle: '手绘邮票明信片与火漆约定', statusText: '02.14 开放', active: false },
  { themeId: 'mid_autumn_sky_2027', seasonTag: '2027 中秋', title: '月夜孔明灯', subtitle: '向远方放飞一盏写满牵挂的灯', statusText: '筹备中', active: false },
];

export const DEMO_PREVIEW_LANTERNS = [
  { id: 'demo_0', pageIndex: 0, slotIndex: 0, lanternId: 'lantern_hotpot', lanternLabel: '暖炉小火锅', lanternImage: '/miniprogram/assets/lanterns/lantern_hotpot.png', senderDisplay: '林小北', isAnonymous: false, hasVoucher: true, isLocked: true, message: null, voucher: null, createdAt: 0 },
  { id: 'demo_1', pageIndex: 0, slotIndex: 1, lanternId: 'lantern_lion', lanternLabel: '醒狮小花灯', lanternImage: '/miniprogram/assets/lanterns/lantern_lion.png', senderDisplay: '阿北', isAnonymous: false, hasVoucher: false, isLocked: true, message: null, voucher: null, createdAt: 0 },
  { id: 'demo_2', pageIndex: 0, slotIndex: 2, lanternId: 'lantern_sheep_2027', lanternLabel: '丁未小羊灯', lanternImage: '/miniprogram/assets/lanterns/lantern_sheep_2027.png', senderDisplay: '小橘', isAnonymous: false, hasVoucher: false, isLocked: true, message: null, voucher: null, createdAt: 0 },
  { id: 'demo_3', pageIndex: 0, slotIndex: 3, lanternId: 'lantern_tanghulu', lanternLabel: '冰糖葫芦灯', lanternImage: '/miniprogram/assets/lanterns/lantern_tanghulu.png', senderDisplay: '七七', isAnonymous: false, hasVoucher: false, isLocked: true, message: null, voucher: null, createdAt: 0 },
  { id: 'demo_4', pageIndex: 0, slotIndex: 4, lanternId: 'lantern_teapot', lanternLabel: '围炉青瓷茶', lanternImage: '/miniprogram/assets/lanterns/lantern_teapot.png', senderDisplay: '某位老友', isAnonymous: true, hasVoucher: false, isLocked: true, message: null, voucher: null, createdAt: 0 },
];

export function formatCountdownText(revealAt, nowMs = Date.now()) {
  const diff = revealAt - nowMs;
  if (diff <= 0) return '祝福已解封';
  const days = Math.floor(diff / (24 * 3600 * 1000));
  if (days >= 1) return `除夕拆开 · ${days}天`;
  const hours = Math.floor(diff / (3600 * 1000));
  const mins = Math.max(1, Math.floor((diff % (3600 * 1000)) / (60 * 1000)));
  return `除夕拆开 · ${hours}时${mins}分`;
}

export function formatUnlockDateLabel(revealAt) {
  const d = new Date(revealAt);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  if (y <= 2026 && m === '01' && day === '01') return '随时可拆';
  return `${y}.${m}.${day} ${hh}:${mm}`;
}

export function getSkinById(id) {
  return COURTYARD_SKINS.find((s) => s.id === id) || COURTYARD_SKINS[0];
}

export function getLanternById(id) {
  return LANTERN_ASSETS.find((l) => l.id === id) || LANTERN_ASSETS[0];
}

function randomToken(prefix) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789abcdefghijkmnopqrstuvwxyz';
  let out = '';
  for (let i = 0; i < 12; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return `${prefix}_${out}`;
}

function buildSeedContributions(sceneId) {
  const now = Date.now();
  return [
    {
      id: 'seed_c1', sceneId, pageIndex: 0, slotIndex: 1,
      lanternId: 'lantern_lion', lanternLabel: '醒狮小花灯', lanternImage: '/miniprogram/assets/lanterns/lantern_lion.png',
      authorId: 'friend_abei', senderName: '阿北', isAnonymous: false,
      message: '新的一年像小醒狮一样神气！之前说好春天去爬山看樱花，这次可不许放鸽子啦。',
      idempotencyKey: `seed_1_${sceneId}`, moderationStatus: 'approved', createdAt: now - 3600 * 1000 * 14,
    },
    {
      id: 'seed_c2', sceneId, pageIndex: 0, slotIndex: 2,
      lanternId: 'lantern_sheep_2027', lanternLabel: '丁未小羊灯', lanternImage: '/miniprogram/assets/lanterns/lantern_sheep_2027.png',
      authorId: 'friend_xiaoju', senderName: '小橘', isAnonymous: false,
      message: '送你一只 2027 限定卷毛小羊灯！愿你每天都能睡到自然醒，好事一件接一件来敲门。',
      idempotencyKey: `seed_2_${sceneId}`, moderationStatus: 'approved', createdAt: now - 3600 * 1000 * 10,
    },
    {
      id: 'seed_c3', sceneId, pageIndex: 0, slotIndex: 0,
      lanternId: 'lantern_hotpot', lanternLabel: '暖炉小火锅', lanternImage: '/miniprogram/assets/lanterns/lantern_hotpot.png',
      authorId: 'friend_lin', senderName: '林小北', isAnonymous: false,
      message: '谢谢你这一年总在加班后陪我散步，把烦心事都聊成笑话。2027 也要继续好好吃饭，开春第一顿小火锅我请客！',
      voucher: { id: 'vch_hotpot', title: '开春请你吃一顿热火锅', note: '见面时轻点撕下票根兑现，不许推辞', status: 'active' },
      idempotencyKey: `seed_3_${sceneId}`, moderationStatus: 'approved', createdAt: now - 3600 * 1000 * 6,
    },
    {
      id: 'seed_c4', sceneId, pageIndex: 0, slotIndex: 3,
      lanternId: 'lantern_tanghulu', lanternLabel: '冰糖葫芦灯', lanternImage: '/miniprogram/assets/lanterns/lantern_tanghulu.png',
      authorId: 'friend_qiqi', senderName: '七七', isAnonymous: false,
      message: '愿你 2027 甜甜蜜蜜、红红火火，每次难过的时候都刚好有人递来一颗糖。',
      voucher: { id: 'vch_tea', title: '请你喝开春第一杯春茶', note: '晒着太阳慢慢聊完今年的新故事', status: 'active' },
      idempotencyKey: `seed_4_${sceneId}`, moderationStatus: 'approved', createdAt: now - 3600 * 1000 * 3,
    },
    {
      id: 'seed_c5', sceneId, pageIndex: 0, slotIndex: 4,
      lanternId: 'lantern_teapot', lanternLabel: '围炉青瓷茶', lanternImage: '/miniprogram/assets/lanterns/lantern_teapot.png',
      authorId: 'friend_secret', senderName: '某位老友', isAnonymous: true,
      message: '虽然平时不常发消息，但每次刷到你开心都会跟着笑。新年平安喜乐，万事胜意。',
      idempotencyKey: `seed_5_${sceneId}`, moderationStatus: 'approved', createdAt: now - 3600 * 1000,
    },
  ];
}

export class SandboxRepository {
  constructor() {
    this.state = this.load();
  }

  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore
    }
    return {
      currentOwnerId: 'local_owner_001',
      mySceneId: null,
      scenes: {},
      contributions: [],
      preferences: {
        enableFireworks: true,
        reduceMotion: false,
        enableHaptics: true,
        mockViewerRole: 'owner',
        mockForceUnlocked: false,
        mockVisitorInviteToken: '',
      },
      drawnFortuneId: null,
    };
  }

  save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch {
      // ignore quota
    }
  }

  getMySceneId() {
    return this.state.mySceneId;
  }

  getAllMyScenes() {
    return Object.values(this.state.scenes)
      .filter((s) => s.ownerId === this.state.currentOwnerId)
      .sort((a, b) => b.createdAt - a.createdAt)
      .map((s) => ({
        ...s,
        count: this.state.contributions.filter((c) => c.sceneId === s.id && !c.deleted).length,
      }));
  }

  switchMyScene(sceneId) {
    if (!this.state.scenes[sceneId]) return false;
    this.state.mySceneId = sceneId;
    this.save();
    return true;
  }

  createScene({ title, plaque, skinId, mode = 'personal', revealAt = DEFAULT_REVEAL_AT_MS, allowAnonymous = true, withStarterDemo = true }) {
    const id = randomToken('scene');
    const record = {
      id,
      themeId: SPRING_LANTERN_THEME_ID,
      mode,
      ownerId: this.state.currentOwnerId,
      title: (title || '').trim().slice(0, 14) || '我的新春灯院',
      plaque: plaque || '灯火可亲',
      skinId: skinId || 'scene_plum_courtyard',
      revealAt,
      timezone: 'Asia/Shanghai',
      allowAnonymous,
      inviteToken: randomToken('inv'),
      inviteRevokedCount: 0,
      createdAt: Date.now(),
    };
    this.state.scenes[id] = record;
    this.state.mySceneId = id;
    if (withStarterDemo) {
      this.state.contributions.push(...buildSeedContributions(id));
    }
    this.save();
    return record;
  }

  updateSceneSettings(sceneId, patch) {
    const s = this.state.scenes[sceneId];
    if (!s) throw new Error('未找到对应小院');
    this.state.scenes[sceneId] = { ...s, ...patch };
    this.save();
    return this.state.scenes[sceneId];
  }

  revokeInviteToken(sceneId) {
    const s = this.state.scenes[sceneId];
    if (!s) throw new Error('未找到对应小院');
    s.inviteToken = randomToken('inv');
    s.inviteRevokedCount += 1;
    this.save();
    return s;
  }

  validateInvite(sceneId, token) {
    const s = this.state.scenes[sceneId];
    return Boolean(s && s.inviteToken === token);
  }

  updatePreferences(patch) {
    this.state.preferences = { ...this.state.preferences, ...patch };
    this.save();
    return this.state.preferences;
  }

  getSceneView(sceneId, viewerRole = this.state.preferences.mockViewerRole, inviteToken = '') {
    const scene = this.state.scenes[sceneId];
    if (!scene) return null;
    if (viewerRole === 'visitor' && this.state.preferences.mockVisitorInviteToken && scene.inviteToken !== this.state.preferences.mockVisitorInviteToken) {
      return { inviteRevoked: true };
    }
    if (viewerRole === 'visitor' && inviteToken && scene.inviteToken !== inviteToken) {
      return { inviteRevoked: true };
    }
    const timeReached = Date.now() >= scene.revealAt || this.state.preferences.mockForceUnlocked;
    const canReadBody = timeReached && (viewerRole === 'owner' || scene.mode === 'group');
    const active = this.state.contributions.filter((c) => c.sceneId === sceneId && !c.deleted);
    const maxPage = active.reduce((m, c) => Math.max(m, c.pageIndex), 0);
    const lastPageCount = active.filter((c) => c.pageIndex === maxPage).length;
    const totalPages = lastPageCount >= COURTYARD_SLOTS.length ? maxPage + 2 : maxPage + 1;

    return {
      inviteRevoked: false,
      scene: { ...scene },
      viewerRole,
      isUnlocked: timeReached,
      count: active.length,
      totalPages,
      contributions: active.map((c) => ({
        id: c.id,
        pageIndex: c.pageIndex,
        slotIndex: c.slotIndex,
        lanternId: c.lanternId,
        lanternLabel: c.lanternLabel,
        lanternImage: c.lanternImage,
        customDrawingPath: c.customDrawingPath,
        senderDisplay: c.isAnonymous ? '神秘点灯人' : c.senderName,
        isAnonymous: c.isAnonymous,
        isOwnVisitorItem: c.authorId === 'visitor_sim',
        hasVoucher: Boolean(c.voucher),
        isLocked: !canReadBody,
        isUnsealed: Boolean(c.opened),
        message: canReadBody ? c.message : null,
        voucher: canReadBody && c.voucher ? { ...c.voucher } : null,
        createdAt: c.createdAt,
      })),
    };
  }

  addContribution({ sceneId, lanternId, message, senderName, isAnonymous, preferredPageIndex = 0, preferredSlotIndex = -1, customDrawingPath = '', voucher = null, idempotencyKey, authorTag = 'visitor_sim' }) {
    const scene = this.state.scenes[sceneId];
    if (!scene) return { ok: false, error: '小院不存在或已收起' };

    const dup = this.state.contributions.find((c) => c.sceneId === sceneId && c.idempotencyKey === idempotencyKey);
    if (dup) return { ok: true, data: dup };

    const cleanMsg = (message || '').trim();
    if (!cleanMsg) return { ok: false, error: '先写一句心里话再点灯吧' };
    if (BLOCKED_KEYWORDS.some((kw) => cleanMsg.includes(kw))) {
      return { ok: false, error: '内容未通过安全检测，请调整措辞' };
    }

    const active = this.state.contributions.filter((c) => c.sceneId === sceneId && !c.deleted);
    const occ = new Set(active.map((c) => `${c.pageIndex}:${c.slotIndex}`));
    let p = Math.max(0, preferredPageIndex);
    let s = preferredSlotIndex;

    if (s < 0 || s >= COURTYARD_SLOTS.length || occ.has(`${p}:${s}`)) {
      s = -1;
      for (let i = 0; i < COURTYARD_SLOTS.length; i++) {
        if (!occ.has(`${p}:${i}`)) { s = i; break; }
      }
      if (s === -1) {
        let searchP = 0;
        while (s === -1) {
          for (let i = 0; i < COURTYARD_SLOTS.length; i++) {
            if (!occ.has(`${searchP}:${i}`)) { p = searchP; s = i; break; }
          }
          searchP += 1;
        }
      }
    }

    const asset = getLanternById(lanternId);
    const isAnon = scene.allowAnonymous ? Boolean(isAnonymous) : false;
    const item = {
      id: randomToken('lamp'),
      sceneId,
      pageIndex: p,
      slotIndex: s,
      lanternId: asset.id,
      lanternLabel: asset.label,
      lanternImage: asset.image,
      customDrawingPath: customDrawingPath || '',
      authorId: authorTag,
      senderName: isAnon ? '神秘点灯人' : ((senderName || '').trim().slice(0, 12) || '一位好友'),
      isAnonymous: isAnon,
      message: cleanMsg,
      voucher: voucher ? { id: randomToken('vch'), title: voucher.title, note: voucher.note, status: 'active' } : undefined,
      idempotencyKey,
      createdAt: Date.now(),
    };
    this.state.contributions.push(item);
    this.save();
    return { ok: true, data: item };
  }

  redeemVoucher(sceneId, contributionId) {
    const scene = this.state.scenes[sceneId];
    if (!scene) return { ok: false, error: '小院不存在' };
    const unlocked = Date.now() >= scene.revealAt || this.state.preferences.mockForceUnlocked;
    if (!unlocked) return { ok: false, error: '未到拆封时刻' };
    const target = this.state.contributions.find((c) => c.sceneId === sceneId && c.id === contributionId && !c.deleted);
    if (!target || !target.voucher) return { ok: false, error: '未找到约定卡' };
    if (target.voucher.status === 'redeemed') return { ok: false, error: '已兑现' };
    target.voucher.status = 'redeemed';
    this.save();
    return { ok: true };
  }

  deleteContribution(sceneId, contributionId) {
    const target = this.state.contributions.find((c) => c.sceneId === sceneId && c.id === contributionId);
    if (!target) return false;
    target.deleted = true;
    this.save();
    return true;
  }

  markContributionOpened(sceneId, contributionId) {
    const target = this.state.contributions.find((c) => c.sceneId === sceneId && c.id === contributionId && !c.deleted);
    if (!target) return false;
    target.opened = true;
    this.save();
    return true;
  }

  clearContributions(sceneId) {
    this.state.contributions.forEach((c) => {
      if (c.sceneId === sceneId) c.deleted = true;
    });
    this.save();
    return true;
  }

  bulkFillLanterns(sceneId, count = 9) {
    const names = ['阿南', '林鹿', '周周', '顾言', '念念', '子昂', '温温', '木子', '晚晴', '云深', '青禾', '小满', '知夏', '听风', '安安'];
    const msgs = [
      '新岁安康，万事顺意！',
      '愿所有奔赴都有回响。',
      '记得按时吃饭，少熬夜哦！',
      '开春一起去晒太阳喝春茶吧。',
      '愿你自由热烈，眼里永远有光。',
    ];
    for (let i = 0; i < count; i++) {
      const asset = LANTERN_ASSETS[i % (LANTERN_ASSETS.length - 1)];
      this.addContribution({
        sceneId,
        lanternId: asset.id,
        message: msgs[i % msgs.length],
        senderName: names[i % names.length],
        isAnonymous: false,
        idempotencyKey: `bulk_${sceneId}_${Date.now()}_${i}`,
      });
    }
  }

  resetAll() {
    localStorage.removeItem(STORAGE_KEY);
    this.state = this.load();
  }
}
