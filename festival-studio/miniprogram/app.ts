import { initCloudIfConfigured } from './services/repository';

export interface NavMetrics {
  statusBarHeight: number;
  navBarHeight: number;
  totalHeight: number;
  capsuleRightGap: number;
}

export interface IAppOption {
  globalData: {
    navMetrics: NavMetrics;
    cloudReady: boolean;
  };
}

function measureNavMetrics(): NavMetrics {
  try {
    let statusBarHeight = 44;
    let windowWidth = 390;

    if (typeof wx.getWindowInfo === 'function') {
      const win = wx.getWindowInfo();
      statusBarHeight = win.statusBarHeight || 44;
      windowWidth = win.windowWidth || 390;
    } else if (typeof wx.getSystemInfoSync === 'function') {
      const sys = wx.getSystemInfoSync();
      statusBarHeight = sys.statusBarHeight || 44;
      windowWidth = sys.windowWidth || 390;
    }

    const menu = wx.getMenuButtonBoundingClientRect();
    const gap = Math.max(4, menu.top - statusBarHeight);
    const navBarHeight = menu.height + gap * 2;
    return {
      statusBarHeight,
      navBarHeight,
      totalHeight: statusBarHeight + navBarHeight,
      capsuleRightGap: Math.max(96, windowWidth - menu.left + 8),
    };
  } catch {
    return {
      statusBarHeight: 44,
      navBarHeight: 44,
      totalHeight: 88,
      capsuleRightGap: 100,
    };
  }
}

App<IAppOption>({
  globalData: {
    navMetrics: {
      statusBarHeight: 44,
      navBarHeight: 44,
      totalHeight: 88,
      capsuleRightGap: 100,
    },
    cloudReady: false,
  },

  onLaunch() {
    this.globalData.navMetrics = measureNavMetrics();
    this.globalData.cloudReady = initCloudIfConfigured();
  },
});
