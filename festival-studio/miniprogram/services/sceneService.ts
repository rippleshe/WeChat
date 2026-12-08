import type {
  HeartfeltVoucher,
  PublicContributionView,
  SceneMode,
  SceneRecord,
  SceneViewResponse,
  StoredContribution,
  TemplateType,
  UserPreferences,
  ViewerRole,
  WorkSummary,
} from '../types/domain';
import {
  computeAtmosphere,
  COURTYARD_SLOTS,
  DEFAULT_REVEAL_AT_MS,
  getLanternById,
  SPRING_LANTERN_THEME_ID,
} from '../themes/lantern-2027';
import { getTemplateMeta, getThemeById } from '../themes/registry';

export interface KeyValueStorage {
  get<T>(key: string): T | null;
  set<T>(key: string, value: T): void;
  remove(key: string): void;
}

const STORAGE_KEY_STATE = 'festival_studio_v2_state';
const BLOCKED_KEYWORDS = ['违禁测试词', '暴力广告', '赌博链接'];

interface PersistedState {
  currentOwnerId: string;
  mySceneId: string | null;
  scenes: Record<string, SceneRecord>;
  contributions: StoredContribution[];
  preferences: UserPreferences;
  drawnFortuneId: string | null;
}

function makeDefaultPreferences(): UserPreferences {
  return {
    enableFireworks: true,
    reduceMotion: false,
    enableSound: false,
    enableHaptics: true,
    mockViewerRole: 'owner',
    mockForceUnlocked: false,
  };
}

function randomToken(prefix: string): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789abcdefghijkmnopqrstuvwxyz';
  let out = '';
  for (let i = 0; i < 14; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return `${prefix}_${out}`;
}

export function createWxStorage(): KeyValueStorage {
  return {
    get<T>(key: string): T | null {
      try {
        const raw = wx.getStorageSync(key);
        return raw ? (raw as T) : null;
      } catch {
        return null;
      }
    },
    set<T>(key: string, value: T): void {
      try {
        wx.setStorageSync(key, value);
      } catch (err) {
        console.warn('[storage] write failed', err);
      }
    },
    remove(key: string): void {
      try {
        wx.removeStorageSync(key);
      } catch {
        // ignore
      }
    },
  };
}

export function createMemoryStorage(): KeyValueStorage {
  const map = new Map<string, unknown>();
  return {
    get<T>(key: string): T | null {
      return map.has(key) ? (JSON.parse(JSON.stringify(map.get(key))) as T) : null;
    },
    set<T>(key: string, value: T): void {
      map.set(key, JSON.parse(JSON.stringify(value)));
    },
    remove(key: string): void {
      map.delete(key);
    },
  };
}

function normalizeSceneRecord(raw: Partial<SceneRecord> & { id: string }): SceneRecord {
  const templateType: TemplateType = raw.templateType || 'ornament_stage';
  const themeId = raw.themeId || SPRING_LANTERN_THEME_ID;
  const skinId = raw.skinId || raw.styleVariant || 'scene_plum_courtyard';
  const revealAt = typeof raw.revealAt === 'number' ? raw.revealAt : DEFAULT_REVEAL_AT_MS;
  const timezone = raw.timezone || 'Asia/Shanghai';
  return {
    id: raw.id,
    themeId,
    templateType,
    styleVariant: raw.styleVariant || skinId,
    mode: raw.mode || 'personal',
    ownerId: raw.ownerId || 'local_owner_001',
    title: raw.title || '我的岁时小院',
    plaque: raw.plaque || '灯火可亲',
    skinId,
    revealAt,
    unlockRule: raw.unlockRule || {
      type: revealAt <= Date.parse('2026-06-01T00:00:00+08:00') ? 'immediate' : 'timestamp',
      unlockAt: revealAt,
      timezone,
    },
    timezone,
    allowAnonymous: raw.allowAnonymous !== false,
    inviteToken: raw.inviteToken || randomToken('inv'),
    inviteRevokedCount: raw.inviteRevokedCount || 0,
    createdAt: raw.createdAt || Date.now(),
  };
}

