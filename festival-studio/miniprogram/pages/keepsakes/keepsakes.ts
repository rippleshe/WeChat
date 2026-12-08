import { getRepository } from '../../services/repository';
import { getTemplateMeta, getThemeById } from '../../themes/registry';
import type { PublicContributionView, WorkSummary } from '../../types/domain';
import { formatUnlockDateLabel } from '../../utils/date';
import { triggerHaptic } from '../../utils/haptics';

type KeepsakeTab = 'works' | 'letters' | 'vouchers';

interface WorkRowView {
  id: string;
  title: string;
  plaque: string;
  templateCode: string;
  templateName: string;
  themeTitle: string;
  countText: string;
  statusText: string;
  isUnlocked: boolean;
}

interface VoucherItemView {
  contributionId: string;
  senderDisplay: string;
  title: string;
  note: string;
  status: 'active' | 'redeemed';
}

Page({
  data: {
    activeTab: 'works' as KeepsakeTab,
    works: [] as WorkRowView[],
    sceneId: '',
    isUnlocked: false,
    unlockDateLabel: '',
    letters: [] as PublicContributionView[],
    vouchers: [] as VoucherItemView[],
    showReveal: false,
    activeRevealId: '',
  },

  onShow() {
    this.loadData();
  },

  async loadData() {
    const repo = getRepository();
    const [rawWorks, myId] = await Promise.all([repo.listMyWorks(), repo.getMySceneId()]);
    const works: WorkRowView[] = rawWorks.map((w: WorkSummary) => {
      const tpl = getTemplateMeta(w.scene.templateType);
      const theme = getThemeById(w.scene.themeId);
      return {
        id: w.scene.id,
        title: w.scene.title,
        plaque: w.scene.plaque,
        templateCode: tpl.code,
        templateName: tpl.name,
        themeTitle: theme.title,
        countText: `${w.contributionCount} ${tpl.itemNoun}`,
        statusText: w.isUnlocked ? '已启封' : '封存中',
        isUnlocked: w.isUnlocked,
      };
    });

    if (!myId) {
      this.setData({ works, sceneId: '', letters: [], vouchers: [] });
      return;
    }

    try {
      const view = await repo.getSceneView(myId, 'owner');
      const vouchers: VoucherItemView[] = view.contributions
        .filter((c) => Boolean(c.voucher))
        .map((c) => ({
          contributionId: c.id,
          senderDisplay: c.senderDisplay,
          title: c.voucher!.title,
          note: c.voucher!.note,
          status: c.voucher!.status,
        }));

      this.setData({
        works,
        sceneId: myId,
        isUnlocked: view.isUnlocked,
        unlockDateLabel: formatUnlockDateLabel(view.scene.revealAt),
        letters: view.contributions,
        vouchers,
      });
    } catch {
      this.setData({ works, sceneId: '', letters: [], vouchers: [] });
    }
  },

  onSwitchTab(e: WechatMiniprogram.TouchEvent) {
    const tab = (e.currentTarget.dataset.tab as KeepsakeTab) || 'works';
    this.setData({ activeTab: tab });
  },

  async onOpenWork(e: WechatMiniprogram.TouchEvent) {
    const id = String(e.currentTarget.dataset.id || '');
    if (!id) return;
    triggerHaptic('light');
    await getRepository().setMySceneId(id);
    wx.navigateTo({ url: `/pages/space/space?sceneId=${id}` });
  },

  onCreateNew() {
    triggerHaptic('light');
    wx.navigateTo({ url: '/pages/setup/setup' });
  },

  onGoTheme() {
    triggerHaptic('light');
    wx.navigateTo({ url: '/pages/theme/theme' });
  },

  onTapLetter(e: WechatMiniprogram.TouchEvent) {
    const id = String(e.currentTarget.dataset.id || '');
    if (!id) return;
    triggerHaptic('light');
    this.setData({ activeRevealId: id, showReveal: true });
  },

  onCloseReveal() {
    this.setData({ showReveal: false });
  },

  async onTearVoucher(e: WechatMiniprogram.TouchEvent) {
    const id = String(e.currentTarget.dataset.id || '');
    if (!id || !this.data.sceneId) return;
    const res = await getRepository().redeemVoucher(this.data.sceneId, id);
    if (!res.ok) {
      wx.showToast({ title: res.error || '核销失败', icon: 'none' });
      return;
    }
    triggerHaptic('medium');
    await this.loadData();
    wx.showToast({ title: '已撕下票根兑现约定', icon: 'success' });
  },

  async onRedeemFromModal(e: WechatMiniprogram.CustomEvent<{ id: string }>) {
    const res = await getRepository().redeemVoucher(this.data.sceneId, e.detail.id);
    if (res.ok) {
      await this.loadData();
      wx.showToast({ title: '已撕票兑现', icon: 'success' });
    }
  },

  async onDeleteFromModal(e: WechatMiniprogram.CustomEvent<{ id: string }>) {
    await getRepository().deleteContribution(this.data.sceneId, e.detail.id);
    this.setData({ showReveal: false, activeRevealId: '' });
    await this.loadData();
    wx.showToast({ title: '已收起', icon: 'none' });
  },

  async onReportFromModal(e: WechatMiniprogram.CustomEvent<{ id: string }>) {
    await getRepository().reportContribution(this.data.sceneId, e.detail.id);
    wx.showToast({ title: '已记录举报', icon: 'none' });
  },
});
