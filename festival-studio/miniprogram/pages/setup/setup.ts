import { getRepository } from '../../services/repository';
import {
  COURTYARD_SKINS,
  getSkinById,
  PLAQUE_PRESETS,
  UNLOCK_TIME_PRESETS,
} from '../../themes/lantern-2027';
import type { SceneMode } from '../../types/domain';
import { triggerHaptic } from '../../utils/haptics';

Page({
  data: {
    mode: 'personal' as SceneMode,
    title: '小茶的新春灯院',
    skinId: COURTYARD_SKINS[0].id,
    currentSkinImage: COURTYARD_SKINS[0].image,
    currentSkinLabel: COURTYARD_SKINS[0].label,
    currentSkinSubtitle: COURTYARD_SKINS[0].subtitle,
    skins: COURTYARD_SKINS,
    plaque: PLAQUE_PRESETS[0],
    plaques: PLAQUE_PRESETS,
    unlockPresetIndex: 0,
    unlockLabels: UNLOCK_TIME_PRESETS.map((u) => u.label),
    withStarterDemo: true,
  },

  onLoad(options: Record<string, string | undefined>) {
    if (options && options.mode === 'group') {
      this.setData({
        mode: 'group',
        title: '我们的宿舍共创灯院',
      });
    }
  },

  onPickMode(e: WechatMiniprogram.TouchEvent) {
    const mode = String(e.currentTarget.dataset.mode || 'personal') as SceneMode;
    const defaultTitle = mode === 'group' ? '我们的宿舍共创灯院' : '小茶的新春灯院';
    this.setData({ mode, title: defaultTitle });
  },

  onTitleInput(e: WechatMiniprogram.Input) {
    this.setData({ title: e.detail.value });
  },

  onPickSkin(e: WechatMiniprogram.TouchEvent) {
    const id = String(e.currentTarget.dataset.id || '');
    const skin = getSkinById(id);
    this.setData({
      skinId: skin.id,
      currentSkinImage: skin.image,
      currentSkinLabel: skin.label,
      currentSkinSubtitle: skin.subtitle,
    });
  },

  onPickPlaque(e: WechatMiniprogram.TouchEvent) {
    const plaque = String(e.currentTarget.dataset.plaque || PLAQUE_PRESETS[0]);
    this.setData({ plaque });
  },

  onPickUnlockTime(e: WechatMiniprogram.PickerChange) {
    this.setData({ unlockPresetIndex: Number(e.detail.value) || 0 });
  },

  onToggleSeed(e: WechatMiniprogram.SwitchChange) {
    this.setData({ withStarterDemo: Boolean(e.detail.value) });
  },

  onRandomize() {
    const skin = COURTYARD_SKINS[Math.floor(Math.random() * COURTYARD_SKINS.length)];
    const plaque = PLAQUE_PRESETS[Math.floor(Math.random() * PLAQUE_PRESETS.length)];
    this.setData({
      skinId: skin.id,
      currentSkinImage: skin.image,
      currentSkinLabel: skin.label,
      currentSkinSubtitle: skin.subtitle,
      plaque,
    });
  },

  async onConfirmCreate() {
    triggerHaptic('medium');
    const repo = getRepository();
    const preset = UNLOCK_TIME_PRESETS[this.data.unlockPresetIndex] || UNLOCK_TIME_PRESETS[0];
    await repo.createScene({
      title: this.data.title.trim() || '我的新春灯院',
      plaque: this.data.plaque,
      skinId: this.data.skinId,
      mode: this.data.mode,
      revealAt: preset.timestamp,
      allowAnonymous: true,
      withStarterDemo: this.data.withStarterDemo,
    });

    wx.showToast({ title: '小院已落成', icon: 'success' });
    setTimeout(() => {
      wx.redirectTo({ url: '/pages/space/space' });
    }, 320);
  },
});
