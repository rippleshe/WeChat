import { getRepository } from '../../services/repository';
import { UNLOCK_TIME_PRESETS } from '../../themes/lantern-2027';
import { getTemplateMeta, getThemeById, TEMPLATE_CATALOG } from '../../themes/registry';
import type { SceneMode, TemplateMeta, TemplateType, ThemeStyleVariant } from '../../types/domain';
import { triggerHaptic } from '../../utils/haptics';

type StudioTab = 'style' | 'plaque' | 'custom';

Page({
  data: {
    templates: TEMPLATE_CATALOG as TemplateMeta[],
    templateType: 'ornament_stage' as TemplateType,
    templateName: '节日装饰',
    themeId: 'lantern_courtyard_2027',
    activeTab: 'style' as StudioTab,
    mode: 'personal' as SceneMode,
    title: '我的新春灯院',
    plaque: '灯火可亲',
    variantId: 'scene_plum_courtyard',
    variants: [] as ThemeStyleVariant[],
    currentVariant: null as ThemeStyleVariant | null,
    plaques: [] as string[],
    unlockLabels: UNLOCK_TIME_PRESETS.map((p) => p.label),
    unlockPresetIndex: 0,
    withStarterDemo: true,
    ctaLabel: '就选这幅 · 点亮小院',
  },

  onLoad(options: Record<string, string | undefined>) {
    const templateType = (options.template as TemplateType) || 'ornament_stage';
    const tpl = getTemplateMeta(templateType);
    const themeId = options.theme || tpl.defaultThemeId;
    const mode: SceneMode = options.mode === 'group' ? 'group' : tpl.defaultMode;
    this.applyTemplateAndTheme(templateType, themeId, mode);
  },

  applyTemplateAndTheme(templateType: TemplateType, themeId: string, modeOverride?: SceneMode) {
    const tpl = getTemplateMeta(templateType);
    const theme = getThemeById(themeId || tpl.defaultThemeId);
    const firstVar = theme.variants[0] || {
      id: 'default',
      label: '白練宣纸',
      subtitle: '温润纸面',
      surfaceHex: '#FCFAF2',
      accentHex: '#AB372F',
      inkHex: '#373C38',
    };
    const isImmediateDefault = templateType === 'greeting_card';
    const ctaMap: Record<TemplateType, string> = {
      ornament_stage: '就选这幅 · 点亮小院',
      time_capsule: '封存这枚时光胶囊',
      greeting_card: '装入这封手写信笺',
      co_memory_book: '装订这本共同纪念册',
    };
    this.setData({
      templateType,
      templateName: tpl.name,
      themeId: theme.id,
      activeTab: 'style',
      mode: modeOverride || tpl.defaultMode,
      title: `我的${theme.title}`,
      plaque: theme.defaultPlaque,
      variants: theme.variants,
      variantId: firstVar.id,
      currentVariant: firstVar,
      plaques: theme.plaques,
      unlockPresetIndex: isImmediateDefault ? UNLOCK_TIME_PRESETS.length - 1 : 0,
      ctaLabel: ctaMap[templateType] || '立即开启',
    });
  },

  onSwitchTab(e: WechatMiniprogram.TouchEvent) {
    const tab = (e.currentTarget.dataset.tab as StudioTab) || 'style';
    this.setData({ activeTab: tab });
  },

  onPickTemplate(e: WechatMiniprogram.TouchEvent) {
    const type = String(e.currentTarget.dataset.type || 'ornament_stage') as TemplateType;
    if (type === this.data.templateType) return;
    triggerHaptic('light');
    const tpl = getTemplateMeta(type);
    this.applyTemplateAndTheme(type, tpl.defaultThemeId);
  },

  onPickMode(e: WechatMiniprogram.TouchEvent) {
    const mode = (e.currentTarget.dataset.mode as SceneMode) || 'personal';
    const theme = getThemeById(this.data.themeId);
    const nextTitle = mode === 'group' ? `我们的${theme.title}` : `我的${theme.title}`;
    this.setData({ mode, title: nextTitle });
  },

  onTitleInput(e: WechatMiniprogram.Input) {
    this.setData({ title: e.detail.value });
  },

  onPickVariant(e: WechatMiniprogram.TouchEvent) {
    const id = String(e.currentTarget.dataset.id || '');
    const found = (this.data.variants as ThemeStyleVariant[]).find((v) => v.id === id);
    if (!found) return;
    triggerHaptic('light');
    this.setData({ variantId: found.id, currentVariant: found });
  },

  onPickPlaque(e: WechatMiniprogram.TouchEvent) {
    const plaque = String(e.currentTarget.dataset.plaque || '');
    if (plaque) {
      triggerHaptic('light');
      this.setData({ plaque });
    }
  },

  onPickUnlockTime(e: WechatMiniprogram.PickerChange) {
    const idx = Number(e.detail.value) || 0;
    this.setData({ unlockPresetIndex: idx });
  },

  onToggleSeed(e: WechatMiniprogram.SwitchChange) {
    this.setData({ withStarterDemo: Boolean(e.detail.value) });
  },

  onRandomize() {
    triggerHaptic('light');
    const variants = this.data.variants as ThemeStyleVariant[];
    const plaques = this.data.plaques as string[];
    const v = variants[Math.floor(Math.random() * variants.length)] || this.data.currentVariant;
    const p = plaques[Math.floor(Math.random() * plaques.length)] || this.data.plaque;
    if (v) {
      this.setData({ variantId: v.id, currentVariant: v, plaque: p });
    }
  },

  async onConfirmCreate() {
    const preset = UNLOCK_TIME_PRESETS[this.data.unlockPresetIndex] || UNLOCK_TIME_PRESETS[0];
    const repo = getRepository();
    const record = await repo.createScene({
      title: this.data.title,
      plaque: this.data.plaque,
      skinId: this.data.variantId,
      styleVariant: this.data.variantId,
      themeId: this.data.themeId,
      templateType: this.data.templateType,
      mode: this.data.mode,
      revealAt: preset.timestamp,
      allowAnonymous: true,
      withStarterDemo: this.data.withStarterDemo,
    });
    await repo.updatePreferences({ mockViewerRole: 'owner' });
    triggerHaptic('medium');
    wx.redirectTo({ url: `/pages/space/space?sceneId=${record.id}` });
  },
});
