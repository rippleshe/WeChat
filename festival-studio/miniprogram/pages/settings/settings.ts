import { getSceneService } from '../../services/sceneService';
import {
  COURTYARD_SKINS,
  PLAQUE_PRESETS,
  UNLOCK_TIME_PRESETS,
} from '../../themes/lantern-2027';
import type { SceneRecord, UserPreferences, ViewerRole } from '../../types/domain';
import { formatUnlockDateLabel } from '../../utils/date';

Page({
  data: {
    scene: null as SceneRecord | null,
    prefs: {
      enableFireworks: true,
      reduceMotion: false,
      enableSound: false,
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
    this.syncState();
  },

  syncState() {
    const svc = getSceneService();
    const prefs = svc.getPreferences();
    const myId = svc.getMySceneId();
    if (!myId) {
      this.setData({ scene: null, prefs });
      return;
    }

    const view = svc.getSceneView(myId, 'owner');
    const scene = view.scene;
    const plaqueIndex = Math.max(0, PLAQUE_PRESETS.indexOf(scene.plaque));
    const skinIndex = Math.max(0, COURTYARD_SKINS.findIndex((s) => s.id === scene.skinId));
    const unlockIndex = Math.max(0, UNLOCK_TIME_PRESETS.findIndex((u) => u.timestamp === scene.revealAt));

    this.setData({
      scene,
      prefs,
      plaqueIndex,
      skinIndex,
      unlockIndex,
      unlockDateLabel: formatUnlockDateLabel(scene.revealAt),
    });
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
      success: (res) => {
        if (!res.confirm) return;
        const next = (res.content || '').trim();
        if (!next) return;
        getSceneService().updateSceneSettings(scene.id, { title: next.slice(0, 14) });
        this.syncState();
        wx.showToast({ title: '已更新院名', icon: 'success' });
      },
    });
  },

  onChangePlaque(e: WechatMiniprogram.PickerChange) {
    const scene = this.data.scene;
    if (!scene) return;
    const idx = Number(e.detail.value) || 0;
    getSceneService().updateSceneSettings(scene.id, { plaque: PLAQUE_PRESETS[idx] });
    this.syncState();
    wx.showToast({ title: '门楣横批已换新', icon: 'success' });
  },

  onChangeSkin(e: WechatMiniprogram.PickerChange) {
    const scene = this.data.scene;
    if (!scene) return;
    const idx = Number(e.detail.value) || 0;
    getSceneService().updateSceneSettings(scene.id, { skinId: COURTYARD_SKINS[idx].id });
    this.syncState();
    wx.showToast({ title: '庭院主题已切换', icon: 'success' });
  },

  onChangeUnlockTime(e: WechatMiniprogram.PickerChange) {
    const scene = this.data.scene;
    if (!scene) return;
    const idx = Number(e.detail.value) || 0;
    const preset = UNLOCK_TIME_PRESETS[idx] || UNLOCK_TIME_PRESETS[0];
    getSceneService().updateSceneSettings(scene.id, { revealAt: preset.timestamp });
    this.syncState();
    wx.showToast({ title: '拆签时刻已更新', icon: 'success' });
  },

  onToggleAllowAnon(e: WechatMiniprogram.SwitchChange) {
    const scene = this.data.scene;
    if (!scene) return;
    getSceneService().updateSceneSettings(scene.id, { allowAnonymous: Boolean(e.detail.value) });
    this.syncState();
  },

  onRevokeInvite() {
    const scene = this.data.scene;
    if (!scene) return;
    wx.showModal({
      title: '撤销旧分享链接',
      content: '重置后，之前发出的小程序卡片将无法再进入小院挂灯，但已收到的灯签完整保留。确定重置吗？',
      confirmColor: '#C8362B',
      success: (res) => {
        if (!res.confirm) return;
        getSceneService().revokeInviteToken(scene.id);
        this.syncState();
        wx.showToast({ title: '已生成新分享凭证', icon: 'success' });
      },
    });
  },

  onToggleFireworks(e: WechatMiniprogram.SwitchChange) {
    getSceneService().updatePreferences({ enableFireworks: Boolean(e.detail.value) });
    this.syncState();
  },

  onToggleReduceMotion(e: WechatMiniprogram.SwitchChange) {
    getSceneService().updatePreferences({ reduceMotion: Boolean(e.detail.value) });
    this.syncState();
  },

  onToggleSound(e: WechatMiniprogram.SwitchChange) {
    getSceneService().updatePreferences({ enableSound: Boolean(e.detail.value) });
    this.syncState();
  },

  onToggleViewerRole() {
    const next: ViewerRole = this.data.prefs.mockViewerRole === 'owner' ? 'visitor' : 'owner';
    getSceneService().updatePreferences({ mockViewerRole: next });
    this.syncState();
    wx.showToast({
      title: next === 'owner' ? '已切至院主视角' : '已切至好友视角',
      icon: 'none',
    });
  },

  onToggleMockUnlock(e: WechatMiniprogram.SwitchChange) {
    getSceneService().updatePreferences({ mockForceUnlocked: Boolean(e.detail.value) });
    this.syncState();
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
      success: (res) => {
        if (!res.confirm) return;
        getSceneService().resetDemoState();
        wx.reLaunch({ url: '/pages/home/home' });
      },
    });
  },
});
