import { getRepository } from '../../services/repository';
import {
  COURTYARD_SKINS,
  PLAQUE_PRESETS,
  UNLOCK_TIME_PRESETS,
} from '../../themes/lantern-2027';
import type { SceneRecord, UserPreferences, ViewerRole } from '../../types/domain';
import { formatUnlockDateLabel } from '../../utils/date';
import { triggerHaptic } from '../../utils/haptics';

Page({
  data: {
    isMockMode: true,
    scene: null as SceneRecord | null,
    prefs: {
      enableFireworks: true,
      reduceMotion: false,
      enableSound: false,
      enableHaptics: true,
      mockViewerRole: 'owner',
      mockForceUnlocked: false,
    } as UserPreferences,
    plaques: PLAQUE_PRESETS,
    plaqueIndex: 0,
    skinLabels: COURTYARD_SKINS.map((s) => s.label),
    skinIndex: 0,
    unlockLabels: UNLOCK_TIME_PRESETS.map((u) => u.label),
    unlockIndex: 0,
    unlockDateLabel: '2027.02.05 20:00',
  },

  onShow() {
    void this.syncState();
  },

  async syncState() {
    try {
      const repo = getRepository();
      const isMockMode = repo.mode === 'mock';
      const [prefs, myId] = await Promise.all([repo.getPreferences(), repo.getMySceneId()]);
      if (!myId) {
        this.setData({ isMockMode, scene: null, prefs });
        return;
      }

      const view = await repo.getSceneView(myId, 'owner');
      const scene = view.scene;
      const plaqueIndex = Math.max(0, PLAQUE_PRESETS.indexOf(scene.plaque));
      const skinIndex = Math.max(0, COURTYARD_SKINS.findIndex((s) => s.id === scene.skinId));
      const unlockIndex = Math.max(0, UNLOCK_TIME_PRESETS.findIndex((u) => u.timestamp === scene.revealAt));

      this.setData({
        isMockMode,
        scene,
        prefs,
        plaqueIndex,
        skinIndex,
        unlockIndex,
        unlockDateLabel: formatUnlockDateLabel(scene.revealAt),
      });
    } catch (err) {
      wx.showToast({
        title: err instanceof Error ? err.message : '加载设置失败，请稍后重试',
        icon: 'none',
      });
    }
  },

  onEditTitle() {
    const scene = this.data.scene;
    if (!scene) return;
    wx.showModal({
      title: '修改院落名称',
      editable: true,
      placeholderText: scene.title,
      content: scene.title,
      confirmColor: '#C8362B',
      success: async (res) => {
        if (!res.confirm) return;
        const next = (res.content || '').trim();
        if (!next) return;
        try {
          await getRepository().updateSceneSettings(scene.id, { title: next.slice(0, 14) });
          await this.syncState();
          wx.showToast({ title: '已更新院名', icon: 'success' });
        } catch (err) {
          wx.showToast({
            title: err instanceof Error ? err.message : '更新院名失败',
            icon: 'none',
          });
        }
      },
    });
  },

  async onChangePlaque(e: WechatMiniprogram.PickerChange) {
    const scene = this.data.scene;
    if (!scene) return;
    const idx = Number(e.detail.value) || 0;
    try {
      await getRepository().updateSceneSettings(scene.id, { plaque: PLAQUE_PRESETS[idx] });
      await this.syncState();
      wx.showToast({ title: '门楣横批已换新', icon: 'success' });
    } catch (err) {
      wx.showToast({ title: err instanceof Error ? err.message : '更新失败', icon: 'none' });
    }
  },

  async onChangeSkin(e: WechatMiniprogram.PickerChange) {
    const scene = this.data.scene;
    if (!scene) return;
    const idx = Number(e.detail.value) || 0;
    try {
      await getRepository().updateSceneSettings(scene.id, { skinId: COURTYARD_SKINS[idx].id });
      await this.syncState();
      wx.showToast({ title: '庭院主题已切换', icon: 'success' });
    } catch (err) {
      wx.showToast({ title: err instanceof Error ? err.message : '切换失败', icon: 'none' });
    }
  },

  async onChangeUnlockTime(e: WechatMiniprogram.PickerChange) {
    const scene = this.data.scene;
    if (!scene) return;
    const idx = Number(e.detail.value) || 0;
    const preset = UNLOCK_TIME_PRESETS[idx] || UNLOCK_TIME_PRESETS[0];
    try {
      await getRepository().updateSceneSettings(scene.id, { revealAt: preset.timestamp });
      await this.syncState();
      wx.showToast({ title: '拆签时刻已更新', icon: 'success' });
    } catch (err) {
      wx.showToast({ title: err instanceof Error ? err.message : '更新失败', icon: 'none' });
    }
  },

  async onToggleAllowAnon(e: WechatMiniprogram.SwitchChange) {
    const scene = this.data.scene;
    if (!scene) return;
    try {
      await getRepository().updateSceneSettings(scene.id, { allowAnonymous: Boolean(e.detail.value) });
      await this.syncState();
    } catch (err) {
      wx.showToast({ title: err instanceof Error ? err.message : '更新失败', icon: 'none' });
    }
  },

  onRevokeInvite() {
    const scene = this.data.scene;
    if (!scene) return;
    wx.showModal({
      title: '撤销旧分享链接',
      content: '重置后，之前发出的小程序卡片将无法再进入小院挂灯，但已收到的灯签完整保留。确定重置吗？',
      confirmColor: '#C8362B',
      success: async (res) => {
        if (!res.confirm) return;
        try {
          triggerHaptic('medium');
          await getRepository().revokeInviteToken(scene.id);
          await this.syncState();
          wx.showToast({ title: '已生成新分享凭证', icon: 'success' });
        } catch (err) {
          wx.showToast({ title: err instanceof Error ? err.message : '重置失败，请稍后重试', icon: 'none' });
        }
      },
    });
  },

  async onToggleFireworks(e: WechatMiniprogram.SwitchChange) {
    await getRepository().updatePreferences({ enableFireworks: Boolean(e.detail.value) });
    await this.syncState();
  },

  async onToggleReduceMotion(e: WechatMiniprogram.SwitchChange) {
    await getRepository().updatePreferences({ reduceMotion: Boolean(e.detail.value) });
    await this.syncState();
  },

  async onToggleHaptics(e: WechatMiniprogram.SwitchChange) {
    await getRepository().updatePreferences({ enableHaptics: Boolean(e.detail.value) });
    await this.syncState();
  },

  async onToggleViewerRole() {
    triggerHaptic('light');
    const next: ViewerRole = this.data.prefs.mockViewerRole === 'owner' ? 'visitor' : 'owner';
    await getRepository().updatePreferences({ mockViewerRole: next });
    await this.syncState();
    wx.showToast({
      title: next === 'visitor' ? '已切至好友视角，返回小院查看' : '已切回院主视角',
      icon: 'none',
    });
  },

  async onToggleMockUnlock(e: WechatMiniprogram.SwitchChange) {
    triggerHaptic('light');
    await getRepository().updatePreferences({ mockForceUnlocked: Boolean(e.detail.value) });
    await this.syncState();
    wx.showToast({
      title: e.detail.value ? '已模拟除夕解封态' : '已恢复时间锁封缄态',
      icon: 'none',
    });
  },

  onResetDemo() {
    wx.showModal({
      title: '清空本地演示数据',
      content: '确定清空当前小院与灯签，回到初始状态重新体验吗？',
      confirmColor: '#C8362B',
      success: async (res) => {
        if (!res.confirm) return;
        await getRepository().resetDemoState();
        wx.reLaunch({ url: '/pages/home/home' });
      },
    });
  },
});
