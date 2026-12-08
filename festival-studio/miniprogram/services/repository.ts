import type {
  SceneMode,
  SceneRecord,
  SceneViewResponse,
  StoredContribution,
  UserPreferences,
  ViewerRole,
} from '../types/domain';
import { getSceneService } from './sceneService';

/**
 * 正式上线前：在微信开发者工具「云开发」开通环境并填入环境 ID（例如 'prod-xxxx'）
 * 保持空字符串时自动使用 LocalMockRepository（支持完整本地试玩与单测）
 */
export const CLOUD_ENV_ID = 'cloud1-d4gbojpk7ea95b283';

export function isCloudEnabled(): boolean {
  return Boolean(CLOUD_ENV_ID && typeof wx !== 'undefined' && wx.cloud);
}

let cloudInitialized = false;

export function initCloudIfConfigured(): boolean {
  if (!isCloudEnabled()) return false;
  if (!cloudInitialized) {
    wx.cloud.init({ env: CLOUD_ENV_ID, traceUser: true });
    cloudInitialized = true;
  }
  return true;
}

export interface CreateSceneInput {
  title: string;
  plaque: string;
  skinId: string;
  mode: SceneMode;
  revealAt: number;
  allowAnonymous?: boolean;
  withStarterDemo?: boolean;
}

export interface AddContributionInput {
  sceneId: string;
  inviteToken?: string;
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
  code?: string;
  data?: T;
}

export class GatewayError extends Error {
  code?: string;
  constructor(message: string, code?: string) {
    super(message);
    this.code = code;
  }
}

/** 统一异步数据仓库契约：所有页面只依赖此接口，切换 CloudBase 零页面改动 */
export interface ISceneRepository {
  readonly mode: 'mock' | 'cloudbase';
  getPreferences(): Promise<UserPreferences>;
  updatePreferences(patch: Partial<UserPreferences>): Promise<UserPreferences>;
  getMySceneId(): Promise<string | null>;
  createScene(input: CreateSceneInput): Promise<SceneRecord>;
  getSceneView(sceneId: string, viewerRole: ViewerRole, inviteToken?: string): Promise<SceneViewResponse>;
  validateInvite(sceneId: string, inviteToken: string): Promise<boolean>;
  updateSceneSettings(
    sceneId: string,
    patch: Partial<Pick<SceneRecord, 'title' | 'plaque' | 'skinId' | 'mode' | 'revealAt' | 'allowAnonymous'>>
  ): Promise<SceneRecord>;
  revokeInviteToken(sceneId: string): Promise<SceneRecord>;
  addContribution(input: AddContributionInput): Promise<ActionResult<StoredContribution>>;
  redeemVoucher(sceneId: string, contributionId: string): Promise<ActionResult>;
  deleteContribution(sceneId: string, contributionId: string): Promise<boolean>;
  reportContribution(sceneId: string, contributionId: string): Promise<boolean>;
  markContributionOpened(sceneId: string, contributionId: string): Promise<boolean>;
  getAllMyScenes(): Promise<Array<SceneRecord & { count: number }>>;
  switchMyScene(sceneId: string): Promise<boolean>;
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
    patch: Partial<Pick<SceneRecord, 'title' | 'plaque' | 'skinId' | 'mode' | 'revealAt' | 'allowAnonymous'>>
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

  async markContributionOpened(sceneId: string, contributionId: string): Promise<boolean> {
    return getSceneService().markContributionOpened(sceneId, contributionId);
  }

  async getAllMyScenes(): Promise<Array<SceneRecord & { count: number }>> {
    return getSceneService().getAllMyScenes();
  }

  async switchMyScene(sceneId: string): Promise<boolean> {
    return getSceneService().switchMyScene(sceneId);
  }

  async resetDemoState(): Promise<void> {
    getSceneService().resetDemoState();
  }
}

class CloudBaseRepository implements ISceneRepository {
  readonly mode = 'cloudbase' as const;
  private localPrefs = new LocalMockRepository();

