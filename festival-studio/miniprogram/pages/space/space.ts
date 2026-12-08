import type { IAppOption } from '../../app';
import { GatewayError, getRepository } from '../../services/repository';
import { getSkinById } from '../../themes/lantern-2027';
import type {
  AtmosphereInfo,
  PublicContributionView,
  SceneRecord,
  UserPreferences,
  ViewerRole,
} from '../../types/domain';
import { formatUnlockDateLabel } from '../../utils/date';
import { triggerHaptic } from '../../utils/haptics';

Page({
  data: {
    headTopPx: 98,
    sceneId: '',
    inviteToken: '',
    inviteRevoked: false,
    initialized: false,
    scene: null as SceneRecord | null,
    skinImage: '/assets/scenes/scene_plum_courtyard.jpg',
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
    visitorJustLit: false,
    prefs: {
      enableFireworks: true,
      reduceMotion: false,
      enableSound: false,
      enableHaptics: true,
      mockViewerRole: 'owner',
      mockForceUnlocked: false,
    } as UserPreferences,
    recentHint: '院子刚支好，等第一位朋友来点灯。',
    unlockDateLabel: '2027.02.05 20:00',
    dockUnlockShort: '2027.02.05',
    isUnlocked: false,
    justLitSlot: -1,
    pendingSlotIndex: -1,
    pendingDrawingPath: '',
    showEditSetup: false,
    showComposer: false,
    composerSubmitting: false,
    composerResetSeq: 0,
    showHandDraw: false,
    handDrawResetSeq: 0,
    showReveal: false,
    showFortune: false,
    showPoster: false,
    activeRevealId: '',
  },

  async onLoad(options: Record<string, string | undefined>) {
    try {
      wx.showShareMenu({
        withShareTicket: true,
        menus: ['shareAppMessage', 'shareTimeline'],
      });
    } catch {
      // ignore in unsupported env
    }

    const app = getApp<IAppOption>();
    if (app && app.globalData && app.globalData.navMetrics) {
      this.setData({ headTopPx: app.globalData.navMetrics.totalHeight + 6 });
    }

    const repo = getRepository();
    const incomingId = options.sceneId ? decodeURIComponent(options.sceneId) : '';
    const incomingToken = options.inviteToken ? decodeURIComponent(options.inviteToken) : '';
    const resolvedId = incomingId || (await repo.getMySceneId()) || '';
    this.setData({ sceneId: resolvedId, inviteToken: incomingToken });

    if (incomingId && incomingToken) {
      try {
        const valid = await repo.validateInvite(incomingId, incomingToken);
        if (!valid) {
          this.setData({ inviteRevoked: true, scene: null, initialized: true });
          return;
        }
        if (repo.mode === 'mock') {
          await repo.updatePreferences({ mockViewerRole: 'visitor' });
        }
      } catch {
        this.setData({ inviteRevoked: true, scene: null, initialized: true });
        return;
      }
    }

    this.setData({ initialized: true });
    await this.refreshScene();
  },

  onShow() {
    if (this.data.initialized && !this.data.inviteRevoked) {
      void this.refreshScene();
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
      const view = await repo.getSceneView(targetId, prefs.mockViewerRole, this.data.inviteToken);
      const skin = getSkinById(view.scene.skinId);
      const unlockLabel = formatUnlockDateLabel(view.scene.revealAt);
      const safePage = Math.min(this.data.currentPage, Math.max(0, view.totalPages - 1));
      const effectiveRole: ViewerRole =
        repo.mode === 'cloudbase'
          ? (view.viewerRole || 'visitor')
          : prefs.mockViewerRole;

      let recentHint =
        effectiveRole === 'visitor'
          ? '挂盏花灯留句话，除夕给 TA 拆'
          : '发给好友，邀大家来挂灯';
      if (view.contributions.length > 0) {
        if (view.isUnlocked) {
          recentHint =
            effectiveRole === 'owner' || view.scene.mode === 'group'
              ? '点花灯，拆开大家的祝福'
              : '你也来挂一盏吧';
        } else if (effectiveRole === 'owner') {
          recentHint = `${unlockLabel} 拆开祝福`;
        } else {
          recentHint = '挂盏花灯留句话，除夕给 TA 拆';
        }
      }

      const pageIndices = Array.from({ length: Math.max(1, view.totalPages) }, (_, i) => i);

      this.setData({
        sceneId: targetId,
        inviteRevoked: false,
        scene: view.scene,
        skinImage: skin.image,
        atmosphere: view.atmosphere,
        contributions: view.contributions,
        totalPages: view.totalPages,
        pageIndices,
        currentPage: safePage,
        viewerRole: effectiveRole,
        prefs,
        recentHint,
        unlockDateLabel: unlockLabel,
        dockUnlockShort: unlockLabel.replace(' 20:00', '').replace(' 00:00', ''),
        isUnlocked: view.isUnlocked,
      });
    } catch (err) {
      if (err instanceof GatewayError && err.code === 'INVITE_REVOKED') {
        this.setData({ inviteRevoked: true, scene: null, prefs });
        return;
      }
      this.setData({ scene: null, prefs });
    }
  },

  onSelectLantern(e: WechatMiniprogram.CustomEvent<{ id: string }>) {
    const id = e.detail.id;
    if (!id) return;
    this.setData({
      activeRevealId: id,
      showReveal: true,
    });
  },

  onSelectEmptySlot(e: WechatMiniprogram.CustomEvent<{ slotIndex: number }>) {
    this.setData({
      pendingSlotIndex: e.detail.slotIndex,
      showComposer: true,
    });
  },

  onOpenComposer() {
    this.setData({
      pendingSlotIndex: -1,
      showComposer: true,
    });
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
    this.setData({
      pendingDrawingPath: e.detail.tempFilePath,
      showHandDraw: false,
    });
    wx.showToast({ title: '已印上素宣灯面', icon: 'success' });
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
    if (this.data.composerSubmitting) return;
    this.setData({ composerSubmitting: true });
    try {
      const repo = getRepository();
      const res = await repo.addContribution({
        sceneId: this.data.sceneId,
        inviteToken: this.data.inviteToken || undefined,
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
        if (res.code === 'INVITE_REVOKED') {
          this.setData({ showComposer: false, inviteRevoked: true, scene: null });
        }
        wx.showToast({ title: res.error || '挂灯失败，请重试', icon: 'none' });
        return;
      }

      triggerHaptic('medium');
      const litSlot = res.data.slotIndex;
      const litPage = res.data.pageIndex;
      this.setData({
        showComposer: false,
        pendingDrawingPath: '',
        composerResetSeq: this.data.composerResetSeq + 1,
        handDrawResetSeq: this.data.handDrawResetSeq + 1,
        currentPage: litPage,
        justLitSlot: litSlot,
        visitorJustLit: this.data.viewerRole === 'visitor',
      });
      await this.refreshScene();
      wx.showToast({ title: '灯亮啦，暖意已留小院', icon: 'success' });

      setTimeout(() => {
        this.setData({ justLitSlot: -1 });
      }, 1000);
    } finally {
      this.setData({ composerSubmitting: false });
    }
  },

  onOpenEditSetup() {
    triggerHaptic('light');
    this.setData({ showEditSetup: true });
  },

  onCloseEditSetup() {
    this.setData({ showEditSetup: false });
    void this.refreshScene();
  },

  onPreviewEditSetup(e: WechatMiniprogram.CustomEvent<{ skinId: string; skinImage: string; plaque: string }>) {
    if (!this.data.scene) return;
    this.setData({
      skinImage: e.detail.skinImage,
      'scene.plaque': e.detail.plaque,
    });
  },

  async onEditSetupSaved() {
    this.setData({ showEditSetup: false });
    await this.refreshScene();
  },

  async onUnsealContribution(e: WechatMiniprogram.CustomEvent<{ id: string }>) {
    if (!this.data.sceneId) return;
    await getRepository().markContributionOpened(this.data.sceneId, e.detail.id);
    await this.refreshScene();
  },

  onCloseReveal() {
    this.setData({ showReveal: false });
  },

  async onRedeemVoucher(e: WechatMiniprogram.CustomEvent<{ id: string }>) {
    try {
      const res = await getRepository().redeemVoucher(this.data.sceneId, e.detail.id);
      if (!res.ok) {
        wx.showToast({ title: res.error || '核销失败', icon: 'none' });
        return;
      }
      await this.refreshScene();
      wx.showToast({ title: '已撕下票根兑现约定', icon: 'success' });
    } catch (err) {
      wx.showToast({ title: err instanceof Error ? err.message : '核销失败，请重试', icon: 'none' });
    }
  },

  onDeleteContribution(e: WechatMiniprogram.CustomEvent<{ id: string }>) {
    wx.showModal({
      title: '收起这盏灯',
      content: '收起后将不再展示于小院中，确定收起吗？',
      confirmColor: '#C8362B',
      success: async (res) => {
        if (!res.confirm) return;
        try {
          await getRepository().deleteContribution(this.data.sceneId, e.detail.id);
          this.setData({ showReveal: false, activeRevealId: '' });
          await this.refreshScene();
          wx.showToast({ title: '已收进纸盒', icon: 'none' });
        } catch (err) {
          wx.showToast({ title: err instanceof Error ? err.message : '操作失败，请重试', icon: 'none' });
        }
      },
    });
  },

  async onReportContribution(e: WechatMiniprogram.CustomEvent<{ id: string }>) {
    try {
      await getRepository().reportContribution(this.data.sceneId, e.detail.id);
      wx.showToast({ title: '已记录举报，感谢维护小院净土', icon: 'none' });
    } catch {
      wx.showToast({ title: '举报提交失败，请稍后重试', icon: 'none' });
    }
  },

  onSwiperChange(e: WechatMiniprogram.SwiperChange) {
    const idx = Number(e.detail.current) || 0;
    if (idx !== this.data.currentPage) {
      triggerHaptic('light');
      this.setData({ currentPage: idx });
    }
  },

  onPrevPage() {
    if (this.data.currentPage <= 0) return;
    triggerHaptic('light');
    this.setData({ currentPage: this.data.currentPage - 1 });
  },

  onNextPage() {
    if (this.data.currentPage >= this.data.totalPages - 1) return;
    triggerHaptic('light');
    this.setData({ currentPage: this.data.currentPage + 1 });
  },

  onOpenFortune() {
    this.setData({ showFortune: true });
  },

  onCloseFortune() {
    this.setData({ showFortune: false });
  },

  onOpenPoster() {
    this.setData({ showPoster: true });
  },

  onClosePoster() {
    this.setData({ showPoster: false });
  },

  onGoKeepsakes() {
    wx.navigateTo({ url: '/pages/keepsakes/keepsakes' });
  },

  onGoSettings() {
    wx.navigateTo({ url: '/pages/settings/settings' });
  },

  onGoSetup() {
    wx.reLaunch({ url: '/pages/home/home?openSetup=1' });
  },

  onShareAppMessage() {
    const scene = this.data.scene;
    if (!scene) {
      return {
        title: '邀你一起点亮 2027 一院暖灯',
        path: '/pages/home/home',
        imageUrl: '/assets/share/share_cover.jpg',
      };
    }
    return {
      title: `快来帮「${scene.title}」点亮一盏新春花灯吧`,
      path: `/pages/space/space?sceneId=${encodeURIComponent(scene.id)}&inviteToken=${encodeURIComponent(scene.inviteToken)}`,
      imageUrl: '/assets/share/share_cover.jpg',
    };
  },

  onShareTimeline() {
    const scene = this.data.scene;
    return {
      title: scene ? `我的「${scene.title}」已亮起 ${this.data.atmosphere.count} 盏花灯，来挂一盏吧` : '2027 一院暖灯 · 邀你点亮新春花灯',
      query: scene ? `sceneId=${encodeURIComponent(scene.id)}&inviteToken=${encodeURIComponent(scene.inviteToken)}` : '',
      imageUrl: '/assets/share/share_cover.jpg',
    };
  },
});
