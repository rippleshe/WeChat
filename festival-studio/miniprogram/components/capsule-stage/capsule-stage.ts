import { triggerHaptic } from '../../utils/haptics';

Component({
  properties: {
    title: { type: String, value: '岁时时光胶囊' },
    plaque: { type: String, value: '致未来的我们' },
    surfaceHex: { type: String, value: '#DAC9A6' },
    accentHex: { type: String, value: '#AB372F' },
    inkHex: { type: String, value: '#373C38' },
    unlockDateLabel: { type: String, value: '' },
    isUnlocked: { type: Boolean, value: false },
    contributions: { type: Array, value: [] },
    topOffsetPx: { type: Number, value: 96 },
  },

  methods: {
    onTapItem(e: WechatMiniprogram.TouchEvent) {
      const id = String(e.currentTarget.dataset.id || '');
      if (!id) return;
      triggerHaptic('light');
      this.triggerEvent('selectitem', { id });
    },

    onTapAdd() {
      triggerHaptic('light');
      this.triggerEvent('requestadd');
    },
  },
});