function buildSeedContributions(sceneId: string, templateType: TemplateType = 'ornament_stage'): StoredContribution[] {
  const now = Date.now();
  if (templateType === 'time_capsule') {
    return [
      {
        id: `${sceneId}_cap_1`,
        sceneId,
        pageIndex: 0,
        slotIndex: 0,
        lanternId: 'lantern_moon',
        lanternLabel: '星夜信笺',
        lanternImage: '/assets/lanterns/lantern_moon.png',
        authorId: 'friend_lin',
        senderName: '林溪',
        isAnonymous: false,
        message: '写给一年后的你：愿那时你已经搬进了有阳光飘窗的新房间，还是那个热爱生活、眼里有光的人。',
        idempotencyKey: `${sceneId}_seed_cap_1`,
        moderationStatus: 'approved',
        createdAt: now - 3600 * 1000 * 18,
      },
      {
        id: `${sceneId}_cap_2`,
        sceneId,
        pageIndex: 0,
        slotIndex: 1,
        lanternId: 'lantern_teapot',
        lanternLabel: '青瓷茶笺',
        lanternImage: '/assets/lanterns/lantern_teapot.png',
        authorId: 'friend_abei',
        senderName: '阿北',
        isAnonymous: false,
        message: '等这枚胶囊启封的时候，不管我们在哪座城市，记得立刻约一顿热腾腾的火锅！',
        voucher: {
          id: `vch_${sceneId}_cap2`,
          title: '开春请你吃一顿热火锅',
          note: '胶囊启封后见面撕票兑现',
          status: 'active',
        },
        idempotencyKey: `${sceneId}_seed_cap_2`,
        moderationStatus: 'approved',
        createdAt: now - 3600 * 1000 * 6,
      },
    ];
  }
  if (templateType === 'greeting_card') {
    return [
      {
        id: `${sceneId}_card_1`,
        sceneId,
        pageIndex: 0,
        slotIndex: 0,
        lanternId: 'lantern_palace',
        lanternLabel: '腊梅邮票',
        lanternImage: '/assets/lanterns/lantern_palace.png',
        authorId: 'friend_xiaoju',
        senderName: '小橘',
        isAnonymous: false,
        message: '展信佳。愿这封带古金内衬的小信笺，替我把所有的平安顺遂与温柔偏爱都寄到你手边。',
        voucher: {
          id: `vch_${sceneId}_card1`,
          title: '请你喝开春第一杯春茶',
          note: '晒着太阳慢慢聊完今年的新故事',
          status: 'active',
        },
        idempotencyKey: `${sceneId}_seed_card_1`,
        moderationStatus: 'approved',
        createdAt: now - 3600 * 1000 * 4,
      },
    ];
  }
  if (templateType === 'co_memory_book') {
    return [
      {
        id: `${sceneId}_book_1`,
        sceneId,
        pageIndex: 0,
        slotIndex: 0,
        lanternId: 'lantern_persimmon',
        lanternLabel: '柿柿如意章',
        lanternImage: '/assets/lanterns/lantern_persimmon.png',
        authorId: 'friend_qiqi',
        senderName: '七七',
        isAnonymous: false,
        message: '谢谢我们这一年一起熬夜、一起大笑、一起把平淡日子过得发光！以后不管走多远都要常聚。',
        idempotencyKey: `${sceneId}_seed_book_1`,
        moderationStatus: 'approved',
        createdAt: now - 3600 * 1000 * 12,
      },
      {
        id: `${sceneId}_book_2`,
        sceneId,
        pageIndex: 0,
        slotIndex: 1,
        lanternId: 'lantern_hotpot',
        lanternLabel: '围炉夜话章',
        lanternImage: '/assets/lanterns/lantern_hotpot.png',
        authorId: 'friend_abei',
        senderName: '阿北',
        isAnonymous: false,
        message: '翻到这一页的时候，希望你嘴角有笑意。下一程山海，我们顶峰相见！',
        voucher: {
          id: `vch_${sceneId}_book2`,
          title: '说走就走短途游券',
          note: '挑一个晴朗周末，去城外看山看海',
          status: 'active',
        },
        idempotencyKey: `${sceneId}_seed_book_2`,
        moderationStatus: 'approved',
        createdAt: now - 3600 * 1000 * 5,
      },
      {
        id: `${sceneId}_book_3`,
        sceneId,
        pageIndex: 0,
        slotIndex: 2,
        lanternId: 'lantern_rabbit_moon',
        lanternLabel: '玉兔好梦章',
        lanternImage: '/assets/lanterns/lantern_rabbit_moon.png',
        authorId: 'friend_secret',
        senderName: '匿名同窗',
        isAnonymous: true,
        message: '能和大家在同一段青春里同行，是今年最幸运的事。',
        idempotencyKey: `${sceneId}_seed_book_3`,
        moderationStatus: 'approved',
        createdAt: now - 3600 * 1000 * 2,
      },
    ];
  }
  return [
    {
      id: `${sceneId}_c1`,
      sceneId,
      pageIndex: 0,
      slotIndex: 0,
      lanternId: 'lantern_lion',
      lanternLabel: '醒狮小花灯',
      lanternImage: '/assets/lanterns/lantern_lion.png',
      authorId: 'friend_abei',
      senderName: '阿北',
      isAnonymous: false,
      message: '新的一年像小醒狮一样神气！之前说好春天去爬山看樱花，这次可不许放鸽子啦。',
      idempotencyKey: `${sceneId}_seed_1`,
      moderationStatus: 'approved',
      createdAt: now - 3600 * 1000 * 14,
    },
    {
      id: `${sceneId}_c2`,
      sceneId,
      pageIndex: 0,
      slotIndex: 1,
      lanternId: 'lantern_sheep_2027',
      lanternLabel: '丁未小羊灯',
      lanternImage: '/assets/lanterns/lantern_sheep_2027.png',
      authorId: 'friend_xiaoju',
      senderName: '小橘',
      isAnonymous: false,
      message: '送你一只 2027 限定卷毛小羊灯！愿你每天都能睡到自然醒，好事一件接一件来敲门。',
      idempotencyKey: `${sceneId}_seed_2`,
      moderationStatus: 'approved',
      createdAt: now - 3600 * 1000 * 10,
    },
    {
      id: `${sceneId}_c3`,
      sceneId,
      pageIndex: 0,
      slotIndex: 3,
      lanternId: 'lantern_hotpot',
      lanternLabel: '暖炉小火锅',
      lanternImage: '/assets/lanterns/lantern_hotpot.png',
      authorId: 'friend_lin',
      senderName: '林小北',
      isAnonymous: false,
      message: '谢谢你这一年总在加班后陪我散步，把烦心事都聊成笑话。2027 也要继续好好吃饭，开春第一顿小火锅我请客！',
      voucher: {
        id: `voucher_${sceneId}_hotpot`,
        title: '开春请你吃一顿热火锅',
        note: '见面时轻点撕下票根兑现，不许推辞',
        status: 'active',
      },
      idempotencyKey: `${sceneId}_seed_3`,
      moderationStatus: 'approved',
      createdAt: now - 3600 * 1000 * 6,
    },
    {
      id: `${sceneId}_c4`,
      sceneId,
      pageIndex: 0,
      slotIndex: 4,
      lanternId: 'lantern_tanghulu',
      lanternLabel: '冰糖葫芦灯',
      lanternImage: '/assets/lanterns/lantern_tanghulu.png',
      authorId: 'friend_qiqi',
      senderName: '七七',
      isAnonymous: false,
      message: '愿你 2027 甜甜蜜蜜、红红火火，每次难过的时候都刚好有人递来一颗糖。',
      voucher: {
        id: `voucher_${sceneId}_tea`,
        title: '请你喝开春第一杯春茶',
        note: '晒着太阳慢慢聊完今年的新故事',
        status: 'active',
      },
      idempotencyKey: `${sceneId}_seed_4`,
      moderationStatus: 'approved',
      createdAt: now - 3600 * 1000 * 3,
    },
    {
      id: `${sceneId}_c5`,
      sceneId,
      pageIndex: 0,
      slotIndex: 6,
      lanternId: 'lantern_teapot',
      lanternLabel: '围炉青瓷茶',
      lanternImage: '/assets/lanterns/lantern_teapot.png',
      authorId: 'friend_secret',
      senderName: '某位老友',
      isAnonymous: true,
      message: '虽然平时不常发消息，但每次刷到你开心都会跟着笑。新年平安喜乐，万事胜意。',
      idempotencyKey: `${sceneId}_seed_5`,
      moderationStatus: 'approved',
      createdAt: now - 3600 * 1000,
    },
  ];
}

