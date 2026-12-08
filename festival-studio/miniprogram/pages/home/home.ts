import { getRepository } from '../../services/repository';
import {
  COURTYARD_SKINS,
  DEFAULT_REVEAL_AT_MS,
  getLanternById,
} from '../../themes/lantern-2027';
import { getTemplateMeta, TEMPLATE_CATALOG } from '../../themes/registry';
import type { PublicContributionView, TemplateMeta, WorkSummary } from '../../types/domain';
import { formatCountdownText } from '../../utils/date';
import { triggerHaptic } from '../../utils/haptics';

const DEMO_LANTERNS: PublicContributionView[] = [
  { id: 'd0', pageIndex: 0, slotIndex: 0, lanternId: 'lantern_lion', lanternLabel: '醒狮小花灯', lanternImage: '/assets/lanterns/lantern_lion.png', senderDisplay: '示范', isAnonymous: false, hasVoucher: false, isLocked: true, message: null, voucher: null, createdAt: 0 },
  { id: 'd1', pageIndex: 0, slotIndex: 1, lanternId: 'lantern_sheep_2027', lanternLabel: '丁未小羊灯', lanternImage: '/assets/lanterns/lantern_sheep_2027.png', senderDisplay: '示范', isAnonymous: false, hasVoucher: false, isLocked: true, message: null, voucher: null, createdAt: 0 },
  { id: 'd2', pageIndex: 0, slotIndex: 2, lanternId: 'lantern_tanghulu', lanternLabel: '冰糖葫芦灯', lanternImage: '/assets/lanterns/lantern_tanghulu.png', senderDisplay: '示范', isAnonymous: false, hasVoucher: false, isLocked: true, message: null, voucher: null, createdAt: 0 },
  { id: 'd3', pageIndex: 0, slotIndex: 3, lanternId: 'lantern_hotpot', lanternLabel: '暖炉小火锅', lanternImage: '/assets/lanterns/lantern_hotpot.png', senderDisplay: '示范', isAnonymous: false, hasVoucher: true, isLocked: true, message: null, voucher: null, createdAt: 0 },
  { id: 'd4', pageIndex: 0, slotIndex: 5, lanternId: 'lantern_persimmon', lanternLabel: '暖橘柿子灯', lanternImage: '/assets/lanterns/lantern_persimmon.png', senderDisplay: '示范', isAnonymous: false, hasVoucher: false, isLocked: true, message: null, voucher: null, createdAt: 0 },
  { id: 'd5', pageIndex: 0, slotIndex: 7, lanternId: 'lantern_double_fish', lanternLabel: '双鱼莲花灯', lanternImage: '/assets/lanterns/lantern_double_fish.png', senderDisplay: '示范', isAnonymous: false, hasVoucher: false, isLocked: true, message: null, voucher: null, createdAt: 0 },
];

interface RecentWorkView {
  id: string;
  title: string;
  templateName: string;
  countText: string;
}

Page({
  data: {
    hasMyScene: false,
    recentWorks: [] as RecentWorkView[],
    templates: TEMPLATE_CATALOG as TemplateMeta[],
    demoSkinIndex: 0,
    demoSkinImage: COURTYARD_SKINS[0].image,
    demoSkinLabel: COURTYARD_SKINS[0].label,
    demoPlaque: '灯火可亲',
    demoLanterns: DEMO_LANTERNS,
    selectedDemoId: '',
    selectedDemoTip: '',
    countdownText: formatCountdownText(DEFAULT_REVEAL_AT_MS),
    showFortune: false,
    enableFireworks: true,
    reduceMotion: false,
  },

  onLoad() {
    try {
      wx.showShareMenu({
        withShareTicket: true,
        menus: ['shareAppMessage', 'shareTimeline'],
      });
    } catch {
      // ignore
    }
  },

  async onShow() {
    const repo = getRepository();
    const [works, prefs] = await Promise.all([repo.listMyWorks(), repo.getPreferences()]);
    const recentWorks: RecentWorkView[] = works.slice(0, 3).map((w: WorkSummary) => {
      const meta = getTemplateMeta(w.scene.templateType);
      return {
        id: w.scene.id,
        title: w.scene.title,
        templateName: meta.shortName,
        countText: `${w.contributionCount} ${meta.itemNoun}`,
      };
    });
    this.setData({
      hasMyScene: works.length > 0,
      recentWorks,
      countdownText: formatCountdownText(DEFAULT_REVEAL_AT_MS),
      enableFireworks: prefs.enableFireworks,
      reduceMotion: prefs.reduceMotion,
    });
  },

  onTapDemoLantern(e: WechatMiniprogram.CustomEvent<{ id: string }>) {
    const id = e.detail.id;
    const item = DEMO_LANTERNS.find((d) => d.id === id);
    if (!item) return;
    const asset = getLanternById(item.lanternId);
    this.setData({
      selectedDemoId: id,
      selectedDemoTip: `${asset.label} · ${asset.blessing}`,
    });
  },

  onDismissDemoTip() {
    this.setData({ selectedDemoId: '', selectedDemoTip: '' });
  },

  onCycleDemoSkin() {
    triggerHaptic('light');
    const nextIdx = (this.data.demoSkinIndex + 1) % COURTYARD_SKINS.length;
    const skin = COURTYARD_SKINS[nextIdx];
    this.setData({
      demoSkinIndex: nextIdx,
      demoSkinImage: skin.image,
      demoSkinLabel: skin.label,
    });
  },

  onPickTemplate(e: WechatMiniprogram.TouchEvent) {
    const type = String(e.currentTarget.dataset.type || 'ornament_stage');
    triggerHaptic('light');
    wx.navigateTo({ url: `/pages/setup/setup?template=${type}` });
  },

  async onOpenRecentWork(e: WechatMiniprogram.TouchEvent) {
    const id = String(e.currentTarget.dataset.id || '');
    if (!id) return;
    triggerHaptic('light');
    await getRepository().setMySceneId(id);
    wx.navigateTo({ url: `/pages/space/space?sceneId=${id}` });
  },

  onPrimaryAction() {
    triggerHaptic('light');
    if (this.data.hasMyScene) {
      wx.navigateTo({ url: '/pages/space/space' });
    } else {
      wx.navigateTo({ url: '/pages/setup/setup?template=ornament_stage' });
    }
  },

  onGoTheme() {
    triggerHaptic('light');
    wx.navigateTo({ url: '/pages/theme/theme' });
  },

  onGoKeepsakes() {
    triggerHaptic('light');
    wx.navigateTo({ url: '/pages/keepsakes/keepsakes' });
  },

  onOpenFortune() {
    triggerHaptic('light');
    this.setData({ showFortune: true });
  },

  onCloseFortune() {
    this.setData({ showFortune: false });
  },

  onShareAppMessage() {
    return {
      title: '岁时暖灯 · 和在乎的人一起封存节日信笺与花灯',
      path: '/pages/home/home',
      imageUrl: '/assets/share/share_cover.jpg',
    };
  },

  onShareTimeline() {
    return {
      title: '岁时暖灯 · 节日互动小院、时光胶囊与手写信笺',
      imageUrl: '/assets/share/share_cover.jpg',
    };
  },
});
