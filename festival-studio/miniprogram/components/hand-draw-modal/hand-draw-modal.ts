interface DrawPoint {
  x: number;
  y: number;
}

interface DrawStroke {
  color: string;
  width: number;
  points: DrawPoint[];
}

const MAX_POINTS_PER_STROKE = 260;

Component({
  options: {
    styleIsolation: 'apply-shared',
  },

  properties: {
    visible: { type: Boolean, value: false },
    resetSeq: { type: Number, value: 0 },
  },

  data: {
    inks: [
      { name: '朱砂红', hex: '#C8362B' },
      { name: '鎏金黄', hex: '#E8A849' },
      { name: '松烟墨', hex: '#2B1E1A' },
    ],
    activeInk: '#C8362B',
    strokeWidth: 7,
    strokeCount: 0,
  },

  observers: {
    visible(v: boolean) {
      if (v) {
        setTimeout(() => this.initCanvas(), 60);
      }
    },
    resetSeq(seq: number) {
      if (seq > 0) {
        const self = this as unknown as Record<string, unknown>;
        self._strokes = [];
        self._activeStroke = null;
        this.redrawAll();
        this.setData({ strokeCount: 0 });
      }
    },
  },

  lifetimes: {
    created() {
      // Non-reactive canvas state to avoid high-frequency setData
      (this as unknown as Record<string, unknown>)._canvas = null;
      (this as unknown as Record<string, unknown>)._ctx = null;
      (this as unknown as Record<string, unknown>)._strokes = [] as DrawStroke[];
      (this as unknown as Record<string, unknown>)._activeStroke = null as DrawStroke | null;
      (this as unknown as Record<string, unknown>)._rect = { left: 0, top: 0, width: 300, height: 230 };
    },
  },

  methods: {
    noop() {},

    initCanvas() {
      const query = this.createSelectorQuery();
      query
        .select('#lanternDrawCanvas')
        .fields({ node: true, size: true, rect: true })
        .exec((res) => {
          const item = res && res[0];
          if (!item || !item.node) return;
          const canvas = item.node as WechatMiniprogram.Canvas;
          const ctx = canvas.getContext('2d');
          const dpr = (typeof wx.getWindowInfo === 'function' ? wx.getWindowInfo().pixelRatio : 2) || 2;
          canvas.width = Math.round(item.width * dpr);
          canvas.height = Math.round(item.height * dpr);
          ctx.scale(dpr, dpr);
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';

          const self = this as unknown as Record<string, unknown>;
          self._canvas = canvas;
          self._ctx = ctx;
          self._rect = { left: item.left, top: item.top, width: item.width, height: item.height };
          this.redrawAll();
        });
    },

    getLocalPoint(e: WechatMiniprogram.TouchEvent): DrawPoint | null {
      const touch = (e.touches && e.touches[0]) as unknown as {
        x?: number;
        y?: number;
        clientX: number;
        clientY: number;
      } | undefined;
      if (!touch) return null;
      const self = this as unknown as Record<string, unknown>;
      const rect = self._rect as { left: number; top: number };
      const x = typeof touch.x === 'number' ? touch.x : touch.clientX - rect.left;
      const y = typeof touch.y === 'number' ? touch.y : touch.clientY - rect.top;
      return { x, y };
    },

    onTouchStart(e: WechatMiniprogram.TouchEvent) {
      const pt = this.getLocalPoint(e);
      if (!pt) return;
      const stroke: DrawStroke = {
        color: this.data.activeInk,
        width: this.data.strokeWidth,
        points: [pt],
      };
      const self = this as unknown as Record<string, unknown>;
      self._activeStroke = stroke;
      const strokes = self._strokes as DrawStroke[];
      strokes.push(stroke);
      this.redrawAll();
      this.setData({ strokeCount: strokes.length });
    },

    onTouchMove(e: WechatMiniprogram.TouchEvent) {
      const pt = this.getLocalPoint(e);
      const self = this as unknown as Record<string, unknown>;
      const stroke = self._activeStroke as DrawStroke | null;
      const ctx = self._ctx as WechatMiniprogram.CanvasContext | {
        strokeStyle: string;
        lineWidth: number;
        beginPath(): void;
        moveTo(x: number, y: number): void;
        lineTo(x: number, y: number): void;
        stroke(): void;
      } | null;
      if (!pt || !stroke || !ctx || stroke.points.length >= MAX_POINTS_PER_STROKE) return;

      const prev = stroke.points[stroke.points.length - 1];
      stroke.points.push(pt);
      (ctx as { strokeStyle: string }).strokeStyle = stroke.color;
      (ctx as { lineWidth: number }).lineWidth = stroke.width;
      ctx.beginPath();
      ctx.moveTo(prev.x, prev.y);
      ctx.lineTo(pt.x, pt.y);
      ctx.stroke();
    },

    onTouchEnd() {
      const self = this as unknown as Record<string, unknown>;
      self._activeStroke = null;
    },

    redrawAll() {
      const self = this as unknown as Record<string, unknown>;
      const ctx = self._ctx as {
        clearRect(x: number, y: number, w: number, h: number): void;
        strokeStyle: string;
        lineWidth: number;
        beginPath(): void;
        moveTo(x: number, y: number): void;
        lineTo(x: number, y: number): void;
        stroke(): void;
      } | null;
      const rect = self._rect as { width: number; height: number };
      const strokes = (self._strokes as DrawStroke[]) || [];
      if (!ctx) return;

      ctx.clearRect(0, 0, rect.width, rect.height);
      for (const s of strokes) {
        if (s.points.length === 0) continue;
        ctx.strokeStyle = s.color;
        ctx.lineWidth = s.width;
        ctx.beginPath();
        ctx.moveTo(s.points[0].x, s.points[0].y);
        if (s.points.length === 1) {
          ctx.lineTo(s.points[0].x + 0.5, s.points[0].y + 0.5);
        } else {
          for (let i = 1; i < s.points.length - 1; i++) {
            const xc = (s.points[i].x + s.points[i + 1].x) / 2;
            const yc = (s.points[i].y + s.points[i + 1].y) / 2;
            (ctx as unknown as { quadraticCurveTo(cpx: number, cpy: number, x: number, y: number): void })
              .quadraticCurveTo(s.points[i].x, s.points[i].y, xc, yc);
          }
          const last = s.points[s.points.length - 1];
          ctx.lineTo(last.x, last.y);
        }
        ctx.stroke();
      }
    },

    onPickInk(e: WechatMiniprogram.TouchEvent) {
      const hex = String(e.currentTarget.dataset.hex || '#C8362B');
      this.setData({ activeInk: hex });
    },

    onPickWidth(e: WechatMiniprogram.TouchEvent) {
      const w = Number(e.currentTarget.dataset.w) || 7;
      this.setData({ strokeWidth: w });
    },

    onUndo() {
      const self = this as unknown as Record<string, unknown>;
      const strokes = (self._strokes as DrawStroke[]) || [];
      if (strokes.length === 0) return;
      strokes.pop();
      this.redrawAll();
      this.setData({ strokeCount: strokes.length });
    },

    onClear() {
      const self = this as unknown as Record<string, unknown>;
      const strokes = (self._strokes as DrawStroke[]) || [];
      if (strokes.length === 0) return;
      wx.showModal({
        title: '清空画板',
        content: '确定要擦掉当前落墨重新画吗？',
        confirmColor: '#C8362B',
        success: (res) => {
          if (res.confirm) {
            self._strokes = [];
            this.redrawAll();
            this.setData({ strokeCount: 0 });
          }
        },
      });
    },

    onCancel() {
      this.triggerEvent('close');
    },

    onConfirmDraw() {
      const self = this as unknown as Record<string, unknown>;
      const strokes = (self._strokes as DrawStroke[]) || [];
      const canvas = self._canvas as WechatMiniprogram.Canvas | null;
      if (strokes.length === 0) {
        wx.showToast({ title: '先在宣纸上画两笔吧', icon: 'none' });
        return;
      }
      if (!canvas) {
        wx.showToast({ title: '画板初始化中，请重试', icon: 'none' });
        return;
      }

      const rect = (self._rect as { width: number; height: number }) || { width: 320, height: 250 };
      // Smart center crop onto the rice-paper lantern panel so brush strokes stay vivid & sharp
      const cropX = Math.round(rect.width * 0.31);
      const cropY = Math.round(rect.height * 0.27);
      const cropW = Math.max(40, Math.round(rect.width * 0.38));
      const cropH = Math.max(40, Math.round(rect.height * 0.44));

      wx.canvasToTempFilePath({
        canvas,
        x: cropX,
        y: cropY,
        width: cropW,
        height: cropH,
        fileType: 'png',
        destWidth: 360,
        destHeight: 344,
        success: (res) => {
          this.triggerEvent('complete', { tempFilePath: res.tempFilePath });
        },
        fail: () => {
          wx.showToast({ title: '导出失败，请稍后重试', icon: 'none' });
        },
      });
    },
  },
});