export class LocalSceneService {
  private storage: KeyValueStorage;

  constructor(storage: KeyValueStorage) {
    this.storage = storage;
  }

  private loadState(): PersistedState {
    const existing = this.storage.get<PersistedState>(STORAGE_KEY_STATE);
    if (existing) {
      // 无缝迁移旧版单主题本地缓存，零白屏、零数据丢失
      const migratedScenes: Record<string, SceneRecord> = {};
      for (const [sid, raw] of Object.entries(existing.scenes || {})) {
        migratedScenes[sid] = normalizeSceneRecord({ ...raw, id: raw.id || sid });
      }
      existing.scenes = migratedScenes;
      return existing;
    }

    const initial: PersistedState = {
      currentOwnerId: 'local_owner_001',
      mySceneId: null,
      scenes: {},
      contributions: [],
      preferences: makeDefaultPreferences(),
      drawnFortuneId: null,
    };
    this.storage.set(STORAGE_KEY_STATE, initial);
    return initial;
  }

  private saveState(state: PersistedState): void {
    this.storage.set(STORAGE_KEY_STATE, state);
  }

  getPreferences(): UserPreferences {
    return this.loadState().preferences;
  }

  updatePreferences(patch: Partial<UserPreferences>): UserPreferences {
    const state = this.loadState();
    state.preferences = { ...state.preferences, ...patch };
    this.saveState(state);
    return state.preferences;
  }