  private async callGateway<T>(action: string, payload: Record<string, unknown>): Promise<T> {
    const res = await wx.cloud.callFunction({
      name: 'lanternGateway',
      data: { action, ...payload },
    });
    const result = res.result as { ok?: boolean; error?: string; code?: string; data?: T } | undefined;
    if (!result || result.ok === false) {
      throw new GatewayError((result && result.error) || '云端请求失败，请稍后重试', result && result.code);
    }
    return result.data as T;
  }

  private async uploadDrawingIfLocal(sceneId: string, localPath?: string): Promise<string | undefined> {
    if (!localPath) return undefined;
    if (localPath.startsWith('cloud://')) return localPath;
    const ext = localPath.toLowerCase().endsWith('.jpg') ? 'jpg' : 'png';
    const cloudPath = `drawings/${sceneId}/${Date.now()}_${Math.floor(Math.random() * 100000)}.${ext}`;
    const uploaded = await wx.cloud.uploadFile({
      cloudPath,
      filePath: localPath,
    });
    return uploaded.fileID;
  }

  getPreferences() { return this.localPrefs.getPreferences(); }
  updatePreferences(patch: Partial<UserPreferences>) { return this.localPrefs.updatePreferences(patch); }
  getMySceneId() { return this.callGateway<string | null>('getMySceneId', {}); }
  createScene(input: CreateSceneInput) { return this.callGateway<SceneRecord>('createScene', { ...input }); }
  getSceneView(sceneId: string, _viewerRole: ViewerRole, inviteToken?: string) {
    return this.callGateway<SceneViewResponse>('getScene', { sceneId, inviteToken: inviteToken || '' });
  }
  validateInvite(sceneId: string, inviteToken: string) {
    return this.callGateway<boolean>('validateInvite', { sceneId, inviteToken });
  }
  updateSceneSettings(
    sceneId: string,
    patch: Partial<Pick<SceneRecord, 'title' | 'plaque' | 'skinId' | 'mode' | 'revealAt' | 'allowAnonymous'>>
  ) {
    return this.callGateway<SceneRecord>('updateSceneSettings', { sceneId, patch });
  }
  revokeInviteToken(sceneId: string) {
    return this.callGateway<SceneRecord>('revokeInviteToken', { sceneId });
  }
  async addContribution(input: AddContributionInput): Promise<ActionResult<StoredContribution>> {
    try {
      const uploadedPath = await this.uploadDrawingIfLocal(input.sceneId, input.customDrawingPath);
      const data = await this.callGateway<StoredContribution>('addContribution', {
        ...input,
        customDrawingPath: uploadedPath,
      });
      return { ok: true, data };
    } catch (err) {
      const ge = err instanceof GatewayError ? err : null;
      return {
        ok: false,
        code: ge ? ge.code : undefined,
        error: err instanceof Error ? err.message : '挂灯失败，请检查网络后重试',
      };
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
  async markContributionOpened(sceneId: string, contributionId: string): Promise<boolean> {
    // Persist opened state gracefully per user local archive without changing gateway schema
    return getSceneService().markContributionOpened(sceneId, contributionId);
  }
  async getAllMyScenes(): Promise<Array<SceneRecord & { count: number }>> {
    const id = await this.getMySceneId();
    if (!id) return [];
    const view = await this.getSceneView(id, 'owner');
    return [{ ...view.scene, count: view.atmosphere.count }];
  }
  async switchMyScene(sceneId: string): Promise<boolean> {
    return getSceneService().switchMyScene(sceneId);
  }
  resetDemoState() { return this.localPrefs.resetDemoState(); }
}

let repoSingleton: ISceneRepository | null = null;

export function getRepository(): ISceneRepository {
  if (!repoSingleton) {
    if (initCloudIfConfigured()) {
      repoSingleton = new CloudBaseRepository();
    } else {
      repoSingleton = new LocalMockRepository();
    }
  }
  return repoSingleton;
}
