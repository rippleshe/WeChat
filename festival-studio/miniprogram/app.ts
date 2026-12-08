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
    const win = wx.getWindowInfo();
    const menu = wx.getMenuButtonBoundingClientRect();
    const statusBarHeight = win.statusBarHeight || 44;
    const gap = Math.max(4, menu.top - statusBarHeight);
    const navBarHeight = menu.height + gap * 2;
    return {
      statusBarHeight,
      navBarHeight,
      totalHeight: statusBarHeight + navBarHeight,
      capsuleRightGap: win.windowWidth - menu.left + 8,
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
  },
});