  getMySceneId(): string | null {
    return this.loadState().mySceneId;
  }

  setMySceneId(sceneId: string): void {
    const state = this.loadState();
    if (state.scenes[sceneId]) {
      state.mySceneId = sceneId;
      this.saveState(state);
    }
  }

  listMyWorks(nowMs: number = Date.now()): WorkSummary[] {
    const state = this.loadState();
    const list = Object.values(state.scenes)
      .filter((s) => s.ownerId === state.currentOwnerId)
      .sort((a, b) => b.createdAt - a.createdAt);
    return list.map((scene) => {
      const count = state.contributions.filter(
        (c) => c.sceneId === scene.id && !c.deleted && c.moderationStatus === 'approved'
      ).length;
      const isUnlocked = nowMs >= scene.revealAt || state.preferences.mockForceUnlocked;
      return { scene, contributionCount: count, isUnlocked };
    });
  }

  /** 创建多模板互动作品（支持 4 大模板 + 任意主题皮肤） */
  createScene(params: {
    title: string;
    plaque: string;
    skinId: string;
    mode: SceneMode;
    revealAt: number;
    themeId?: string;
    templateType?: TemplateType;
    styleVariant?: string;
    allowAnonymous?: boolean;
    withStarterDemo?: boolean;
  }): SceneRecord {
    const state = this.loadState();
    const id = randomToken('work');
    const templateType: TemplateType = params.templateType || 'ornament_stage';
    const tpl = getTemplateMeta(templateType);
    const themeId = params.themeId || tpl.defaultThemeId;
    const theme = getThemeById(themeId);
    const styleVariant = params.styleVariant || params.skinId || (theme.variants[0]?.id || 'scene_plum_courtyard');
    const revealAt = typeof params.revealAt === 'number' ? params.revealAt : DEFAULT_REVEAL_AT_MS;
    const record: SceneRecord = {
      id,
      themeId,
      templateType,
      styleVariant,
      mode: params.mode,
      ownerId: state.currentOwnerId,
      title: params.title.trim() || `我的${theme.title}`,
      plaque: params.plaque || theme.defaultPlaque,
      skinId: styleVariant,
      revealAt,
      unlockRule: {
        type: revealAt <= Date.parse('2026-06-01T00:00:00+08:00') ? 'immediate' : 'timestamp',
        unlockAt: revealAt,
        timezone: 'Asia/Shanghai',
      },
      timezone: 'Asia/Shanghai',
      allowAnonymous: params.allowAnonymous ?? true,
      inviteToken: randomToken('inv'),
      inviteRevokedCount: 0,
      createdAt: Date.now(),
    };
    state.scenes[id] = record;
    state.mySceneId = id;

    if (params.withStarterDemo) {
      state.contributions.push(...buildSeedContributions(id, templateType));
    }
    this.saveState(state);
    return record;
  }

