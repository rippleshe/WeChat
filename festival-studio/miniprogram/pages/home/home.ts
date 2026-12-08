import type { IAppOption } from '../../app';
import { getRepository } from '../../services/repository';
import {
  COURTYARD_SKINS,
  DEFAULT_REVEAL_AT_MS,
  getLanternById,
} from '../../themes/lantern-2027';
import type { PublicContributionView } from '../../types/domain';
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

Page({
  data: {
    headTopPx: 98,
    hasMyScene: false,
    demoSkinIndex: 0,
    demoSkinId: COURTYARD_SKINS[0].id,
    demoSkinImage: COURTYARD_SKINS[0].image,
    demoSkinLabel: COURTYARD_SKINS[0].label,
    demoPlaque: '灯火可亲',
    demoLanterns: DEMO_LANTERNS,
    selectedDemoId: '',
    selectedDemoTip: '',
    countdownText: formatCountdownText(DEFAULT_REVEAL_AT_MS),
    showSetupSheet: false,
    setupInitialMode: 'personal',
    showFortune: false,
    enableFireworks: true,
    reduceMotion: false,
  },

  onLoad(options?: Record<string, string | undefined>) {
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
      this.setData({ headTopPx: app.globalData.navMetrics.totalHeight + 10 });
    }
    if (options && options.openSetup === '1') {
      this.setData({
        showSetupSheet: true,
        setupInitialMode: options.mode === 'group' ? 'group' : 'personal',
      });
    }
  },

  async onShow() {
    try {
      const repo = getRepository();
      const [myId, prefs] = await Promise.all([repo.getMySceneId(), repo.getPreferences()]);
      this.setData({
        hasMyScene: Boolean(myId),
        countdownText: formatCountdownText(DEFAULT_REVEAL_AT_MS),
        enableFireworks: prefs.enableFireworks,
        reduceMotion: prefs.reduceMotion,
      });
    } catch {
      this.setData({
        countdownText: formatCountdownText(DEFAULT_REVEAL_AT_MS),
      });
    }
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
      demoSkinId: skin.id,
      demoSkinImage: skin.image,
      demoSkinLabel: skin.label,
    });
  },

  onPrimaryAction() {
    triggerHaptic('light');
    if (this.data.hasMyScene) {
      wx.navigateTo({ url: '/pages/space/space' });
    } else {
      this.setData({ showSetupSheet: true, setupInitialMode: 'personal', selectedDemoTip: '' });
    }
  },

  onEnterMySpace() {
    wx.navigateTo({ url: '/pages/space/space' });
  },

  onGoSetup() {
    triggerHaptic('light');
    this.setData({ showSetupSheet: true, setupInitialMode: 'personal', selectedDemoTip: '' });
  },

  onPreviewSetup(e: WechatMiniprogram.CustomEvent<{ skinId: string; skinImage: string; skinLabel: string; plaque: string }>) {
    const { skinId, skinImage, skinLabel, plaque } = e.detail;
    const idx = COURTYARD_SKINS.findIndex((s) => s.id === skinId);
    this.setData({
      demoSkinIndex: idx >= 0 ? idx : 0,
      demoSkinId: skinId,
      demoSkinImage: skinImage,
      demoSkinLabel: skinLabel,
      demoPlaque: plaque,
    });
  },

  onCloseSetupSheet() {
    this.setData({ showSetupSheet: false });
  },

  onSetupCreated() {
    this.setData({ showSetupSheet: false, hasMyScene: true });
    setTimeout(() => {
      wx.navigateTo({ url: '/pages/space/space' });
    }, 240);
  },

  onGoKeepsakes() {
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
      title: '邀你一起点亮 2027 一院暖灯，除夕夜拆灯签',
      path: '/pages/home/home',
      imageUrl: '/assets/share/share_cover.jpg',
    };
  },

  onShareTimeline() {
    return {
      title: '2027 一院暖灯：和在乎的人一起点亮新春花灯',
      imageUrl: '/assets/share/share_cover.jpg',
    };
  },
});
