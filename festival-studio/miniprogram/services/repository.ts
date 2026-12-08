import type {
  SceneMode,
  SceneRecord,
  SceneViewResponse,
  StoredContribution,
  TemplateType,
  UserPreferences,
  ViewerRole,
  WorkSummary,
} from '../types/domain';
import { getSceneService } from './sceneService';

/**
 * 开通正式微信小程序 AppID 与微信云开发后填入环境 ID（例如 'prod-xxxx'）
 * 保持空字符串时自动使用 LocalMockRepository（支持完整本地试玩与单测）
 */
export const CLOUD_ENV_ID = '';

export interface CreateSceneInput {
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
}

export interface AddContributionInput {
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
}

export interface ActionResult<T = undefined> {
  ok: boolean;
  error?: string;
  data?: T;
}

/** 统一异步数据仓库契约：所有页面只依赖此接口，切换 CloudBase 零页面改动 */
export interface ISceneRepository {
  readonly mode: 'mock' | 'cloudbase';
  getPreferences(): Promise<UserPreferences>;
  updatePreferences(patch: Partial<UserPreferences>): Promise<UserPreferences>;
  getMySceneId(): Promise<string | null>;
  setMySceneId(sceneId: string): Promise<void>;
  listMyWorks(): Promise<WorkSummary[]>;
  createScene(input: CreateSceneInput): Promise<SceneRecord>;
  getSceneView(sceneId: string, viewerRole: ViewerRole): Promise<SceneViewResponse>;
  validateInvite(sceneId: string, inviteToken: string): Promise<boolean>;
  updateSceneSettings(
    sceneId: string,
    patch: Partial<Pick<SceneRecord, 'title' | 'plaque' | 'skinId' | 'styleVariant' | 'mode' | 'revealAt' | 'allowAnonymous'>>
  ): Promise<SceneRecord>;
  revokeInviteToken(sceneId: string): Promise<SceneRecord>;
  addContribution(input: AddContributionInput): Promise<ActionResult<StoredContribution>>;
  redeemVoucher(sceneId: string, contributionId: string): Promise<ActionResult>;
  deleteContribution(sceneId: string, contributionId: string): Promise<boolean>;
  reportContribution(sceneId: string, contributionId: string): Promise<boolean>;
  resetDemoState(): Promise<void>;
}

class LocalMockRepository implements ISceneRepository {
  readonly mode = 'mock' as const;

  async getPreferences(): Promise<UserPreferences> {
    const raw = getSceneService().getPreferences();
    return {
      enableFireworks: raw.enableFireworks !== false,
      reduceMotion: Boolean(raw.reduceMotion),
      enableSound: Boolean(raw.enableSound),
      enableHaptics: raw.enableHaptics !== false,
      mockViewerRole: raw.mockViewerRole || 'owner',
      mockForceUnlocked: Boolean(raw.mockForceUnlocked),
    };
  }

  async updatePreferences(patch: Partial<UserPreferences>): Promise<UserPreferences> {
    return getSceneService().updatePreferences(patch);
  }

  async getMySceneId(): Promise<string | null> {
    return getSceneService().getMySceneId();
  }

  async setMySceneId(sceneId: string): Promise<void> {
    getSceneService().setMySceneId(sceneId);
  }

  async listMyWorks(): Promise<WorkSummary[]> {
    return getSceneService().listMyWorks();
  }

  async createScene(input: CreateSceneInput): Promise<SceneRecord> {
    return getSceneService().createScene(input);
  }

  async getSceneView(sceneId: string, viewerRole: ViewerRole): Promise<SceneViewResponse> {
    return getSceneService().getSceneView(sceneId, viewerRole);
  }

  async validateInvite(sceneId: string, inviteToken: string): Promise<boolean> {
    return getSceneService().validateInvite(sceneId, inviteToken);
  }

  async updateSceneSettings(
    sceneId: string,
    patch: Partial<Pick<SceneRecord, 'title' | 'plaque' | 'skinId' | 'styleVariant' | 'mode' | 'revealAt' | 'allowAnonymous'>>
  ): Promise<SceneRecord> {
    return getSceneService().updateSceneSettings(sceneId, patch);
  }

