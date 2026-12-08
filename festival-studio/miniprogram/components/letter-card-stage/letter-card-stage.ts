import { triggerHaptic } from '../../utils/haptics';

Component({
  properties: {
    title: { type: String, value: '四季手写信笺' },
    plaque: { type: String, value: '展信佳' },
    surfaceHex: { type: String, value: '#DAC9A6' },
    accentHex: { type: String, value: '#AB372F' },
    inkHex: { type: String, value: '#373C38' },
    unlockDateLabel: { type: String, value: '' },
    isUnlocked: { type: Boolean, value: false },
    contributions: { type: Array, value: [] },
    topOffsetPx: { type: Number, value: 96 },
  },

  methods: {
    onTapCard(e: WechatMiniprogram.TouchEvent) {
      const id = String(e.currentTarget.dataset.id || '');
      if (!id) return;
      triggerHaptic('light');
      this.triggerEvent('selectitem', { id });
    },

    onTapEnvelope() {
      const list = (this.data.contributions as Array<{ id: string }>) || [];
      triggerHaptic('light');
      if (list.length > 0) {
        this.triggerEvent('selectitem', { id: list[0].id });
      } else {
        this.triggerEvent('requestadd');
      }
    },
  },
});
