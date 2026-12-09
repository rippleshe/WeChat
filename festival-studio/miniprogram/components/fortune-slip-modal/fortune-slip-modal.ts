import { FORTUNE_SLIPS } from '../../themes/lantern-2027';
import type { FortuneSlip } from '../../types/domain';
import { triggerHaptic } from '../../utils/haptics';

Component({
  options: {
    styleIsolation: 'apply-shared',
  },

  properties: {
    visible: { type: Boolean, value: false },
  },

  data: {
    drawn: false,
    slip: FORTUNE_SLIPS[0] as FortuneSlip,
    slipNumLabel: '第一签',
    shaking: false,
  },

  observers: {
    visible(v: boolean) {
      if (v) {
        this.setData({ drawn: false, shaking: false });
        this.startShakeWatch();
      } else {
        this.stopShakeWatch();
      }
    },
  },

  lifetimes: {
    created() {
      (this as unknown as Record<string, unknown>)._lastShakeAt = 0;
      (this as unknown as Record<string, unknown>)._accelHandler = null;
    },
    detached() {
      this.stopShakeWatch();
    },
  },

  methods: {
    noop() {},

    startShakeWatch() {
      try {
        const self = this as unknown as Record<string, unknown>;
        if (self._accelHandler) return;
        const handler = (res: WechatMiniprogram.OnAccelerometerChangeListenerResult) => {
          const force = Math.abs(res.x) + Math.abs(res.y) + Math.abs(res.z);
          const now = Date.now();
          const last = Number(self._lastShakeAt) || 0;
          if (force > 2.6 && now - last > 1200) {
            self._lastShakeAt = now;
            this.drawRandomSlip();
          }
        };
        self._accelHandler = handler;
        wx.onAccelerometerChange(handler);
        wx.startAccelerometer({ interval: 'normal' });
      } catch {
        // Simulator without accelerometer: gracefully ignore
      }
    },

    stopShakeWatch() {
      try {
        const self = this as unknown as Record<string, unknown>;
        if (self._accelHandler) {
          wx.offAccelerometerChange(
            self._accelHandler as unknown as WechatMiniprogram.OffAccelerometerChangeCallback
          );
          self._accelHandler = null;
          wx.stopAccelerometer({});
        }
      } catch {
        // ignore
      }
    },

    drawRandomSlip() {
      if (this.data.shaking) return;
      const idx = Math.floor(Math.random() * FORTUNE_SLIPS.length);
      const labels = ['第一签', '第二签', '第三签', '第四签', '第五签', '第六签', '第七签', '第八签', '第九签', '第十签', '第十一签', '第十二签'];
      triggerHaptic('medium');
      this.setData({ shaking: true });
      setTimeout(() => {
        this.setData({
          drawn: true,
          slip: FORTUNE_SLIPS[idx],
          slipNumLabel: FORTUNE_SLIPS[idx].numLabel || labels[idx] || '上上签',
          shaking: false,
        });
      }, 420);
    },

    onShakeDraw() {
      this.drawRandomSlip();
    },

    onDrawAgain() {
      this.setData({ drawn: false });
      this.drawRandomSlip();
    },

    onAccept() {
      triggerHaptic('light');
      wx.showToast({ title: `已收下「${this.data.slip.title}」`, icon: 'success' });
      this.triggerEvent('close');
    },

    onClose() {
      this.triggerEvent('close');
    },
  },
});
