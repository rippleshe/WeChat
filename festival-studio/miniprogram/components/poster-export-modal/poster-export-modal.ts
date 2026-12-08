import { COURTYARD_SLOTS } from '../../themes/lantern-2027';
import type { PublicContributionView } from '../../types/domain';
import { triggerHaptic } from '../../utils/haptics';

async function resolveImageSrc(src: string): Promise<string> {
  if (!src) return '';
  if (src.startsWith('cloud://') && typeof wx !== 'undefined' && wx.cloud) {
    try {
      const res = await wx.cloud.getTempFileURL({ fileList: [src] });
      const first = res && res.fileList && res.fileList[0];
      return (first && first.tempFileURL) || '';
    } catch {
      return '';
    }
  }
  return src;
}

async function loadCanvasImage(canvas: WechatMiniprogram.Canvas, src: string): Promise<WechatMiniprogram.Image | null> {
  const resolved = await resolveImageSrc(src);
  return new Promise((resolve) => {
    if (!resolved) {
      resolve(null);
      return;
    }
    const img = canvas.createImage();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = resolved;
  });
}

Component({
  properties: {
    visible: { type: Boolean, value: false },
    title: { type: String, value: '我的新春灯院' },
    plaque: { type: String, value: '灯火可亲' },
    skinImage: { type: String, value: '/assets/scenes/scene_plum_courtyard.jpg' },
    contributions: { type: Array, value: [] },
    pageIndex: { type: Number, value: 0 },
    lanternCount: { type: Number, value: 0 },
    atmosphereTitle: { type: String, value: '万家灯火' },
    unlockDateLabel: { type: String, value: '2027.02.05 20:00' },
  },

  data: {
    rendering: false,
  },

  observers: {
    visible(v: boolean) {
      if (v) {
        this.setData({ rendering: true });
        setTimeout(() => this.renderPoster(), 80);
      }
    },
  },

  lifetimes: {
    created() {
      (this as unknown as Record<string, unknown>)._canvas = null;
    },
  },

  methods: {
    noop() {},

    onClose() {
      this.triggerEvent('close');
    },

    renderPoster() {
      const query = this.createSelectorQuery();
      query
        .select('#courtyardPosterCanvas')
        .fields({ node: true, size: true })
        .exec(async (res) => {
          const item = res && res[0];
          if (!item || !item.node) {
            this.setData({ rendering: false });
            return;
          }
          const canvas = item.node as WechatMiniprogram.Canvas;
          const ctx = canvas.getContext('2d');
          const dpr = (typeof wx.getWindowInfo === 'function' ? wx.getWindowInfo().pixelRatio : 2) || 2;
          const w = item.width;
          const h = item.height;
          canvas.width = Math.round(w * dpr);
          canvas.height = Math.round(h * dpr);
          ctx.scale(dpr, dpr);
          (this as unknown as Record<string, unknown>)._canvas = canvas;

          // 1. Museum Xuan-paper scroll backing + double gilt & crimson filigree frame
          const paperGrad = ctx.createLinearGradient(0, 0, 0, h);
          paperGrad.addColorStop(0, '#FBF6EA');
          paperGrad.addColorStop(1, '#EFE2C9');
          ctx.fillStyle = paperGrad;
          ctx.fillRect(0, 0, w, h);

          ctx.strokeStyle = '#C99038';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(8, 8, w - 16, h - 16);
          ctx.strokeStyle = 'rgba(180, 45, 38, 0.55)';
          ctx.lineWidth = 0.9;
          ctx.strokeRect(12, 12, w - 24, h - 24);

          ctx.strokeStyle = '#B42D26';
          ctx.lineWidth = 1.3;
          [
            [15, 15, 1, 1],
            [w - 15, 15, -1, 1],
            [15, h - 15, 1, -1],
            [w - 15, h - 15, -1, -1],
          ].forEach(([cx, cy, dx, dy]) => {
            ctx.beginPath();
            ctx.moveTo(cx, cy + dy * 14);
            ctx.lineTo(cx, cy);
            ctx.lineTo(cx + dx * 14, cy);
            ctx.stroke();
          });

          // 2. Load courtyard skin + plaque + live lanterns in parallel
          const list = ((this.data.contributions as PublicContributionView[]) || []).filter(
            (c) => c.pageIndex === this.data.pageIndex
          );
          const [bgImg, plaqueImg, ...lanternImgs] = await Promise.all([
            loadCanvasImage(canvas, this.data.skinImage),
            loadCanvasImage(canvas, '/assets/ui/plaque_frame.png'),
            ...list.map((c) => loadCanvasImage(canvas, c.lanternImage)),
          ]);
          const customDrawImgs = await Promise.all(
            list.map((c) => loadCanvasImage(canvas, c.customDrawingPath || ''))
          );

          // 3. Draw crisp rounded Scroll Courtyard Window (uses artwork's natural Moon Gate!)
          const gateX = 20;
          const gateY = 28;
          const gateW = w - 40;
          const gateH = Math.round(h * 0.72);
          const r = 14;

          ctx.save();
          ctx.beginPath();
          ctx.moveTo(gateX + r, gateY);
          ctx.arcTo(gateX + gateW, gateY, gateX + gateW, gateY + gateH, r);
          ctx.arcTo(gateX + gateW, gateY + gateH, gateX, gateY + gateH, r);
          ctx.arcTo(gateX, gateY + gateH, gateX, gateY, r);
          ctx.arcTo(gateX, gateY, gateX + gateW, gateY, r);
          ctx.closePath();
          ctx.clip();

          if (bgImg) {
            ctx.drawImage(bgImg, gateX, gateY, gateW, gateH);
          } else {
            ctx.fillStyle = '#240D12';
            ctx.fillRect(gateX, gateY, gateW, gateH);
          }

          const warm = ctx.createRadialGradient(
            gateX + gateW / 2,
            gateY + gateH * 0.48,
            10,
            gateX + gateW / 2,
            gateY + gateH * 0.48,
            gateW * 0.7
          );
          warm.addColorStop(0, 'rgba(255, 206, 118, 0.22)');
          warm.addColorStop(1, 'rgba(28, 10, 12, 0.14)');
          ctx.fillStyle = warm;
          ctx.fillRect(gateX, gateY, gateW, gateH);

          // 4. Composite EVERY real hung lantern cleanly inside its courtyard slot
          list.forEach((c, idx) => {
            const slot = COURTYARD_SLOTS[c.slotIndex];
            const img = lanternImgs[idx];
            if (!slot || !img) return;
            const lx = gateX + (slot.x / 100) * gateW;
            const ly = gateY + ((slot.y - 4) / 100) * gateH;
            const lw = Math.round(35 * slot.scale);
            const lh = Math.round(57 * slot.scale);

            ctx.strokeStyle = 'rgba(232, 186, 108, 0.85)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(lx, ly - 12);
            ctx.lineTo(lx, ly);
            ctx.stroke();

            const lg = ctx.createRadialGradient(lx, ly + lh * 0.42, 2, lx, ly + lh * 0.42, lw * 0.72);
            lg.addColorStop(0, 'rgba(255, 224, 150, 0.48)');
            lg.addColorStop(1, 'rgba(255, 224, 150, 0)');
            ctx.fillStyle = lg;
            ctx.fillRect(lx - lw, ly - 8, lw * 2, lh + 16);

            ctx.drawImage(img, lx - lw / 2, ly, lw, lh);
            const diyImg = customDrawImgs[idx];
            if (diyImg) {
              ctx.drawImage(diyImg, lx - lw * 0.21, ly + lh * 0.28, lw * 0.42, lh * 0.34);
            }
          });
          ctx.restore();

          // Gilt border around courtyard window
          ctx.beginPath();
          ctx.moveTo(gateX + r, gateY);
          ctx.arcTo(gateX + gateW, gateY, gateX + gateW, gateY + gateH, r);
          ctx.arcTo(gateX + gateW, gateY + gateH, gateX, gateY + gateH, r);
          ctx.arcTo(gateX, gateY + gateH, gateX, gateY, r);
          ctx.arcTo(gateX, gateY, gateX + gateW, gateY, r);
          ctx.closePath();
          ctx.strokeStyle = '#C99038';
          ctx.lineWidth = 1.6;
          ctx.stroke();

          // 5. Plaque crest over top edge of window
          const pw = 104;
          const ph = 28;
          const py = 16;
          if (plaqueImg) {
            ctx.drawImage(plaqueImg, (w - pw) / 2, py, pw, ph);
          } else {
            ctx.fillStyle = '#9D1D17';
            ctx.fillRect((w - pw) / 2, py, pw, ph);
            ctx.strokeStyle = '#E5B55C';
            ctx.lineWidth = 1.3;
            ctx.strokeRect((w - pw) / 2, py, pw, ph);
          }
          ctx.fillStyle = '#FCE8B6';
          ctx.font = '600 12px "Noto Serif SC", "STZhongsong", "STSong", "FangSong", "PingFang SC", "Microsoft YaHei", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(this.data.plaque || '灯火可亲', w / 2, py + 19);

          // 6. Editorial colophon + square Zhuwen vermilion seal chop
          const footY = gateY + gateH;
          ctx.textAlign = 'left';
          ctx.fillStyle = '#332520';
          ctx.font = '600 15px "Noto Serif SC", "STZhongsong", "STSong", "FangSong", "PingFang SC", "Microsoft YaHei", sans-serif';
          ctx.fillText((this.data.title || '我的新春灯院').slice(0, 12), 22, footY + 26);

          ctx.fillStyle = '#B42D26';
          ctx.font = '600 11px "Noto Serif SC", "STZhongsong", "STSong", "FangSong", "PingFang SC", "Microsoft YaHei", sans-serif';
          ctx.fillText(`2027 丁未新春 · 共挂 ${this.data.lanternCount} 盏暖灯`, 22, footY + 45);

          ctx.fillStyle = '#6E5950';
          ctx.font = '400 10px "Noto Serif SC", "STZhongsong", "STSong", "FangSong", "PingFang SC", "Microsoft YaHei", sans-serif';
          ctx.fillText(`${this.data.unlockDateLabel} 同启 · 微信小程序「一院暖灯」`, 22, footY + 62);

          const sx = w - 60;
          const sy = footY + 14;
          ctx.fillStyle = '#B42D26';
          ctx.fillRect(sx, sy, 38, 38);
          ctx.strokeStyle = '#F7EFDF';
          ctx.lineWidth = 1.1;
          ctx.strokeRect(sx + 3, sy + 3, 32, 32);
          ctx.fillStyle = '#FFF7DF';
          ctx.font = '600 10px "Noto Serif SC", "STZhongsong", "STSong", "FangSong", "PingFang SC", "Microsoft YaHei", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('丁未', sx + 19, sy + 16);
          ctx.fillText('暖灯', sx + 19, sy + 30);
          ctx.textAlign = 'left';

          this.setData({ rendering: false });
        });
    },

    onSaveAlbum() {
      const canvas = (this as unknown as Record<string, unknown>)._canvas as WechatMiniprogram.Canvas | null;
      if (!canvas) return;
      triggerHaptic('light');
      wx.canvasToTempFilePath({
        canvas,
        fileType: 'png',
        destWidth: 1080,
        destHeight: 1728,
        success: (res) => {
          wx.saveImageToPhotosAlbum({
            filePath: res.tempFilePath,
            success: () => {
              wx.showToast({ title: '年画海报已存入相册', icon: 'success' });
              this.triggerEvent('close');
            },
            fail: () => {
              wx.showModal({
                title: '需要相册保存权限',
                content: '你可以先全屏预览长按保存，或前往设置开启相册权限。',
                cancelText: '去设置',
                confirmText: '预览海报',
                confirmColor: '#B42D26',
                success: (m) => {
                  if (m.confirm) {
                    wx.previewImage({ urls: [res.tempFilePath] });
                  } else if (m.cancel) {
                    wx.openSetting({});
                  }
                },
              });
            },
          });
        },
        fail: () => {
          wx.showToast({ title: '海报导出失败，请重试', icon: 'none' });
        },
      });
    },
  },
});
