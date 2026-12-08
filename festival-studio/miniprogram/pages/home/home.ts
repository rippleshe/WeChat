import { getRepository } from '../../services/repository';
import {
  COURTYARD_SKINS,
  DEFAULT_REVEAL_AT_MS,
  getLanternById,
} from '../../themes/lantern-2027';
import type { PublicContributionView, TemplateType } from '../../types/domain';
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

interface GalleryStory {
  type: TemplateType;
  title: string;
  whisper: string;
  cta: string;
  usePineBtn: boolean;
}

const STORIES: GalleryStory[] = [
  {
    type: 'ornament_stage',
    title: '一院暖灯',
    whisper: '和在乎的人共挂花灯，除夕夜一同启封',
    cta: '布置我的新春灯院',
    usePineBtn: false,
  },
  {
    type: 'time_capsule',
    title: '时光胶囊',
    whisper: '把此刻封进牛皮漆匣，留给未来的重逢',
    cta: '封存一枚时光胶囊',
    usePineBtn: true,
  },
  {
    type: 'greeting_card',
    title: '手写信笺',
    whisper: '牛皮纸封与古金内衬，寄出一页纸质心意',
    cta: '写一封手写信笺',
    usePineBtn: false,
  },
  {
    type: 'co_memory_book',
    title: '共同纪念册',
    whisper: '邀宿舍与好友各自落笔，装订成一册长留',
    cta: '开启共同纪念册',
    usePineBtn: true,
  },
];

Page({
  data: {
    stories: STORIES,
    activeIndex: 0,
    currentStory: STORIES[0],
    myWorksCount: 0,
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
    this.setData({
      myWorksCount: works.length,
      countdownText: formatCountdownText(DEFAULT_REVEAL_AT_MS),
      enableFireworks: prefs.enableFireworks,
      reduceMotion: prefs.reduceMotion,
    });
  },

  onStoryChange(e: WechatMiniprogram.SwiperChange) {
    const idx = Number(e.detail.current) || 0;
    const story = STORIES[idx] || STORIES[0];
    this.setData({
      activeIndex: idx,
      currentStory: story,
      selectedDemoTip: '',
    });
  },

  onTapDot(e: WechatMiniprogram.TouchEvent) {
    const idx = Number(e.currentTarget.dataset.idx) || 0;
    if (idx === this.data.activeIndex) return;
    this.setData({
      activeIndex: idx,
      currentStory: STORIES[idx] || STORIES[0],
      selectedDemoTip: '',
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

  onPrimaryAction() {
    triggerHaptic('light');
    const story = this.data.currentStory;
    wx.navigateTo({ url: `/pages/setup/setup?template=${story.type}` });
  },

  onEnterMySpace() {
    triggerHaptic('light');
    wx.navigateTo({ url: '/pages/space/space' });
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
      title: '岁时暖灯 · 把此刻的温柔封进一页纸里',
      path: '/pages/home/home',
      imageUrl: '/assets/share/share_cover.jpg',
    };
  },

  onShareTimeline() {
    return {
      title: '岁时暖灯 · 节日画卷、时光胶囊与手写信笺',
      imageUrl: '/assets/share/share_cover.jpg',
    };
  },
});