  async revokeInviteToken(sceneId: string): Promise<SceneRecord> {
    return getSceneService().revokeInviteToken(sceneId);
  }

  async addContribution(input: AddContributionInput): Promise<ActionResult<StoredContribution>> {
    const res = getSceneService().addContribution(input);
    return { ok: res.ok, error: res.error, data: res.contribution };
  }

  async redeemVoucher(sceneId: string, contributionId: string): Promise<ActionResult> {
    return getSceneService().redeemVoucher(sceneId, contributionId);
  }

  async deleteContribution(sceneId: string, contributionId: string): Promise<boolean> {
    return getSceneService().deleteContribution(sceneId, contributionId);
  }

  async reportContribution(sceneId: string, contributionId: string): Promise<boolean> {
    return getSceneService().reportContribution(sceneId, contributionId);
  }

  async resetDemoState(): Promise<void> {
    getSceneService().resetDemoState();
  }
}

class CloudBaseRepository implements ISceneRepository {
  readonly mode = 'cloudbase' as const;
  private localFallback = new LocalMockRepository();

  private async callGateway<T>(action: string, payload: Record<string, unknown>): Promise<T> {
    const res = await wx.cloud.callFunction({
      name: 'lanternGateway',
      data: { action, ...payload },
    });
    const result = res.result as { ok?: boolean; error?: string; data?: T } | undefined;
    if (!result || result.ok === false) {
      throw new Error((result && result.error) || '云端请求失败，请稍后重试');
    }
    return result.data as T;
  }

  getPreferences() { return this.localFallback.getPreferences(); }
  updatePreferences(patch: Partial<UserPreferences>) { return this.localFallback.updatePreferences(patch); }
  getMySceneId() { return this.callGateway<string | null>('getMySceneId', {}); }
  async setMySceneId(sceneId: string) { await this.localFallback.setMySceneId(sceneId); }
  listMyWorks() { return this.callGateway<WorkSummary[]>('listMyWorks', {}); }
  createScene(input: CreateSceneInput) { return this.callGateway<SceneRecord>('createScene', { ...input }); }
  getSceneView(sceneId: string, viewerRole: ViewerRole) {
    return this.callGateway<SceneViewResponse>('getScene', { sceneId, viewerRole });
  }
  validateInvite(sceneId: string, inviteToken: string) {
    return this.callGateway<boolean>('validateInvite', { sceneId, inviteToken });
  }
  updateSceneSettings(
    sceneId: string,
    patch: Partial<Pick<SceneRecord, 'title' | 'plaque' | 'skinId' | 'styleVariant' | 'mode' | 'revealAt' | 'allowAnonymous'>>
  ) {
    return this.callGateway<SceneRecord>('updateSceneSettings', { sceneId, patch });
  }
  revokeInviteToken(sceneId: string) {
    return this.callGateway<SceneRecord>('revokeInviteToken', { sceneId });
  }
  async addContribution(input: AddContributionInput): Promise<ActionResult<StoredContribution>> {
    try {
      const data = await this.callGateway<StoredContribution>('addContribution', { ...input });
      return { ok: true, data };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : '挂灯失败' };
    }
  }
  async redeemVoucher(sceneId: string, contributionId: string): Promise<ActionResult> {
    try {
      await this.callGateway('redeemVoucher', { sceneId, contributionId });
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : '核销失败' };
    }
  }
  deleteContribution(sceneId: string, contributionId: string) {
    return this.callGateway<boolean>('deleteContribution', { sceneId, contributionId });
  }
  reportContribution(sceneId: string, contributionId: string) {
    return this.callGateway<boolean>('reportContribution', { sceneId, contributionId });
  }
  resetDemoState() { return this.localFallback.resetDemoState(); }
}

let repoSingleton: ISceneRepository | null = null;

export function getRepository(): ISceneRepository {
  if (!repoSingleton) {
    if (CLOUD_ENV_ID && typeof wx !== 'undefined' && wx.cloud) {
      wx.cloud.init({ env: CLOUD_ENV_ID, traceUser: true });
      repoSingleton = new CloudBaseRepository();
    } else {
      repoSingleton = new LocalMockRepository();
    }
  }
  return repoSingleton;
}
