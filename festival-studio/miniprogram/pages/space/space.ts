import type { IAppOption } from '../../app';
import { getSceneService } from '../../services/sceneService';
import { getSkinById } from '../../themes/lantern-2027';
import type {
  AtmosphereInfo,
  PublicContributionView,
  SceneRecord,
  UserPreferences,
  ViewerRole,
} from '../../types/domain';
import { formatUnlockDateLabel } from '../../utils/date';

Page({
  data: {
    headTopPx: 98,
    sceneId: '',
    scene: null as SceneRecord | null,
    skinImage: '/assets/scenes/scene_plum_courtyard.png',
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
    viewerRole: 'owner' as ViewerRole,
    prefs: {
      enableFireworks: true,
      reduceMotion: false,
      enableSound: false,
      mockViewerRole: 'owner',
      mockForceUnlocked: false,
    } as UserPreferences,
    statusMessage: '院子刚支好，等第一位朋友来点灯。',
    unlockDateLabel: '2027.02.05 20:00',
    justLitSlot: -1,
    pendingSlotIndex: -1,
    pendingDrawingPath: '',
    showComposer: false,
    showHandDraw: false,
    showReveal: false,
    showFortune: false,
    showPoster: false,
    selectedContribution: null as PublicContributionView | null,
  },

  onLoad(options: Record<string, string | undefined>) {
    const app = getApp<IAppOption>();
    if (app && app.globalData && app.globalData.navMetrics) {
      this.setData({ headTopPx: app.globalData.navMetrics.totalHeight + 6 });
    }
    const svc = getSceneService();
    const incomingId = options.sceneId || svc.getMySceneId() || '';
    this.setData({ sceneId: incomingId });

    // If opened via invite link token, validate token and enter visitor mode
    if (options.sceneId && options.inviteToken) {
      const valid = svc.validateInvite(options.sceneId, options.inviteToken);
      if (!valid) {
        wx.showToast({ title: '该邀请链接已由院主撤销', icon: 'none' });
      } else {
        svc.updatePreferences({ mockViewerRole: 'visitor' });
      }
    }
  },

  onShow() {
    this.refreshScene();
  },

  refreshScene() {
    const svc = getSceneService();
    const prefs = svc.getPreferences();
    const targetId = this.data.sceneId || svc.getMySceneId() || '';
    if (!targetId) {
      this.setData({ scene: null, prefs });
      return;
    }

    try {
      const view = svc.getSceneView(targetId, prefs.mockViewerRole);
      const skin = getSkinById(view.scene.skinId);
      const unlockLabel = formatUnlockDateLabel(view.scene.revealAt);
      const safePage = Math.min(this.data.currentPage, Math.max(0, view.totalPages - 1));

      let statusMessage = '院子刚支好，等第一位朋友来点灯。';
      if (view.contributions.length > 0) {
        statusMessage = view.isUnlocked
          ? `灯签已解封，轻点 ${view.contributions.length} 盏花灯读心里话。`
          : `已有 ${view.contributions.length} 位朋友点亮灯火 · ${unlockLabel} 拆签`;
      }

      this.setData({
        sceneId: targetId,
        scene: view.scene,
        skinImage: skin.image,
        atmosphere: view.atmosphere,
        contributions: view.contributions,
        totalPages: view.totalPages,
        currentPage: safePage,
        viewerRole: prefs.mockViewerRole,
        prefs,
        statusMessage,
        unlockDateLabel: unlockLabel,
      });
    } catch {
      this.setData({ scene: null, prefs });
    }
  },

  onSelectLantern(e: WechatMiniprogram.CustomEvent<{ id: string }>) {
    const id = e.detail.id;
    const found = this.data.contributions.find((c) => c.id === id) || null;
    if (!found) return;
    this.setData({
      selectedContribution: found,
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

  onTapSubAction() {
    if (this.data.viewerRole === 'visitor') {
      wx.navigateTo({ url: '/pages/setup/setup' });
      return;
    }
    this.onOpenComposer();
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
    this.setData({
      pendingDrawingPath: e.detail.tempFilePath,
      showHandDraw: false,
    });
    wx.showToast({ title: '已印上素宣灯面', icon: 'success' });
  },

  onSubmitLantern(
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
    const svc = getSceneService();
    const res = svc.addContribution({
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

    if (!res.ok || !res.contribution) {
      wx.showToast({ title: res.error || '挂灯失败，请重试', icon: 'none' });
      return;
    }

    const litSlot = res.contribution.slotIndex;
    const litPage = res.contribution.pageIndex;
    this.setData({
      showComposer: false,
      pendingDrawingPath: '',
      currentPage: litPage,
      justLitSlot: litSlot,
    });
    this.refreshScene();
    wx.showToast({ title: '灯亮啦，暖意已留小院', icon: 'success' });

    setTimeout(() => {
      this.setData({ justLitSlot: -1 });
    }, 1000);
  },

  onCloseReveal() {
    this.setData({ showReveal: false });
  },

  onRedeemVoucher(e: WechatMiniprogram.CustomEvent<{ id: string }>) {
    const svc = getSceneService();
    const res = svc.redeemVoucher(this.data.sceneId, e.detail.id);
    if (!res.ok) {
      wx.showToast({ title: res.error || '核销失败', icon: 'none' });
      return;
    }
    this.refreshScene();
    const updated = this.data.contributions.find((c) => c.id === e.detail.id) || null;
    this.setData({ selectedContribution: updated });
    wx.showToast({ title: '已撕下票根兑现约定', icon: 'success' });
  },

  onDeleteContribution(e: WechatMiniprogram.CustomEvent<{ id: string }>) {
    wx.showModal({
      title: '收起这盏灯',
      content: '收起后将不再展示于小院中，确定收起吗？',
      confirmColor: '#C8362B',
      success: (res) => {
        if (!res.confirm) return;
        getSceneService().deleteContribution(this.data.sceneId, e.detail.id);
        this.setData({ showReveal: false, selectedContribution: null });
        this.refreshScene();
        wx.showToast({ title: '已收进纸盒', icon: 'none' });
      },
    });
  },

  onReportContribution(e: WechatMiniprogram.CustomEvent<{ id: string }>) {
    getSceneService().reportContribution(this.data.sceneId, e.detail.id);
    wx.showToast({ title: '已记录举报，感谢维护小院净土', icon: 'none' });
  },

  onPrevPage() {
    if (this.data.currentPage <= 0) return;
    this.setData({ currentPage: this.data.currentPage - 1 });
  },

  onNextPage() {
    if (this.data.currentPage >= this.data.totalPages - 1) return;
    this.setData({ currentPage: this.data.currentPage + 1 });
  },

  onQuickToggleRole() {
    const nextRole: ViewerRole = this.data.viewerRole === 'owner' ? 'visitor' : 'owner';
    getSceneService().updatePreferences({ mockViewerRole: nextRole });
    this.refreshScene();
    wx.showToast({
      title: nextRole === 'visitor' ? '已切至好友点灯视角' : '已切回院主视角',
      icon: 'none',
    });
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
    wx.navigateTo({ url: '/pages/setup/setup' });
  },

  onShareAppMessage() {
    const scene = this.data.scene;
    if (!scene) {
      return {
        title: '邀你一起点亮 2027 一院暖灯',
        path: '/pages/home/home',
      };
    }
    return {
      title: `快来帮「${scene.title}」点亮一盏新春花灯吧`,
      path: `/pages/space/space?sceneId=${encodeURIComponent(scene.id)}&inviteToken=${encodeURIComponent(scene.inviteToken)}`,
    };
  },
});
