import type {
  HeartfeltVoucher,
  PublicContributionView,
  SceneMode,
  SceneRecord,
  SceneViewResponse,
  StoredContribution,
  UserPreferences,
  ViewerRole,
} from '../types/domain';
import {
  computeAtmosphere,
  COURTYARD_SLOTS,
  DEFAULT_REVEAL_AT_MS,
  getLanternById,
  SPRING_LANTERN_THEME_ID,
} from '../themes/lantern-2027';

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

function buildSeedContributions(sceneId: string): StoredContribution[] {
  const now = Date.now();
  return [
    {
      id: 'seed_c1',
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
      idempotencyKey: 'seed_key_1',
      moderationStatus: 'approved',
      createdAt: now - 3600 * 1000 * 14,
    },
    {
      id: 'seed_c2',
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
      idempotencyKey: 'seed_key_2',
      moderationStatus: 'approved',
      createdAt: now - 3600 * 1000 * 10,
    },
    {
      id: 'seed_c3',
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
        id: 'voucher_seed_hotpot',
        title: '开春请你吃一顿热火锅',
        note: '见面时轻点撕下票根兑现，不许推辞',
        status: 'active',
      },
      idempotencyKey: 'seed_key_3',
      moderationStatus: 'approved',
      createdAt: now - 3600 * 1000 * 6,
    },
    {
      id: 'seed_c4',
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
        id: 'voucher_seed_tea',
        title: '请你喝开春第一杯春茶',
        note: '晒着太阳慢慢聊完今年的新故事',
        status: 'active',
      },
      idempotencyKey: 'seed_key_4',
      moderationStatus: 'approved',
      createdAt: now - 3600 * 1000 * 3,
    },
    {
      id: 'seed_c5',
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
      idempotencyKey: 'seed_key_5',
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
    if (existing) return existing;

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

  /** 创建或覆盖我的灯院（附带 5 盏可体验示范灯或空院，便于立即可玩） */
  createScene(params: {
    title: string;
    plaque: string;
    skinId: string;
    mode: SceneMode;
    revealAt: number;
    allowAnonymous?: boolean;
    withStarterDemo?: boolean;
  }): SceneRecord {
    const state = this.loadState();
    const id = randomToken('scene');
    const record: SceneRecord = {
      id,
      themeId: SPRING_LANTERN_THEME_ID,
      mode: params.mode,
      ownerId: state.currentOwnerId,
      title: params.title.trim() || '我的新春灯院',
      plaque: params.plaque || '灯火可亲',
      skinId: params.skinId || 'scene_plum_courtyard',
      revealAt: params.revealAt || DEFAULT_REVEAL_AT_MS,
      timezone: 'Asia/Shanghai',
      allowAnonymous: params.allowAnonymous ?? true,
      inviteToken: randomToken('inv'),
      inviteRevokedCount: 0,
      createdAt: Date.now(),
    };
    state.scenes[id] = record;
    state.mySceneId = id;

    if (params.withStarterDemo) {
      state.contributions.push(...buildSeedContributions(id));
    }
    this.saveState(state);
    return record;
  }

  updateSceneSettings(
    sceneId: string,
    patch: Partial<Pick<SceneRecord, 'title' | 'plaque' | 'skinId' | 'mode' | 'revealAt' | 'allowAnonymous'>>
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
      isUnsealed: Boolean(c.opened),
      message: canReadBody ? c.message : null,
      voucher: canReadBody && c.voucher ? { ...c.voucher } : null,
      createdAt: c.createdAt,
    }));

    return {
      scene: { ...scene },
      viewerRole,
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

  redeemVoucher(sceneId: string, contributionId: string, nowMs: number = Date.now()): { ok: boolean; error?: string } {
    const state = this.loadState();
    const scene = state.scenes[sceneId];
    if (!scene) return { ok: false, error: '未找到对应灯院' };
    if (nowMs < scene.revealAt && !state.preferences.mockForceUnlocked) {
      return { ok: false, error: '尚未到拆灯签时刻，暂不可核销' };
    }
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

  markContributionOpened(sceneId: string, contributionId: string): boolean {
    const state = this.loadState();
    const target = state.contributions.find(
      (c) => c.sceneId === sceneId && c.id === contributionId && !c.deleted
    );
    if (!target) return false;
    target.opened = true;
    this.saveState(state);
    return true;
  }

  switchMyScene(sceneId: string): boolean {
    const state = this.loadState();
    if (!state.scenes[sceneId]) return false;
    state.mySceneId = sceneId;
    this.saveState(state);
    return true;
  }

  getAllMyScenes(): Array<SceneRecord & { count: number }> {
    const state = this.loadState();
    return Object.values(state.scenes)
      .sort((a, b) => b.createdAt - a.createdAt)
      .map((s) => ({
        ...s,
        count: state.contributions.filter(
          (c) => c.sceneId === s.id && !c.deleted && c.moderationStatus === 'approved'
        ).length,
      }));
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
