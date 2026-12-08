Component({
  properties: {
    visible: { type: Boolean, value: false },
    title: { type: String, value: '我的新春灯院' },
    plaque: { type: String, value: '灯火可亲' },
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
        .exec((res) => {
          const item = res && res[0];
          if (!item || !item.node) {
            this.setData({ rendering: false });
            return;
          }
          const canvas = item.node as WechatMiniprogram.Canvas;
          const ctx = canvas.getContext('2d');
          const dpr = wx.getWindowInfo().pixelRatio || 2;
          const w = item.width;
          const h = item.height;
          canvas.width = Math.round(w * dpr);
          canvas.height = Math.round(h * dpr);
          ctx.scale(dpr, dpr);
          (this as unknown as Record<string, unknown>)._canvas = canvas;

          // 1. Palace red-gold night sky gradient
          const grad = ctx.createLinearGradient(0, 0, 0, h * 0.78);
          grad.addColorStop(0, '#240D12');
          grad.addColorStop(0.55, '#4A1820');
          grad.addColorStop(1, '#712527');
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, w, h);

          // 2. Warm Xuan paper bottom footer
          ctx.fillStyle = '#FAF3E6';
          ctx.fillRect(0, h * 0.74, w, h * 0.26);

          // 3. Outer subtle gold border frame
          ctx.strokeStyle = 'rgba(245, 194, 91, 0.72)';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(12, 12, w - 24, h - 24);

          // 4. Moon & warm lantern glow circles
          ctx.fillStyle = '#FDE5A8';
          ctx.beginPath();
          ctx.arc(w * 0.8, h * 0.14, 18, 0, Math.PI * 2);
          ctx.fill();

          const lanternCoords = [
            [w * 0.28, h * 0.44, '#E36E3D'],
            [w * 0.5, h * 0.41, '#F5C25B'],
            [w * 0.72, h * 0.45, '#C8362B'],
            [w * 0.39, h * 0.57, '#F4BD68'],
            [w * 0.62, h * 0.58, '#DF5641'],
          ] as Array<[number, number, string]>;

          // Curved red eaves
          ctx.strokeStyle = '#F5C25B';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(14, h * 0.28);
          ctx.quadraticCurveTo(w * 0.5, h * 0.34, w - 14, h * 0.28);
          ctx.stroke();

          // Plaque box
          const pw = 108;
          const ph = 30;
          ctx.fillStyle = '#9E231D';
          ctx.fillRect((w - pw) / 2, h * 0.27, pw, ph);
          ctx.strokeStyle = '#F5C25B';
          ctx.lineWidth = 1.5;
          ctx.strokeRect((w - pw) / 2, h * 0.27, pw, ph);
          ctx.fillStyle = '#FDE5A8';
          ctx.font = '600 15px serif';
          ctx.textAlign = 'center';
          ctx.fillText(this.data.plaque, w / 2, h * 0.27 + 20);

          // Stylized glowing paper lanterns
          for (const [lx, ly, col] of lanternCoords) {
            ctx.fillStyle = 'rgba(245, 194, 91, 0.22)';
            ctx.beginPath();
            ctx.arc(lx, ly, 28, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = col;
            ctx.beginPath();
            ctx.arc(lx, ly, 15, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = '#F5C25B';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(lx, ly + 15);
            ctx.lineTo(lx, ly + 28);
            ctx.stroke();
          }

          // Top title
          ctx.fillStyle = '#FFFBF3';
          ctx.font = '700 20px serif';
          ctx.textAlign = 'center';
          ctx.fillText(this.data.title, w / 2, h * 0.14);

          ctx.fillStyle = '#FDE5A8';
          ctx.font = '500 12px sans-serif';
          ctx.fillText(`${this.data.atmosphereTitle} · 已亮 ${this.data.lanternCount} 盏花灯`, w / 2, h * 0.2);

          // Footer invitation text on Xuan paper
          ctx.fillStyle = '#2B1E1A';
          ctx.font = '600 15px serif';
          ctx.fillText('邀你来点亮一盏新春花灯', w / 2, h * 0.82);

          ctx.fillStyle = '#6B5248';
          ctx.font = '400 11px sans-serif';
          ctx.fillText(`约定 ${this.data.unlockDateLabel} 一起拆灯签`, w / 2, h * 0.88);

          // Red seal stamp on bottom right
          ctx.strokeStyle = '#C8362B';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(w - 54, h * 0.81, 30, 30);
          ctx.fillStyle = '#C8362B';
          ctx.font = '600 11px serif';
          ctx.fillText('丁未', w - 39, h * 0.81 + 19);

          this.setData({ rendering: false });
        });
    },

    onSaveAlbum() {
      const canvas = (this as unknown as Record<string, unknown>)._canvas as WechatMiniprogram.Canvas | null;
      if (!canvas) return;
      wx.canvasToTempFilePath({
        canvas,
        fileType: 'png',
        success: (res) => {
          wx.saveImageToPhotosAlbum({
            filePath: res.tempFilePath,
            success: () => {
              wx.showToast({ title: '已保存到相册', icon: 'success' });
              this.triggerEvent('close');
            },
            fail: () => {
              wx.showModal({
                title: '需要相册权限',
                content: '请在小程序设置中允许保存到相册，或先预览截图保存。',
                confirmText: '预览海报',
                confirmColor: '#C8362B',
                success: (m) => {
                  if (m.confirm) {
                    wx.previewImage({ urls: [res.tempFilePath] });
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
