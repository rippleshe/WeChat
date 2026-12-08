import {
  BLESSING_PROMPTS,
  getLanternById,
  LANTERN_ASSETS,
  VOUCHER_PRESETS,
} from '../../themes/lantern-2027';
import { triggerHaptic } from '../../utils/haptics';
import type { LanternAsset, LanternCategory, VoucherPreset } from '../../types/domain';

Component({
  properties: {
    visible: { type: Boolean, value: false },
    ownerTitle: { type: String, value: '小院' },
    allowAnonymous: { type: Boolean, value: true },
    customDrawingPath: { type: String, value: '' },
    submitting: { type: Boolean, value: false },
    resetSeq: { type: Number, value: 0 },
  },

  data: {
    activeCategory: 'festive' as LanternCategory,
    filteredLanterns: LANTERN_ASSETS.filter((l) => l.category === 'festive') as LanternAsset[],
    selectedLanternId: 'lantern_lion',
    selectedLanternBlessing: '瑞狮纳福，岁岁安康',
    message: '',
    senderName: '',
    isAnonymous: false,
    attachVoucher: false,
    blessingPrompts: BLESSING_PROMPTS as string[],
    voucherPresets: VOUCHER_PRESETS as VoucherPreset[],
    selectedVoucherId: VOUCHER_PRESETS[0].id,
    currentVoucherTitle: VOUCHER_PRESETS[0].title,
    idempotencyKey: '',
  },

  observers: {
    visible(v: boolean) {
      if (v && !this.data.idempotencyKey) {
        this.setData({
          idempotencyKey: `idem_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
        });
      }
    },
    resetSeq(seq: number) {
      if (seq > 0) {
        this.setData({
          message: '',
          attachVoucher: false,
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
          selectedLanternBlessing: diy.blessing,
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
      const cat = String(e.currentTarget.dataset.cat || 'festive') as LanternCategory;
      if (cat === 'diy') {
        const diy = getLanternById('lantern_diy');
        this.setData({
          activeCategory: 'diy',
          selectedLanternId: 'lantern_diy',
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
        selectedLanternBlessing: first.blessing,
      });
    },

    onPickLantern(e: WechatMiniprogram.TouchEvent) {
      const id = String(e.currentTarget.dataset.id || '');
      const asset = getLanternById(id);
      this.setData({
        selectedLanternId: asset.id,
        selectedLanternBlessing: asset.blessing,
      });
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

    onToggleAnonymous(e: WechatMiniprogram.SwitchChange) {
      this.setData({ isAnonymous: Boolean(e.detail.value) });
    },

    onToggleVoucher() {
      this.setData({ attachVoucher: !this.data.attachVoucher });
    },

    onPickVoucher(e: WechatMiniprogram.TouchEvent) {
      const id = String(e.currentTarget.dataset.id || '');
      const found = VOUCHER_PRESETS.find((v) => v.id === id);
      if (!found) return;
      this.setData({
        selectedVoucherId: found.id,
        currentVoucherTitle: found.title,
      });
    },

    onSubmit() {
      if (this.properties.submitting) return;
      const cleanMsg = this.data.message.trim();
      if (!cleanMsg) {
        wx.showToast({ title: '先写一句心里话再点灯吧', icon: 'none' });
        return;
      }

      const voucherObj = this.data.attachVoucher
        ? VOUCHER_PRESETS.find((v) => v.id === this.data.selectedVoucherId) || VOUCHER_PRESETS[0]
        : null;

      const key = this.data.idempotencyKey || `idem_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
      if (!this.data.idempotencyKey) {
        this.setData({ idempotencyKey: key });
      }

      // 不提前清空正文：等待父组件确认写入成功后通过 resetSeq 清空，弱网或审核拦截时保留用户输入
      this.triggerEvent('submit', {
        lanternId: this.data.selectedLanternId,
        message: cleanMsg,
        senderName: this.data.senderName.trim() || '一位好友',
        isAnonymous: this.data.isAnonymous,
        customDrawingPath: this.data.selectedLanternId === 'lantern_diy' ? this.data.customDrawingPath : '',
        voucher: voucherObj ? { title: voucherObj.title, note: voucherObj.note } : null,
        idempotencyKey: key,
      });
    },
  },
});
