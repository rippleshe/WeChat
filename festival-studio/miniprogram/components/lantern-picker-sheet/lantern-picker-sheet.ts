import {
  BLESSING_PROMPT_CHIPS,
  getLanternById,
  LANTERN_ASSETS,
  VOUCHER_PRESETS,
} from '../../themes/lantern-2027';
import { triggerHaptic } from '../../utils/haptics';
import type { LanternAsset, LanternCategory, VoucherPreset } from '../../types/domain';

Component({
  options: {
    styleIsolation: 'apply-shared',
  },

  properties: {
    visible: { type: Boolean, value: false },
    ownerTitle: { type: String, value: '小院' },
    allowAnonymous: { type: Boolean, value: true },
    customDrawingPath: { type: String, value: '' },
    submitting: { type: Boolean, value: false },
    resetSeq: { type: Number, value: 0 },
  },

  data: {
    step: 1 as 1 | 2,
    activeCategory: 'festive' as LanternCategory,
    filteredLanterns: LANTERN_ASSETS.filter((l) => l.category === 'festive') as LanternAsset[],
    selectedLanternId: 'lantern_lion',
    selectedLanternLabel: '醒狮小花灯',
    selectedLanternBlessing: '瑞狮纳福，岁岁安康',
    message: '',
    senderName: '',
    isAnonymous: false,
    blessingPromptChips: BLESSING_PROMPT_CHIPS,
    voucherPresets: VOUCHER_PRESETS.slice(0, 5) as VoucherPreset[],
    selectedVoucherId: '',
    idempotencyKey: '',
  },

  observers: {
    visible(v: boolean) {
      if (v) {
        this.setData({
          step: 1,
          idempotencyKey: this.data.idempotencyKey || `idem_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
        });
      }
    },
    resetSeq(seq: number) {
      if (seq > 0) {
        this.setData({
          step: 1,
          message: '',
          selectedVoucherId: '',
          idempotencyKey: `idem_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
        });
      }
    },
    customDrawingPath(p: string) {
      if (p) {
        const diy = getLanternById('lantern_diy');
        this.setData({
          activeCategory: 'diy',
          selectedLanternId: 'lantern_diy',
          selectedLanternLabel: diy.label,
          selectedLanternBlessing: diy.blessing,
          step: 2,
        });
      }
    },
  },

  methods: {
    noop() {},

    onClose() {
      this.triggerEvent('close');
    },

    onSwitchCategory(e: WechatMiniprogram.TouchEvent) {
      triggerHaptic('light');
      const cat = String(e.currentTarget.dataset.cat || 'festive') as LanternCategory;
      if (cat === 'diy') {
        const diy = getLanternById('lantern_diy');
        this.setData({
          activeCategory: 'diy',
          selectedLanternId: 'lantern_diy',
          selectedLanternLabel: diy.label,
          selectedLanternBlessing: diy.blessing,
        });
        return;
      }
      const list = LANTERN_ASSETS.filter((l) => l.category === cat);
      const first = list[0];
      this.setData({
        activeCategory: cat,
        filteredLanterns: list,
        selectedLanternId: first.id,
        selectedLanternLabel: first.label,
        selectedLanternBlessing: first.blessing,
      });
    },

    onPickLantern(e: WechatMiniprogram.TouchEvent) {
      triggerHaptic('light');
      const id = String(e.currentTarget.dataset.id || '');
      const asset = getLanternById(id);
      this.setData({
        selectedLanternId: asset.id,
        selectedLanternLabel: asset.label,
        selectedLanternBlessing: asset.blessing,
      });
    },

    onNextStep() {
      triggerHaptic('light');
      if (this.data.activeCategory === 'diy' && !this.properties.customDrawingPath) {
        this.triggerEvent('openhanddraw');
        return;
      }
      this.setData({ step: 2 });
    },

    onPrevStep() {
      triggerHaptic('light');
      this.setData({ step: 1 });
    },

    onPickPrompt(e: WechatMiniprogram.TouchEvent) {
      const text = String(e.currentTarget.dataset.text || '');
      if (!text) return;
      triggerHaptic('light');
      const cur = this.data.message.trim();
      const next = cur ? `${cur}，${text}`.slice(0, 120) : text;
      this.setData({ message: next });
    },

    onRequestHandDraw() {
      this.triggerEvent('openhanddraw');
    },

    onMessageInput(e: WechatMiniprogram.Input) {
      this.setData({ message: e.detail.value });
    },

    onSenderInput(e: WechatMiniprogram.Input) {
      this.setData({ senderName: e.detail.value });
    },

    onToggleAnonymousTap() {
      triggerHaptic('light');
      this.setData({ isAnonymous: !this.data.isAnonymous });
    },

    onPickVoucher(e: WechatMiniprogram.TouchEvent) {
      triggerHaptic('light');
      const id = String(e.currentTarget.dataset.id || '');
      this.setData({ selectedVoucherId: id });
    },

    onSubmit() {
      if (this.properties.submitting) return;
      const cleanMsg = this.data.message.trim();
      if (!cleanMsg) {
        wx.showToast({ title: '先写一句心里话再点灯吧', icon: 'none' });
        return;
      }

      const voucherObj = this.data.selectedVoucherId
        ? VOUCHER_PRESETS.find((v) => v.id === this.data.selectedVoucherId) || null
        : null;

      const key = this.data.idempotencyKey || `idem_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
      if (!this.data.idempotencyKey) {
        this.setData({ idempotencyKey: key });
      }

      this.triggerEvent('submit', {
        lanternId: this.data.selectedLanternId,
        message: cleanMsg,
        senderName: this.data.senderName.trim() || '一位好友',
        isAnonymous: this.data.isAnonymous,
        customDrawingPath: this.data.selectedLanternId === 'lantern_diy' ? this.properties.customDrawingPath : '',
        voucher: voucherObj ? { title: voucherObj.title, note: voucherObj.note } : null,
        idempotencyKey: key,
      });
    },
  },
});
