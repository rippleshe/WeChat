import type { IAppOption } from '../../app';
import { getRepository } from '../../services/repository';
import { getSkinById } from '../../themes/lantern-2027';
import { getTemplateMeta, getThemeById, getVariantById } from '../../themes/registry';
import type {
  AtmosphereInfo,
  PublicContributionView,
  SceneRecord,
  TemplateType,
  ThemeStyleVariant,
  UserPreferences,
  ViewerRole,
} from '../../types/domain';
import { formatUnlockDateLabel } from '../../utils/date';
import { triggerHaptic } from '../../utils/haptics';

Page({
  data: {
    headTopPx: 94,
    sceneId: '',
    inviteRevoked: false,
    scene: null as SceneRecord | null,
    templateType: 'ornament_stage' as TemplateType,
    isUnlocked: false,
    skinImage: '/assets/scenes/scene_plum_courtyard.jpg',
    variant: {
      id: 'default',
      label: '白練宣纸',
      subtitle: '',
      surfaceHex: '#DAC9A6',
      accentHex: '#AB372F',
      inkHex: '#373C38',
    } as ThemeStyleVariant,
    ownerShareCta: '邀请好友来点灯',
    ownerSelfCta: '自己也挂一盏',
    visitorCta: '为 TA 点亮一盏花灯',
    composerActionTitle: '点一盏花灯',
    composerSubmitText: '挂上并点亮这盏灯',
    themePrompts: [] as string[],
    atmosphere: {
      level: 0,
      title: '初暮微光',
      warmOpacity: 0.14,
      progressPercent: 0,
      count: 0,
      pageCapacity: 9,
    } as AtmosphereInfo,
    contributions: [] as PublicContributionView[],
    currentPage: 0,
    totalPages: 1,
    pageIndices: [0] as number[],
    viewerRole: 'owner' as ViewerRole,
    prefs: {
      enableFireworks: true,
      reduceMotion: false,
      enableSound: false,
      enableHaptics: true,
      mockViewerRole: 'owner',
      mockForceUnlocked: false,
    } as UserPreferences,
    unlockDateLabel: '',
    showComposer: false,
    pendingSlotIndex: -1,
    pendingDrawingPath: '',
    showHandDraw: false,
    showReveal: false,
    activeRevealId: '',
    showFortune: false,
    showPoster: false,
    justLitSlot: -1,
    visitorJustLit: false,
  },

  async onLoad(options: Record<string, string | undefined>) {
    try {
      wx.showShareMenu({
        withShareTicket: true,
        menus: ['shareAppMessage', 'shareTimeline'],
      });
    } catch {
      // ignore
    }
    const app = getApp<IAppOption>();
    if (app && app.globalData && app.globalData.navMetrics) {
      this.setData({ headTopPx: app.globalData.navMetrics.totalHeight + 8 });
    }

    const repo = getRepository();
    const querySceneId = options.sceneId || '';
    const queryToken = options.inviteToken || '';
    const queryRole = options.role as ViewerRole | undefined;

    if (querySceneId && queryToken) {
      const valid = await repo.validateInvite(querySceneId, queryToken);
      if (!valid) {
        this.setData({ inviteRevoked: true, sceneId: querySceneId });
        return;
      }
      await repo.updatePreferences({ mockViewerRole: 'visitor' });
    } else if (queryRole === 'visitor' || queryRole === 'owner') {
      await repo.updatePreferences({ mockViewerRole: queryRole });
    }

    const myId = await repo.getMySceneId();
    const targetId = querySceneId || myId || '';
    this.setData({ sceneId: targetId });
  },

  onShow() {
    if (!this.data.inviteRevoked) {
      this.refreshScene();
    }
  },

  async refreshScene() {
    const repo = getRepository();
    const prefs = await repo.getPreferences();
    const targetId = this.data.sceneId || (await repo.getMySceneId()) || '';
    if (!targetId) {
      this.setData({ scene: null, prefs });
      return;
    }

    try {
      const view = await repo.getSceneView(targetId, prefs.mockViewerRole);
      const tpl = getTemplateMeta(view.scene.templateType);
      const theme = getThemeById(view.scene.themeId);
      const variant = getVariantById(view.scene.themeId, view.scene.styleVariant || view.scene.skinId);
      const skin = getSkinById(view.scene.skinId);
      const unlockLabel = formatUnlockDateLabel(view.scene.revealAt);
      const safePage = Math.min(this.data.currentPage, Math.max(0, view.totalPages - 1));
      const pageIndices = Array.from({ length: Math.max(1, view.totalPages) }, (_, i) => i);

      const copyMap: Record<TemplateType, { share: string; self: string; action: string; submit: string }> = {
        ornament_stage: { share: '邀请好友来点灯', self: '自己也挂一盏', action: '点一盏花灯', submit: '挂上并点亮这盏灯' },
        time_capsule: { share: '邀请好友投递胶囊', self: '写一封给未来的自己', action: '封存一封时光信', submit: '盖上火漆封存' },
        greeting_card: { share: '将这封信笺寄给 TA', self: '再写一张手写信笺', action: '写一张祝福笺', submit: '装进信封寄出' },
        co_memory_book: { share: '邀请大家共写纪念册', self: '在纪念册留一页', action: '留下一份纪念页', submit: '装订进纪念册' },
      };
      const c = copyMap[view.scene.templateType] || copyMap.ornament_stage;

      this.setData({
        sceneId: targetId,
        inviteRevoked: false,
        scene: view.scene,
        templateType: view.scene.templateType,
        isUnlocked: view.isUnlocked,
        skinImage: variant.image || skin.image,
        variant,
        ownerShareCta: c.share,
        ownerSelfCta: c.self,
        visitorCta: tpl.actionLabel,
        composerActionTitle: c.action,
        composerSubmitText: c.submit,
        themePrompts: theme.prompts,
        atmosphere: view.atmosphere,
        contributions: view.contributions,
        totalPages: view.totalPages,
        pageIndices,
        currentPage: safePage,
        viewerRole: prefs.mockViewerRole,
        prefs,
        unlockDateLabel: unlockLabel,
      });
    } catch {
      this.setData({ scene: null, prefs });
    }
  },

  onSelectLantern(e: WechatMiniprogram.CustomEvent<{ id: string }>) {
    const id = e.detail.id;
    if (!id) return;
    this.setData({ activeRevealId: id, showReveal: true });
  },

  onSelectEmptySlot(e: WechatMiniprogram.CustomEvent<{ slotIndex: number }>) {
    this.setData({ pendingSlotIndex: e.detail.slotIndex, showComposer: true });
  },

  onOpenComposer() {
    this.setData({ pendingSlotIndex: -1, showComposer: true });
  },

  onCloseComposer() {
    this.setData({ showComposer: false });
  },

  onOpenHandDraw() {
    this.setData({ showHandDraw: true });
  },

  onCloseHandDraw() {
    this.setData({ showHandDraw: false });
  },

  onCompleteHandDraw(e: WechatMiniprogram.CustomEvent<{ tempFilePath: string }>) {
    triggerHaptic('light');
    this.setData({ pendingDrawingPath: e.detail.tempFilePath, showHandDraw: false });
    wx.showToast({ title: '手绘已印上素笺', icon: 'success' });
  },

  async onSubmitLantern(
    e: WechatMiniprogram.CustomEvent<{
      lanternId: string;
      message: string;
      senderName: string;
      isAnonymous: boolean;
      customDrawingPath: string;
      voucher: { title: string; note: string } | null;
      idempotencyKey: string;
    }>
  ) {
    const repo = getRepository();
    const res = await repo.addContribution({
      sceneId: this.data.sceneId,
      lanternId: e.detail.lanternId,
      message: e.detail.message,
      senderName: e.detail.senderName,
      isAnonymous: e.detail.isAnonymous,
      preferredPageIndex: this.data.currentPage,
      preferredSlotIndex: this.data.pendingSlotIndex,
      customDrawingPath: e.detail.customDrawingPath || undefined,
      voucher: e.detail.voucher,
      idempotencyKey: e.detail.idempotencyKey,
    });

    if (!res.ok || !res.data) {
      wx.showToast({ title: res.error || '保存失败，请重试', icon: 'none' });
      return;
    }

    triggerHaptic('medium');
    this.setData({
      showComposer: false,
      pendingDrawingPath: '',
      currentPage: res.data.pageIndex,
      justLitSlot: res.data.slotIndex,
      visitorJustLit: this.data.viewerRole === 'visitor',
    });
    await this.refreshScene();
    wx.showToast({ title: '心意已温柔封存', icon: 'success' });

    setTimeout(() => {
      this.setData({ justLitSlot: -1 });
    }, 1000);
  },

  onCloseReveal() {
    this.setData({ showReveal: false });
  },

  async onRedeemVoucher(e: WechatMiniprogram.CustomEvent<{ id: string }>) {
    const res = await getRepository().redeemVoucher(this.data.sceneId, e.detail.id);
    if (!res.ok) {
      wx.showToast({ title: res.error || '核销失败', icon: 'none' });
      return;
    }
    await this.refreshScene();
    wx.showToast({ title: '已撕下票根兑现约定', icon: 'success' });
  },

  onDeleteContribution(e: WechatMiniprogram.CustomEvent<{ id: string }>) {
    wx.showModal({
      title: '收起这份留念',
      content: '收起后将不再展示于作品中，确定收起吗？',
      confirmColor: '#AB372F',
      success: async (res) => {
        if (!res.confirm) return;
        await getRepository().deleteContribution(this.data.sceneId, e.detail.id);
        this.setData({ showReveal: false, activeRevealId: '' });
        await this.refreshScene();
        wx.showToast({ title: '已收进纸盒', icon: 'none' });
      },
    });
  },

  async onReportContribution(e: WechatMiniprogram.CustomEvent<{ id: string }>) {
    await getRepository().reportContribution(this.data.sceneId, e.detail.id);
    wx.showToast({ title: '已记录举报，感谢守护净土', icon: 'none' });
  },

  onSwiperChange(e: WechatMiniprogram.SwiperChange) {
    const idx = Number(e.detail.current) || 0;
    if (idx !== this.data.currentPage) {
      triggerHaptic('light');
      this.setData({ currentPage: idx });
    }
  },

  onPrevPage() {
    if (this.data.currentPage > 0) {
      triggerHaptic('light');
      this.setData({ currentPage: this.data.currentPage - 1 });
    }
  },

  onNextPage() {
    if (this.data.currentPage < this.data.totalPages - 1) {
      triggerHaptic('light');
      this.setData({ currentPage: this.data.currentPage + 1 });
    }
  },

  onOpenFortune() {
    triggerHaptic('light');
    this.setData({ showFortune: true });
  },

  onCloseFortune() {
    this.setData({ showFortune: false });
  },

  onOpenPoster() {
    triggerHaptic('light');
    this.setData({ showPoster: true });
  },

  onClosePoster() {
    this.setData({ showPoster: false });
  },

  onGoKeepsakes() {
    wx.navigateTo({ url: '/pages/keepsakes/keepsakes' });
  },

  onGoSettings() {
    wx.navigateTo({ url: `/pages/settings/settings?sceneId=${this.data.sceneId}` });
  },

  onGoSetup() {
    wx.navigateTo({ url: '/pages/setup/setup' });
  },

  onShareAppMessage() {
    const scene = this.data.scene;
    if (!scene) {
      return {
        title: '岁时暖灯 · 邀你共同封存一份节日信笺',
        path: '/pages/home/home',
        imageUrl: '/assets/share/share_cover.jpg',
      };
    }
    return {
      title: `邀你参与「${scene.title}」，约定 ${this.data.unlockDateLabel} 一同启封`,
      path: `/pages/space/space?sceneId=${scene.id}&inviteToken=${scene.inviteToken}&role=visitor`,
      imageUrl: '/assets/share/share_cover.jpg',
    };
  },

  onShareTimeline() {
    const scene = this.data.scene;
    return {
      title: scene ? `「${scene.title}」已收 ${this.data.atmosphere.count} 份心意` : '岁时暖灯 · 节日互动信笺',
      imageUrl: '/assets/share/share_cover.jpg',
    };
  },
});
