import { FORTUNE_SLIPS } from '../../themes/lantern-2027';
import type { FortuneSlip } from '../../types/domain';

Component({
  properties: {
    visible: { type: Boolean, value: false },
  },

  data: {
    slip: FORTUNE_SLIPS[0] as FortuneSlip,
    shaking: false,
  },

  observers: {
    visible(v: boolean) {
      if (v) {
        this.drawRandomSlip();
      }
    },
  },

  methods: {
    noop() {},

    drawRandomSlip() {
      const idx = Math.floor(Math.random() * FORTUNE_SLIPS.length);
      this.setData({ shaking: true });
      setTimeout(() => {
        this.setData({
          slip: FORTUNE_SLIPS[idx],
          shaking: false,
        });
      }, 260);
    },

    onDrawAgain() {
      this.drawRandomSlip();
    },

    onAccept() {
      wx.showToast({ title: `已收下「${this.data.slip.title}」`, icon: 'success' });
      this.triggerEvent('close');
    },

    onClose() {
      this.triggerEvent('close');
    },
  },
});
