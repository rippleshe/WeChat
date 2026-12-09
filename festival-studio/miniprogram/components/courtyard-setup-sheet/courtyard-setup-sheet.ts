import { getRepository } from '../../services/repository';
import {
  COURTYARD_SKINS,
  getSkinById,
  PLAQUE_PRESETS,
  UNLOCK_TIME_PRESETS,
} from '../../themes/lantern-2027';
import type { SceneMode } from '../../types/domain';
import { triggerHaptic } from '../../utils/haptics';

const SHORT_UNLOCK_LABELS = [
  '除夕夜 20:00',
  '大年初一 00:00',
  '元宵夜 20:00',
  '随时可拆',
];

const TITLE_PRESETS = [
  '我的新春灯院',
  '山海皆安小院',
  '岁岁长乐亭',
  '万家灯火处',
];

Component({
  options: {
    styleIsolation: 'apply-shared',
  },

  properties: {
    visible: { type: Boolean, value: false },
    initialMode: { type: String, value: 'personal' },
    initialSkinId: { type: String, value: COURTYARD_SKINS[0].id },
    initialPlaque: { type: String, value: PLAQUE_PRESETS[0] },
    editingSceneId: { type: String, value: '' },
    initialTitle: { type: String, value: '' },
    initialUnlockAt: { type: Number, value: 0 },
  },

  data: {
    mode: 'personal' as SceneMode,
    title: '我的新春灯院',
    skinId: COURTYARD_SKINS[0].id,
    skins: COURTYARD_SKINS,
    plaque: PLAQUE_PRESETS[0],
    plaques: PLAQUE_PRESETS,
    unlockPresetIndex: 0,
    unlockLabels: UNLOCK_TIME_PRESETS.map((u) => u.label),
    unlockOptions: UNLOCK_TIME_PRESETS.map((u, idx) => ({
      value: String(idx),
      label: SHORT_UNLOCK_LABELS[idx] || u.label,
      subtitle: u.label,
    })),
    titlePresets: TITLE_PRESETS,
    showNameSheet: false,
    showUnlockSheet: false,
    shortUnlockLabel: SHORT_UNLOCK_LABELS[0],
    submitting: false,
  },

  observers: {
    visible(v: boolean) {
      if (v) {
        const isEditing = Boolean(this.properties.editingSceneId);
        const mode = (this.properties.initialMode === 'group' ? 'group' : 'personal') as SceneMode;
        const skin = getSkinById(this.properties.initialSkinId || COURTYARD_SKINS[0].id);
        const plaque = this.properties.initialPlaque || PLAQUE_PRESETS[0];
        const title = this.properties.initialTitle || (mode === 'group' ? '我们的新春灯院' : '我的新春灯院');
        const unlockIdx = this.properties.initialUnlockAt
          ? Math.max(0, UNLOCK_TIME_PRESETS.findIndex((u) => u.timestamp === this.properties.initialUnlockAt))
          : 0;
        this.setData({
          mode,
          title,
          skinId: skin.id,
          plaque,
          unlockPresetIndex: isEditing ? unlockIdx : 0,
          shortUnlockLabel: SHORT_UNLOCK_LABELS[isEditing ? unlockIdx : 0] || SHORT_UNLOCK_LABELS[0],
          submitting: false,
        });
        this.emitPreview(skin.id, plaque);
      }
    },
  },

  methods: {
    emitPreview(skinId: string, plaque: string) {
      const skin = getSkinById(skinId);
      this.triggerEvent('preview', {
        skinId: skin.id,
        skinImage: skin.image,
        skinLabel: skin.label,
        plaque,
      });
    },

    onClose() {
      this.triggerEvent('close');
    },

    noop() {},

    onPickMode(e: WechatMiniprogram.TouchEvent) {
      triggerHaptic('light');
      const mode = String(e.currentTarget.dataset.mode || 'personal') as SceneMode;
      const defaultTitle = mode === 'group' ? '我们的新春灯院' : '我的新春灯院';
      this.setData({ mode, title: defaultTitle });
    },

    onPickSkin(e: WechatMiniprogram.TouchEvent) {
      triggerHaptic('light');
      const id = String(e.currentTarget.dataset.id || '');
      const skin = getSkinById(id);
      this.setData({ skinId: skin.id });
      this.emitPreview(skin.id, this.data.plaque);
    },

    onPickPlaque(e: WechatMiniprogram.TouchEvent) {
      triggerHaptic('light');
      const plaque = String(e.currentTarget.dataset.plaque || PLAQUE_PRESETS[0]);
      this.setData({ plaque });
      this.emitPreview(this.data.skinId, plaque);
    },

    onEditTitle() {
      triggerHaptic('light');
      this.setData({ showNameSheet: true });
    },

    onCloseNameSheet() {
      this.setData({ showNameSheet: false });
    },

    onConfirmTitleSheet(e: WechatMiniprogram.CustomEvent<{ value?: string }>) {
      const next = String(e.detail?.value || '').trim();
      if (next) {
        this.setData({ title: next.slice(0, 14), showNameSheet: false });
      } else {
        this.setData({ showNameSheet: false });
      }
    },

    onOpenUnlockSheet() {
      triggerHaptic('light');
      this.setData({ showUnlockSheet: true });
    },

    onCloseUnlockSheet() {
      this.setData({ showUnlockSheet: false });
    },

    onSelectUnlockSheet(e: WechatMiniprogram.CustomEvent<{ value?: string }>) {
      const idx = Number(e.detail?.value) || 0;
      this.setData({
        unlockPresetIndex: idx,
        shortUnlockLabel: SHORT_UNLOCK_LABELS[idx] || SHORT_UNLOCK_LABELS[0],
        showUnlockSheet: false,
      });
    },

    onRandomize() {
      triggerHaptic('light');
      const skin = COURTYARD_SKINS[Math.floor(Math.random() * COURTYARD_SKINS.length)];
      const plaque = PLAQUE_PRESETS[Math.floor(Math.random() * PLAQUE_PRESETS.length)];
      this.setData({ skinId: skin.id, plaque });
      this.emitPreview(skin.id, plaque);
    },

    async onConfirmCreate() {
      if (this.data.submitting) return;
      this.setData({ submitting: true });
      triggerHaptic('medium');
      try {
        const repo = getRepository();
        const preset = UNLOCK_TIME_PRESETS[this.data.unlockPresetIndex] || UNLOCK_TIME_PRESETS[0];
        if (this.properties.editingSceneId) {
          await repo.updateSceneSettings(this.properties.editingSceneId, {
            title: this.data.title.trim() || '我的新春灯院',
            plaque: this.data.plaque,
            skinId: this.data.skinId,
            mode: this.data.mode,
            revealAt: preset.timestamp,
          });
          wx.showToast({ title: '小院布置已更新', icon: 'success' });
        } else {
          await repo.createScene({
            title: this.data.title.trim() || '我的新春灯院',
            plaque: this.data.plaque,
            skinId: this.data.skinId,
            mode: this.data.mode,
            revealAt: preset.timestamp,
            allowAnonymous: true,
            // 仅本地 Mock 演示附带示范灯；正式云开发生产环境从真实空院开始
            withStarterDemo: repo.mode === 'mock',
          });
          wx.showToast({ title: '小院已落成', icon: 'success' });
        }
        this.triggerEvent('created');
      } catch (err) {
        wx.showToast({
          title: err instanceof Error ? err.message : '创建失败，请稍后重试',
          icon: 'none',
        });
      } finally {
        this.setData({ submitting: false });
      }
    },
  },
});
