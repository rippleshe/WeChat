import type { IAppOption } from '../../app';

Component({
  options: {
    multipleSlots: true,
    styleIsolation: 'apply-shared',
  },

  properties: {
    title: { type: String, value: '' },
    theme: { type: String, value: 'paper' }, // 'paper' | 'night'
    showBack: { type: Boolean, value: false },
    fixed: { type: Boolean, value: true },
    placeholder: { type: Boolean, value: true },
  },

  data: {
    statusBarHeight: 44,
    navBarHeight: 44,
    totalHeight: 88,
    capsuleRightGap: 100,
  },

  lifetimes: {
    attached() {
      const app = getApp<IAppOption>();
      if (app && app.globalData && app.globalData.navMetrics) {
        this.setData({ ...app.globalData.navMetrics });
      }
    },
  },

  methods: {
    onBack() {
      const pages = getCurrentPages();
      if (pages.length > 1) {
        wx.navigateBack();
      } else {
        wx.reLaunch({ url: '/pages/home/home' });
      }
    },
  },
});
