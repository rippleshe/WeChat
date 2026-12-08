export type SceneMode = 'personal' | 'group';
export type ViewerRole = 'owner' | 'visitor';
export type LanternCategory = 'festive' | 'vibe' | 'diy';

/** 四大可复用互动模板（平台中层抽象，全年任意节日可套用） */
export type TemplateType =
  | 'ornament_stage'  // 01 节日装饰（挂件/多进画卷）
  | 'time_capsule'    // 02 时光胶囊（封蜡倒计时启封）
  | 'greeting_card'   // 03 祝福信笺（实体信封+古金内衬）
  | 'co_memory_book'; // 04 共同纪念册（多人邮票标本手账）

export interface UnlockRule {
  type: 'timestamp' | 'immediate';
  unlockAt: number;
  timezone: string;
}

export interface TemplateMeta {
  type: TemplateType;
  code: string;        // '01' | '02' | '03' | '04'
  name: string;
  shortName: string;
  tagline: string;
  defaultThemeId: string;
  defaultMode: SceneMode;
  icon: string;
  accentHex: string;
  paperTintHex: string;
  actionLabel: string; // 参与按钮文案，如「点亮一盏花灯」「投递一封胶囊信」
  itemNoun: string;    // 单位名词，如「盏」「封」「张」「页」
}

export interface ThemeStyleVariant {
  id: string;
  label: string;
  subtitle: string;
  image?: string;
  surfaceHex: string;
  accentHex: string;
  inkHex: string;
}

export interface ThemeDefinition {
  id: string;
  seasonTag: string;
  title: string;
  subtitle: string;
  story: string;
  defaultTemplate: TemplateType;
  supportedTemplates: TemplateType[];
  accentHex: string;
  secondaryHex: string;
  surfaceHex: string;
  active: boolean;
  statusText: string;
  defaultPlaque: string;
  plaques: string[];
  variants: ThemeStyleVariant[];
  prompts: string[];
}

export interface SceneSlot {
  slotIndex: number; // 0..8 within a courtyard page
  x: number;         // 0..100 normalized %
  y: number;         // 0..100 normalized %
  scale: number;
  swayDelayMs: number;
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
  title: string;
  note: string;
}

export interface FortuneSlip {
  id: string;
  rank: string;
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

/** 内部持久化的完整参与记录（服务端视角，适用于全部 4 大模板） */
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
  createdAt: number;
}

/** 对前端暴露的安全视图（未到期绝不包含 message 与 voucher 详情） */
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
  message: string | null;
  voucher: HeartfeltVoucher | null;
  createdAt: number;
}

/** 通用互动作品模型（兼容原 SceneRecord 字段） */
export interface SceneRecord {
  id: string;
  themeId: string;
  templateType: TemplateType;
  styleVariant: string;
  mode: SceneMode;
  ownerId: string;
  title: string;
  plaque: string;
  skinId: string;
  revealAt: number;
  unlockRule: UnlockRule;
  timezone: string;
  allowAnonymous: boolean;
  inviteToken: string;
  inviteRevokedCount: number;
  createdAt: number;
}

export type WorkRecord = SceneRecord;

export interface WorkSummary {
  scene: SceneRecord;
  contributionCount: number;
  isUnlocked: boolean;
}

export interface UserPreferences {
  enableFireworks: boolean;
  reduceMotion: boolean;
  enableSound: boolean; // 默认 false，遵循 DESIGN.md
  enableHaptics: boolean;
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