  updateSceneSettings(
    sceneId: string,
    patch: Partial<Pick<SceneRecord, 'title' | 'plaque' | 'skinId' | 'styleVariant' | 'mode' | 'revealAt' | 'allowAnonymous'>>
  ): SceneRecord {
    const state = this.loadState();
    const scene = state.scenes[sceneId];
    if (!scene) throw new Error('未找到对应灯院');
    state.scenes[sceneId] = { ...scene, ...patch };
    this.saveState(state);
    return state.scenes[sceneId];
  }

  revokeInviteToken(sceneId: string): SceneRecord {
    const state = this.loadState();
    const scene = state.scenes[sceneId];
    if (!scene) throw new Error('未找到对应灯院');
    scene.inviteToken = randomToken('inv');
    scene.inviteRevokedCount += 1;
    this.saveState(state);
    return scene;
  }

  validateInvite(sceneId: string, inviteToken: string): boolean {
    const state = this.loadState();
    const scene = state.scenes[sceneId];
    return Boolean(scene && scene.inviteToken === inviteToken);
  }

  /**
   * 服务端语义安全视图：
   * - 未到 revealAt（且未开启本地 mockForceUnlocked）时，严禁返回 message 与 voucher 正文；
   * - 访客视角在个人模式下严禁读取他人私信正文（群共创模式解锁后可共读）。
   */
  getSceneView(
    sceneId: string,
    viewerRole: ViewerRole,
    nowMs: number = Date.now()
  ): SceneViewResponse {
    const state = this.loadState();
    const scene = state.scenes[sceneId];
    if (!scene) throw new Error('未找到该灯院或已被主人收起');

    const timeReached = nowMs >= scene.revealAt || state.preferences.mockForceUnlocked;
    const canReadBody = timeReached && (viewerRole === 'owner' || scene.mode === 'group');

    const active = state.contributions.filter(
      (c) => c.sceneId === sceneId && !c.deleted && c.moderationStatus === 'approved'
    );

    const maxPage = active.reduce((m, c) => Math.max(m, c.pageIndex), 0);
    const currentLastPageCount = active.filter((c) => c.pageIndex === maxPage).length;
    const totalPages = currentLastPageCount >= COURTYARD_SLOTS.length ? maxPage + 2 : maxPage + 1;

    const contributions: PublicContributionView[] = active.map((c) => ({
      id: c.id,
      pageIndex: c.pageIndex,
      slotIndex: c.slotIndex,
      lanternId: c.lanternId,
      lanternLabel: c.lanternLabel,
      lanternImage: c.lanternImage,
      customDrawingPath: c.customDrawingPath,
      senderDisplay: c.isAnonymous ? '神秘点灯人' : c.senderName,
      isAnonymous: c.isAnonymous,
      hasVoucher: Boolean(c.voucher),
      isLocked: !canReadBody,
      message: canReadBody ? c.message : null,
      voucher: canReadBody && c.voucher ? { ...c.voucher } : null,
      createdAt: c.createdAt,
    }));

    return {
      scene: { ...scene },
      isUnlocked: timeReached,
      atmosphere: computeAtmosphere(active.length),
      totalPages,
      contributions,
    };
  }

