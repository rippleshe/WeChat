import { getTemplateMeta, THEME_REGISTRY } from '../../themes/registry';
import type { ThemeDefinition } from '../../types/domain';
import { triggerHaptic } from '../../utils/haptics';

interface ThemeCardView extends ThemeDefinition {
  defaultTemplateLabel: string;
}

Page({
  data: {
    themes: THEME_REGISTRY.map((t) => ({
      ...t,
      defaultTemplateLabel: getTemplateMeta(t.defaultTemplate).name,
    })) as ThemeCardView[],
  },

  onUseTheme(e: WechatMiniprogram.TouchEvent) {
    const id = String(e.currentTarget.dataset.id || '');
    const active = Boolean(e.currentTarget.dataset.active);
    const tpl = String(e.currentTarget.dataset.template || 'ornament_stage');
    triggerHaptic('light');
    if (!active) {
      wx.showToast({ title: '该节气主题筹备中，敬请期待', icon: 'none' });
      return;
    }
    wx.navigateTo({ url: `/pages/setup/setup?template=${tpl}&theme=${id}` });
  },
});
