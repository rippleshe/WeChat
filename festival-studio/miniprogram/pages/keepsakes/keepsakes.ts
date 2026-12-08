import { getRepository } from '../../services/repository';
import { CROSS_FESTIVAL_CATALOG } from '../../themes/lantern-2027';
import type { PublicContributionView, SceneRecord } from '../../types/domain';
import { formatUnlockDateLabel } from '../../utils/date';
import { triggerHaptic } from '../../utils/haptics';

interface VoucherListItem {
  contributionId: string;
  senderDisplay: string;
  title: string;
  note: string;
  status: 'active' | 'redeemed';
}

Page({
  data: {
    activeTab: 'letters' as 'letters' | 'vouchers' | 'archives',
    sceneId: '',
    isUnlocked: false,
    unlockDateLabel: '2027.02.05 20:00',
    letters: [] as PublicContributionView[],
    vouchers: [] as VoucherListItem[],
    myScenes: [] as Array<SceneRecord & { count: number }>,
    festivals: CROSS_FESTIVAL_CATALOG,
    showReveal: false,
    activeRevealId: '',
  },

  onShow() {
    void this.loadData();
  },

  async loadData() {
    try {
      const repo = getRepository();
      const [sceneId, myScenes] = await Promise.all([repo.getMySceneId(), repo.getAllMyScenes()]);
      if (!sceneId) {
        this.setData({ sceneId: '', letters: [], vouchers: [], myScenes, isUnlocked: false });
        return;
      }

      const view = await repo.getSceneView(sceneId, 'owner');
      const vouchers: VoucherListItem[] = [];
      for (const c of view.contributions) {
        if (!c.isLocked && c.voucher) {
          vouchers.push({
            contributionId: c.id,
            senderDisplay: c.senderDisplay,
            title: c.voucher.title,
            note: c.voucher.note,
            status: c.voucher.status,
          });
        }
      }

      this.setData({
        sceneId,
        isUnlocked: view.isUnlocked,
        unlockDateLabel: formatUnlockDateLabel(view.scene.revealAt),
        letters: view.contributions,
        vouchers,
        myScenes,
      });
    } catch {
      wx.showToast({ title: '加载收藏失败，请稍后重试', icon: 'none' });
    }
  },

  onSwitchTab(e: WechatMiniprogram.TouchEvent) {
    const tab = String(e.currentTarget.dataset.tab || 'letters') as 'letters' | 'vouchers' | 'archives';
    triggerHaptic('light');
    this.setData({ activeTab: tab });
  },

  async onTapLetter(e: WechatMiniprogram.TouchEvent) {
    const id = String(e.currentTarget.dataset.id || '');
    if (!id) return;
    triggerHaptic('light');
    if (this.data.isUnlocked && this.data.sceneId) {
      await getRepository().markContributionOpened(this.data.sceneId, id);
      await this.loadData();
    }
    this.setData({ activeRevealId: id, showReveal: true });
  },

  async onUnsealFromModal(e: WechatMiniprogram.CustomEvent<{ id: string }>) {
    if (!this.data.sceneId) return;
    await getRepository().markContributionOpened(this.data.sceneId, e.detail.id);
    await this.loadData();
  },

  onCloseReveal() {
    this.setData({ showReveal: false });
  },

  onTearVoucher(e: WechatMiniprogram.TouchEvent) {
    const id = String(e.currentTarget.dataset.id || '');
    triggerHaptic('medium');
    void this.redeemById(id);
  },

  onRedeemFromModal(e: WechatMiniprogram.CustomEvent<{ id: string }>) {
    void this.redeemById(e.detail.id);
  },

  async redeemById(contributionId: string) {
    try {
      const res = await getRepository().redeemVoucher(this.data.sceneId, contributionId);
      if (!res.ok) {
        wx.showToast({ title: res.error || '核销失败', icon: 'none' });
        return;
      }
      await this.loadData();
      wx.showToast({ title: '已撕票兑现这份约定', icon: 'success' });
    } catch {
      wx.showToast({ title: '核销失败，请稍后重试', icon: 'none' });
    }
  },

  async onDeleteFromModal(e: WechatMiniprogram.CustomEvent<{ id: string }>) {
    try {
      await getRepository().deleteContribution(this.data.sceneId, e.detail.id);
      this.setData({ showReveal: false, activeRevealId: '' });
      await this.loadData();
      wx.showToast({ title: '已收起', icon: 'none' });
    } catch {
      wx.showToast({ title: '操作失败，请稍后重试', icon: 'none' });
    }
  },

  async onReportFromModal(e: WechatMiniprogram.CustomEvent<{ id: string }>) {
    try {
      await getRepository().reportContribution(this.data.sceneId, e.detail.id);
      wx.showToast({ title: '已记录举报', icon: 'none' });
    } catch {
      wx.showToast({ title: '举报失败，请稍后重试', icon: 'none' });
    }
  },

  onTapFestival(e: WechatMiniprogram.TouchEvent) {
    const active = Boolean(e.currentTarget.dataset.active);
    const title = String(e.currentTarget.dataset.title || '');
    if (active) {
      this.onGoSpace();
    } else {
      wx.showToast({ title: `「${title}」随节气档期开放`, icon: 'none' });
    }
  },

  async onSwitchArchive(e: WechatMiniprogram.TouchEvent) {
    const id = String(e.currentTarget.dataset.id || '');
    if (!id) return;
    triggerHaptic('light');
    await getRepository().switchMyScene(id);
    wx.reLaunch({ url: '/pages/space/space' });
  },

  onCreateNewArchive() {
    wx.reLaunch({ url: '/pages/home/home?openSetup=1' });
  },

  onGoSpace() {
    if (this.data.sceneId) {
      wx.navigateTo({ url: '/pages/space/space' });
    } else {
      wx.reLaunch({ url: '/pages/home/home?openSetup=1' });
    }
  },

  onCreateGroupSpace() {
    wx.reLaunch({ url: '/pages/home/home?openSetup=1&mode=group' });
  },
});
