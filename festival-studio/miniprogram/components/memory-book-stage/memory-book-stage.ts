import { triggerHaptic } from '../../utils/haptics';

Component({
  properties: {
    title: { type: String, value: '岁时共同纪念册' },
    plaque: { type: String, value: '青春不散场' },
    surfaceHex: { type: String, value: '#FCFAF2' },
    accentHex: { type: String, value: '#223E36' },
    inkHex: { type: String, value: '#373C38' },
    unlockDateLabel: { type: String, value: '' },
    isUnlocked: { type: Boolean, value: false },
    contributions: { type: Array, value: [] },
    topOffsetPx: { type: Number, value: 96 },
  },

  methods: {
    onTapPage(e: WechatMiniprogram.TouchEvent) {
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
