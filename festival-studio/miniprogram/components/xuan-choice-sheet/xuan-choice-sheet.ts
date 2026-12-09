import { triggerHaptic } from '../../utils/haptics';

interface ChoiceOption {
  value: string;
  label: string;
  subtitle?: string;
  badge?: string;
  thumb?: string;
}

Component({
  options: {
    styleIsolation: 'apply-shared',
  },

  properties: {
    visible: { type: Boolean, value: false },
    mode: { type: String, value: 'select' }, // 'select' | 'input' | 'confirm'
    title: { type: String, value: '拣选一项' },
    options: { type: Array, value: [] },
    selectedValue: { type: String, value: '' },
    inputValue: { type: String, value: '' },
    placeholder: { type: String, value: '请输入内容…' },
    maxLength: { type: Number, value: 14 },
    presets: { type: Array, value: [] },
    message: { type: String, value: '' },
    confirmText: { type: String, value: '定下' },
    cancelText: { type: String, value: '取消' },
    danger: { type: Boolean, value: false },
  },

  data: {
    draftInput: '',
    pendingValue: '',
  },

  observers: {
    'visible, inputValue, selectedValue'(visible: boolean, inputValue: string, selectedValue: string) {
      if (visible) {
        this.setData({
          draftInput: inputValue || '',
          pendingValue: selectedValue || '',
        });
      }
    },
  },

  methods: {
    noop() {},

    onClose() {
      this.triggerEvent('close');
    },

    onTapOption(e: WechatMiniprogram.TouchEvent) {
      const idx = Number(e.currentTarget.dataset.index);
      const opts = (this.properties.options as ChoiceOption[]) || [];
      const opt = opts[idx];
      if (!opt) return;
      triggerHaptic('light');
      this.setData({ pendingValue: opt.value });
      setTimeout(() => {
        this.triggerEvent('select', {
          index: idx,
          value: opt.value,
          option: opt,
        });
      }, 90);
    },

    onInput(e: WechatMiniprogram.Input) {
      this.setData({ draftInput: e.detail.value });
    },

    onClearInput() {
      triggerHaptic('light');
      this.setData({ draftInput: '' });
    },

    onPickPreset(e: WechatMiniprogram.TouchEvent) {
      const val = String(e.currentTarget.dataset.val || '');
      if (!val) return;
      triggerHaptic('light');
      this.setData({ draftInput: val });
    },

    onConfirmAction() {
      if (this.properties.mode === 'input') {
        const clean = String(this.data.draftInput || '').trim();
        if (!clean) {
          wx.showToast({ title: '请先写个称呼或院名', icon: 'none' });
          return;
        }
        triggerHaptic('light');
        this.triggerEvent('confirm', { value: clean });
        return;
      }
      triggerHaptic('medium');
      this.triggerEvent('confirm', {});
    },
  },
});
