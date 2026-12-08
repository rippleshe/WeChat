import { getSceneService } from '../../services/sceneService';
import { CROSS_FESTIVAL_CATALOG } from '../../themes/lantern-2027';
import type { PublicContributionView } from '../../types/domain';
import { formatUnlockDateLabel } from '../../utils/date';

interface VoucherListItem {
  contributionId: string;
  senderDisplay: string;
  title: string;
  note: string;
  status: 'active' | 'redeemed';
}

Page({
  data: {
    activeTab: 'letters' as 'letters' | 'vouchers' | 'festivals',
    sceneId: '',
    isUnlocked: false,
    unlockDateLabel: '2027.02.05 20:00',
    letters: [] as PublicContributionView[],
    vouchers: [] as VoucherListItem[],
    festivals: CROSS_FESTIVAL_CATALOG,
    showReveal: false,
    selectedLetter: null as PublicContributionView | null,
  },

  onShow() {
    this.loadData();
  },

  loadData() {
    const svc = getSceneService();
    const sceneId = svc.getMySceneId();
    if (!sceneId) {
      this.setData({ sceneId: '', letters: [], vouchers: [], isUnlocked: false });
      return;
    }

    const view = svc.getSceneView(sceneId, 'owner');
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
    });
  },

  onSwitchTab(e: WechatMiniprogram.TouchEvent) {
    const tab = String(e.currentTarget.dataset.tab || 'letters') as 'letters' | 'vouchers' | 'festivals';
    this.setData({ activeTab: tab });
  },

  onTapLetter(e: WechatMiniprogram.TouchEvent) {
    const id = String(e.currentTarget.dataset.id || '');
    const found = this.data.letters.find((l) => l.id === id) || null;
    if (!found) return;
    this.setData({ selectedLetter: found, showReveal: true });
  },

  onCloseReveal() {
    this.setData({ showReveal: false });
  },

  onTearVoucher(e: WechatMiniprogram.TouchEvent) {
    const id = String(e.currentTarget.dataset.id || '');
    this.redeemById(id);
  },

  onRedeemFromModal(e: WechatMiniprogram.CustomEvent<{ id: string }>) {
    this.redeemById(e.detail.id);
  },

  redeemById(contributionId: string) {
    const res = getSceneService().redeemVoucher(this.data.sceneId, contributionId);
    if (!res.ok) {
      wx.showToast({ title: res.error || '核销失败', icon: 'none' });
      return;
    }
    this.loadData();
    const updated = this.data.letters.find((l) => l.id === contributionId) || null;
    this.setData({ selectedLetter: updated });
    wx.showToast({ title: '已撕票兑现这份约定', icon: 'success' });
  },

  onDeleteFromModal(e: WechatMiniprogram.CustomEvent<{ id: string }>) {
    getSceneService().deleteContribution(this.data.sceneId, e.detail.id);
    this.setData({ showReveal: false, selectedLetter: null });
    this.loadData();
    wx.showToast({ title: '已收起', icon: 'none' });
  },

  onReportFromModal(e: WechatMiniprogram.CustomEvent<{ id: string }>) {
    getSceneService().reportContribution(this.data.sceneId, e.detail.id);
    wx.showToast({ title: '已记录举报', icon: 'none' });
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

  onGoSpace() {
    if (this.data.sceneId) {
      wx.navigateTo({ url: '/pages/space/space' });
    } else {
      wx.navigateTo({ url: '/pages/setup/setup' });
    }
  },

  onCreateGroupSpace() {
    wx.navigateTo({ url: '/pages/setup/setup?mode=group' });
  },
});
