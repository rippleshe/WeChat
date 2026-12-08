export type SceneMode = 'personal' | 'group';
export type ViewerRole = 'owner' | 'visitor';
export type LanternCategory = 'festive' | 'vibe' | 'diy';

export interface SceneSlot {
  slotIndex: number; // 0..8 within a courtyard page
  x: number;         // 0..100 normalized %
  y: number;         // 0..100 normalized %
  scale: number;
  swayDelayMs: number;
  isHero?: boolean;
}

export interface LanternAsset {
  id: string;
  label: string;
  category: LanternCategory;
  blessing: string;
  image: string;
}

export interface CourtyardSkin {
  id: string;
  label: string;
  subtitle: string;
  image: string;
  accentHex: string;
  skyTopHex: string;
  warmOverlayRgb: string;
}

export interface VoucherPreset {
  id: string;
  shortTitle?: string;
  title: string;
  note: string;
}

export interface FortuneSlip {
  id: string;
  rank: string;
  numLabel?: string;
  title: string;
  poem: string;
  goodFor: string;
}

export interface HeartfeltVoucher {
  id: string;
  title: string;
  note: string;
  status: 'active' | 'redeemed';
  redeemedAt?: number;
}

/** 内部持久化的完整灯签数据（服务端视角） */
export interface StoredContribution {
  id: string;
  sceneId: string;
  pageIndex: number;
  slotIndex: number;
  lanternId: string;
  lanternLabel: string;
  lanternImage: string;
  customDrawingPath?: string;
  authorId: string;
  senderName: string;
  isAnonymous: boolean;
  message: string;
  voucher?: HeartfeltVoucher;
  idempotencyKey: string;
  moderationStatus: 'approved' | 'rejected';
  reported?: boolean;
  deleted?: boolean;
  opened?: boolean;
  createdAt: number;
}

/** 对前端暴露的安全灯签视图（未到期绝不包含 message 与 voucher 详情） */
export interface PublicContributionView {
  id: string;
  pageIndex: number;
  slotIndex: number;
  lanternId: string;
  lanternLabel: string;
  lanternImage: string;
  customDrawingPath?: string;
  senderDisplay: string;
  isAnonymous: boolean;
  hasVoucher: boolean;
  isLocked: boolean;
  isUnsealed?: boolean;
  message: string | null;
  voucher: HeartfeltVoucher | null;
  createdAt: number;
}

export interface SceneRecord {
  id: string;
  themeId: string;
  mode: SceneMode;
  ownerId: string;
  title: string;
  plaque: string;
  skinId: string;
  revealAt: number;
  timezone: string;
  allowAnonymous: boolean;
  inviteToken: string;
  inviteRevokedCount: number;
  createdAt: number;
}

export interface UserPreferences {
  enableFireworks: boolean;
  reduceMotion: boolean;
  enableSound: boolean; // 默认 false，遵循 DESIGN.md
  enableHaptics: boolean; // 物理触觉微震反馈
  mockViewerRole: ViewerRole;
  mockForceUnlocked: boolean;
}

export interface AtmosphereInfo {
  level: 0 | 1 | 2 | 3;
  title: string;
  warmOpacity: number;
  progressPercent: number;
  count: number;
  pageCapacity: number;
}

export interface SceneViewResponse {
  scene: SceneRecord;
  viewerRole?: ViewerRole;
  isUnlocked: boolean;
  atmosphere: AtmosphereInfo;
  totalPages: number;
  contributions: PublicContributionView[];
}

export interface FutureThemePreview {
  themeId: string;
  seasonTag: string;
  title: string;
  subtitle: string;
  statusText: string;
  accentHex: string;
  active: boolean;
}
