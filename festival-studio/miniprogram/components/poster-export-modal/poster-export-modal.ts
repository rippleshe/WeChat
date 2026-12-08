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

          // 1. Warm Shironeri paper outer scroll background
          ctx.fillStyle = '#FCFAF2';
          ctx.fillRect(0, 0, w, h);

          // 2. Load real courtyard skin + UI vector frames + real lit lantern PNGs in parallel
          const list = ((this.data.contributions as PublicContributionView[]) || []).filter(
            (c) => c.pageIndex === this.data.pageIndex
          );
          const [bgImg, plaqueImg, sealImg, ...lanternImgs] = await Promise.all([
            loadCanvasImage(canvas, this.data.skinImage),
            loadCanvasImage(canvas, '/assets/ui/plaque_frame.png'),
            loadCanvasImage(canvas, '/assets/ui/seal_frame_open.png'),
            ...list.map((c) => loadCanvasImage(canvas, c.lanternImage)),
          ]);
          const customDrawImgs = await Promise.all(
            list.map((c) => loadCanvasImage(canvas, c.customDrawingPath || ''))
          );

          // 3. Draw framed courtyard scene inside a refined paper-scroll window
          const padX = 14;
          const padTop = 14;
          const sceneW = w - padX * 2;
          const sceneH = Math.round(h * 0.74);

          ctx.save();
          ctx.beginPath();
          ctx.rect(padX, padTop, sceneW, sceneH);
          ctx.clip();

          if (bgImg) {
            ctx.drawImage(bgImg, padX, padTop, sceneW, sceneH);
          } else {
            const grad = ctx.createLinearGradient(0, padTop, 0, padTop + sceneH);
            grad.addColorStop(0, '#240D12');
            grad.addColorStop(0.6, '#4A1820');
            grad.addColorStop(1, '#712527');
            ctx.fillStyle = grad;
            ctx.fillRect(padX, padTop, sceneW, sceneH);
          }

          // Subtle warm lantern ambiance overlay
          const warm = ctx.createRadialGradient(w / 2, padTop + sceneH * 0.5, 10, w / 2, padTop + sceneH * 0.5, sceneW * 0.65);
          warm.addColorStop(0, 'rgba(245, 194, 91, 0.28)');
          warm.addColorStop(1, 'rgba(245, 194, 91, 0)');
          ctx.fillStyle = warm;
          ctx.fillRect(padX, padTop, sceneW, sceneH);

          // 4. Draw EVERY real lit lantern at its exact normalized slot coordinates!
          list.forEach((c, idx) => {
            const slot = COURTYARD_SLOTS[c.slotIndex];
            const img = lanternImgs[idx];
            if (!slot || !img) return;
            const cx = padX + (slot.x / 100) * sceneW;
            const cy = padTop + (slot.y / 100) * sceneH;
            const lw = Math.round(44 * slot.scale);
            const lh = Math.round(74 * slot.scale);

            // Soft amber lantern glow
            const lg = ctx.createRadialGradient(cx, cy + lh * 0.32, 2, cx, cy + lh * 0.32, lw * 0.85);
            lg.addColorStop(0, 'rgba(245, 194, 91, 0.55)');
            lg.addColorStop(1, 'rgba(245, 194, 91, 0)');
            ctx.fillStyle = lg;
            ctx.beginPath();
            ctx.arc(cx, cy + lh * 0.32, lw * 0.85, 0, Math.PI * 2);
            ctx.fill();

            ctx.drawImage(img, cx - lw / 2, cy - lh * 0.14, lw, lh);
            const diyImg = customDrawImgs[idx];
            if (diyImg) {
              ctx.drawImage(diyImg, cx - lw * 0.24, cy + lh * 0.16, lw * 0.48, lh * 0.32);
            }
          });

          // 5. Plaque & Title inside top of scene (crimson-lacquer pill for Moon-Gate readability)
          const pillW = Math.min(sceneW - 28, 224);
          const pillH = 44;
          const pillX = (w - pillW) / 2;
          const pillY = padTop + 14;
          ctx.fillStyle = 'rgba(94, 20, 22, 0.88)';
          ctx.fillRect(pillX, pillY, pillW, pillH);
          ctx.strokeStyle = '#F5C25B';
          ctx.lineWidth = 1.2;
          ctx.strokeRect(pillX, pillY, pillW, pillH);

          ctx.fillStyle = '#FDE5A8';
          ctx.font = '600 15px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(this.data.title, w / 2, pillY + 20);

          ctx.fillStyle = '#FFFBF3';
          ctx.font = '500 10px sans-serif';
          ctx.fillText(`${this.data.atmosphereTitle} · 已亮 ${this.data.lanternCount} 盏花灯`, w / 2, pillY + 36);

          const pw = 112;
          const ph = 34;
          const py = padTop + sceneH * 0.21;
          if (plaqueImg) {
            ctx.drawImage(plaqueImg, (w - pw) / 2, py, pw, ph);
          } else {
            ctx.fillStyle = '#9E231D';
            ctx.fillRect((w - pw) / 2, py, pw, ph);
            ctx.strokeStyle = '#F5C25B';
            ctx.lineWidth = 1.2;
            ctx.strokeRect((w - pw) / 2, py, pw, ph);
          }
          ctx.fillStyle = '#FDE5A8';
          ctx.font = '600 12px sans-serif';
          ctx.fillText(this.data.plaque, w / 2, py + 23);

          ctx.restore();

          // Gold inner frame border around courtyard window
          ctx.strokeStyle = '#D8A762';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(padX, padTop, sceneW, sceneH);

          // 6. Refined editorial paper footer with carved seal stamp
          const footY = padTop + sceneH;
          ctx.fillStyle = '#332520';
          ctx.font = '600 15px sans-serif';
          ctx.textAlign = 'left';
          ctx.fillText(this.data.title || '一院暖灯 · 纪念页', 22, footY + 34);

          ctx.fillStyle = '#6E5950';
          ctx.font = '400 11px sans-serif';
          ctx.fillText(`约定 ${this.data.unlockDateLabel} 一同启封`, 22, footY + 56);

          // Carved cinnabar seal stamp on bottom right
          if (sealImg) {
            ctx.drawImage(sealImg, w - 58, footY + 18, 38, 38);
          } else {
            ctx.strokeStyle = '#B42D26';
            ctx.lineWidth = 1.5;
            ctx.strokeRect(w - 54, footY + 22, 32, 32);
          }
          ctx.fillStyle = '#B42D26';
          ctx.font = '600 11px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('丁未', w - 39, footY + 41);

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
