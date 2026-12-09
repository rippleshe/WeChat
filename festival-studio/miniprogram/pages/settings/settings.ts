import { getRepository } from '../../services/repository';
import {
  COURTYARD_SKINS,
  PLAQUE_PRESETS,
  UNLOCK_TIME_PRESETS,
} from '../../themes/lantern-2027';
import type { SceneRecord, UserPreferences, ViewerRole } from '../../types/domain';
import { formatUnlockDateLabel } from '../../utils/date';
import { triggerHaptic } from '../../utils/haptics';

type SheetKind = '' | 'title' | 'plaque' | 'skin' | 'unlock' | 'revoke' | 'reset';

const TITLE_PRESETS = [
  '我的新春灯院',
  '山海皆安小院',
  '岁岁长乐亭',
  '万家灯火处',
];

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
    choiceKind: '' as SheetKind,
    choiceSheet: {
      visible: false,
      mode: 'select' as 'select' | 'input' | 'confirm',
      title: '',
      options: [] as Array<{ value: string; label: string; subtitle?: string; badge?: string; thumb?: string }>,
      selectedValue: '',
      inputValue: '',
      placeholder: '',
      presets: [] as string[],
      message: '',
      confirmText: '定下',
      danger: false,
    },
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

  onCloseChoiceSheet() {
    this.setData({ 'choiceSheet.visible': false, choiceKind: '' });
  },

  onEditTitle() {
    const scene = this.data.scene;
    if (!scene) return;
    triggerHaptic('light');
    this.setData({
      choiceKind: 'title',
      choiceSheet: {
        visible: true,
        mode: 'input',
        title: '修改院落名称',
        options: [],
        selectedValue: '',
        inputValue: scene.title,
        placeholder: '给小院起个雅致名字…',
        presets: TITLE_PRESETS,
        message: '',
        confirmText: '定下院名',
        danger: false,
      },
    });
  },

  onOpenPlaqueSheet() {
    const scene = this.data.scene;
    if (!scene) return;
    triggerHaptic('light');
    this.setData({
      choiceKind: 'plaque',
      choiceSheet: {
        visible: true,
        mode: 'select',
        title: '拣选门楣横批',
        options: PLAQUE_PRESETS.map((p, idx) => ({
          value: p,
          label: p,
          badge: idx === 0 ? '默认匾额' : '',
        })),
        selectedValue: scene.plaque,
        inputValue: '',
        placeholder: '',
        presets: [],
        message: '',
        confirmText: '定下',
        danger: false,
      },
    });
  },

  onOpenSkinSheet() {
    const scene = this.data.scene;
    if (!scene) return;
    triggerHaptic('light');
    this.setData({
      choiceKind: 'skin',
      choiceSheet: {
        visible: true,
        mode: 'select',
        title: '更换庭院画卷',
        options: COURTYARD_SKINS.map((s) => ({
          value: s.id,
          label: s.label,
          subtitle: s.subtitle,
          thumb: s.image,
        })),
        selectedValue: scene.skinId,
        inputValue: '',
        placeholder: '',
        presets: [],
        message: '',
        confirmText: '定下',
        danger: false,
      },
    });
  },

  onOpenUnlockSheet() {
    const scene = this.data.scene;
    if (!scene) return;
    triggerHaptic('light');
    this.setData({
      choiceKind: 'unlock',
      choiceSheet: {
        visible: true,
        mode: 'select',
        title: '择定拆灯签时刻',
        options: UNLOCK_TIME_PRESETS.map((u, idx) => ({
          value: String(idx),
          label: u.label,
          badge: idx === 0 ? '推荐' : '',
        })),
        selectedValue: String(this.data.unlockIndex),
        inputValue: '',
        placeholder: '',
        presets: [],
        message: '',
        confirmText: '定下',
        danger: false,
      },
    });
  },

  async onSelectChoiceSheet(e: WechatMiniprogram.CustomEvent<{ value?: string; index?: number }>) {
    const scene = this.data.scene;
    const kind = this.data.choiceKind;
    const val = String(e.detail?.value ?? '');
    this.setData({ 'choiceSheet.visible': false, choiceKind: '' });
    if (!scene || !val) return;

    try {
      if (kind === 'plaque') {
        await getRepository().updateSceneSettings(scene.id, { plaque: val });
        await this.syncState();
        wx.showToast({ title: '门楣横批已换新', icon: 'success' });
      } else if (kind === 'skin') {
        await getRepository().updateSceneSettings(scene.id, { skinId: val });
        await this.syncState();
        wx.showToast({ title: '庭院主题已切换', icon: 'success' });
      } else if (kind === 'unlock') {
        const idx = Number(val) || 0;
        const preset = UNLOCK_TIME_PRESETS[idx] || UNLOCK_TIME_PRESETS[0];
        await getRepository().updateSceneSettings(scene.id, { revealAt: preset.timestamp });
        await this.syncState();
        wx.showToast({ title: '拆签时刻已更新', icon: 'success' });
      }
    } catch (err) {
      wx.showToast({ title: err instanceof Error ? err.message : '更新失败', icon: 'none' });
    }
  },

  async onConfirmChoiceSheet(e: WechatMiniprogram.CustomEvent<{ value?: string }>) {
    const scene = this.data.scene;
    const kind = this.data.choiceKind;
    this.setData({ 'choiceSheet.visible': false, choiceKind: '' });

    if (kind === 'title' && scene) {
      const next = String(e.detail?.value || '').trim();
      if (!next) return;
      try {
        await getRepository().updateSceneSettings(scene.id, { title: next.slice(0, 14) });
        await this.syncState();
        wx.showToast({ title: '已更新院名', icon: 'success' });
      } catch (err) {
        wx.showToast({ title: err instanceof Error ? err.message : '更新院名失败', icon: 'none' });
      }
      return;
    }

    if (kind === 'revoke' && scene) {
      try {
        triggerHaptic('medium');
        await getRepository().revokeInviteToken(scene.id);
        await this.syncState();
        wx.showToast({ title: '已生成新分享凭证', icon: 'success' });
      } catch (err) {
        wx.showToast({ title: err instanceof Error ? err.message : '重置失败，请稍后重试', icon: 'none' });
      }
      return;
    }

    if (kind === 'reset') {
      await getRepository().resetDemoState();
      wx.reLaunch({ url: '/pages/home/home' });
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
    triggerHaptic('light');
    this.setData({
      choiceKind: 'revoke',
      choiceSheet: {
        visible: true,
        mode: 'confirm',
        title: '撤销旧分享链接',
        options: [],
        selectedValue: '',
        inputValue: '',
        placeholder: '',
        presets: [],
        message: '重置后，之前发出的小程序卡片将无法再进入小院挂灯，已收到的灯签完整保留。',
        confirmText: '确认重置',
        danger: true,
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
    triggerHaptic('light');
    this.setData({
      choiceKind: 'reset',
      choiceSheet: {
        visible: true,
        mode: 'confirm',
        title: '清空本地演示数据',
        options: [],
        selectedValue: '',
        inputValue: '',
        placeholder: '',
        presets: [],
        message: '确定清空当前小院与灯签，回到初始状态重新体验吗？',
        confirmText: '清空重来',
        danger: true,
      },
    });
  },
});