  /**
   * 挂上一盏灯（含幂等去重、内容安全检查、防槽位冲突自动分配）
   */
  addContribution(params: {
    sceneId: string;
    lanternId: string;
    message: string;
    senderName: string;
    isAnonymous: boolean;
    preferredPageIndex?: number;
    preferredSlotIndex?: number;
    customDrawingPath?: string;
    voucher?: { title: string; note: string } | null;
    idempotencyKey: string;
  }): { ok: boolean; error?: string; contribution?: StoredContribution } {
    const state = this.loadState();
    const scene = state.scenes[params.sceneId];
    if (!scene) return { ok: false, error: '这方小院已轻轻掩上门' };

    // 幂等去重校验
    const dup = state.contributions.find(
      (c) => c.sceneId === params.sceneId && c.idempotencyKey === params.idempotencyKey
    );
    if (dup) return { ok: true, contribution: dup };

    const cleanMsg = params.message.trim();
    if (!cleanMsg) return { ok: false, error: '先写一句心里话再点灯吧' };
    if (cleanMsg.length > 120) return { ok: false, error: '灯签正文最多 120 字哦' };

    // 本地内容安全预检（接入 CloudBase 后在云函数侧调用微信 security.msgSecCheck）
    const hitBlocked = BLOCKED_KEYWORDS.some((kw) => cleanMsg.includes(kw));
    if (hitBlocked) {
      return { ok: false, error: '内容未通过安全检测，请调整措辞后再试' };
    }

    const isAnon = scene.allowAnonymous ? params.isAnonymous : false;
    const senderName = isAnon ? '神秘点灯人' : (params.senderName.trim() || '一位好友');

    // 防并发槽位冲突分配（无限多进院落，绝不限制参与人数）
    const active = state.contributions.filter(
      (c) => c.sceneId === params.sceneId && !c.deleted && c.moderationStatus === 'approved'
    );
    const occupied = new Set(active.map((c) => `${c.pageIndex}:${c.slotIndex}`));
    const isOccupied = (p: number, s: number) => occupied.has(`${p}:${s}`);

    let targetPage = Math.max(0, params.preferredPageIndex ?? 0);
    let targetSlot = params.preferredSlotIndex ?? -1;

    if (targetSlot < 0 || targetSlot >= COURTYARD_SLOTS.length || isOccupied(targetPage, targetSlot)) {
      let found = false;
      // 先尝试当前正在浏览的这一进院落
      for (let s = 0; s < COURTYARD_SLOTS.length; s++) {
        if (!isOccupied(targetPage, s)) {
          targetSlot = s;
          found = true;
          break;
        }
      }
      // 当前院满时，无限向后顺延开辟新的一进院落（无人数上限）
      let p = 0;
      while (!found) {
        for (let s = 0; s < COURTYARD_SLOTS.length; s++) {
          if (!isOccupied(p, s)) {
            targetPage = p;
            targetSlot = s;
            found = true;
            break;
          }
        }
        p += 1;
      }
    }

    const asset = getLanternById(params.lanternId);
    let voucher: HeartfeltVoucher | undefined;
    if (params.voucher && params.voucher.title.trim()) {
      voucher = {
        id: randomToken('vch'),
        title: params.voucher.title.trim(),
        note: params.voucher.note.trim() || '线下见面时轻点撕票兑现',
        status: 'active',
      };
    }

    const created: StoredContribution = {
      id: randomToken('lamp'),
      sceneId: params.sceneId,
      pageIndex: targetPage,
      slotIndex: targetSlot,
      lanternId: asset.id,
      lanternLabel: asset.label,
      lanternImage: asset.image,
      customDrawingPath: params.customDrawingPath,
      authorId: randomToken('visitor'),
      senderName,
      isAnonymous: isAnon,
      message: cleanMsg,
      voucher,
      idempotencyKey: params.idempotencyKey,
      moderationStatus: 'approved',
      createdAt: Date.now(),
    };

    state.contributions.push(created);
    this.saveState(state);
    return { ok: true, contribution: created };
  }

  redeemVoucher(sceneId: string, contributionId: string): { ok: boolean; error?: string } {
    const state = this.loadState();
    const target = state.contributions.find(
      (c) => c.sceneId === sceneId && c.id === contributionId && !c.deleted
    );
    if (!target || !target.voucher) return { ok: false, error: '未找到该约定卡' };
    if (target.voucher.status === 'redeemed') return { ok: false, error: '这张约定卡已经兑现啦' };
    target.voucher.status = 'redeemed';
    target.voucher.redeemedAt = Date.now();
    this.saveState(state);
    return { ok: true };
  }

  deleteContribution(sceneId: string, contributionId: string): boolean {
    const state = this.loadState();
    const target = state.contributions.find((c) => c.sceneId === sceneId && c.id === contributionId);
    if (!target) return false;
    target.deleted = true;
    this.saveState(state);
    return true;
  }

  reportContribution(sceneId: string, contributionId: string): boolean {
    const state = this.loadState();
    const target = state.contributions.find((c) => c.sceneId === sceneId && c.id === contributionId);
    if (!target) return false;
    target.reported = true;
    this.saveState(state);
    return true;
  }

  getAllMyScenes(): SceneRecord[] {
    const state = this.loadState();
    return Object.values(state.scenes).sort((a, b) => b.createdAt - a.createdAt);
  }

  resetDemoState(): void {
    this.storage.remove(STORAGE_KEY_STATE);
  }
}

let singleton: LocalSceneService | null = null;

export function getSceneService(): LocalSceneService {
  if (!singleton) {
    singleton = new LocalSceneService(createWxStorage());
  }
  return singleton;
}
