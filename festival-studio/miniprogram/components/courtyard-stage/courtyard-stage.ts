import { COURTYARD_SLOTS } from '../../themes/lantern-2027';
import type { PublicContributionView, SceneSlot } from '../../types/domain';
import { triggerHaptic } from '../../utils/haptics';

interface RenderedSlot extends SceneSlot {
  contribution: PublicContributionView | null;
  boxWidthRpx: number;
  boxHeightRpx: number;
}

Component({
  options: {
    styleIsolation: 'apply-shared',
  },

  properties: {
    skinImage: { type: String, value: '/assets/scenes/scene_plum_courtyard.jpg' },
    plaque: { type: String, value: '灯火可亲' },
    warmOpacity: { type: Number, value: 0.32 },
    contributions: { type: Array, value: [] },
    pageIndex: { type: Number, value: 0 },
    showEmptyHooks: { type: Boolean, value: true },
    showSenderTag: { type: Boolean, value: true },
    showTags: { type: Boolean, value: true },
    selectedId: { type: String, value: '' },
    justLitSlot: { type: Number, value: -1 },
    enableFireworks: { type: Boolean, value: true },
    reduceMotion: { type: Boolean, value: false },
    compact: { type: Boolean, value: false },
  },

  data: {
    renderedSlots: [] as RenderedSlot[],
  },

  observers: {
    'contributions, pageIndex'() {
      this.rebuildSlots();
    },
  },

  lifetimes: {
    attached() {
      this.rebuildSlots();
    },
  },

  methods: {
    rebuildSlots() {
      const list = Array.isArray(this.data.contributions)
        ? (this.data.contributions as PublicContributionView[])
        : [];
      const pageIndex = Number(this.data.pageIndex) || 0;
      const pageItems = list.filter((c) => c.pageIndex === pageIndex);
      const compact = Boolean(this.data.compact);
      const baseW = compact ? 54 : 108;
      const baseH = compact ? 88 : 176;
      const rendered: RenderedSlot[] = COURTYARD_SLOTS.map((slot) => ({
        ...slot,
        contribution: pageItems.find((c) => c.slotIndex === slot.slotIndex) || null,
        boxWidthRpx: Math.round(baseW * slot.scale),
        boxHeightRpx: Math.round(baseH * slot.scale),
      }));
      this.setData({ renderedSlots: rendered });
    },
    onTapLantern(e: WechatMiniprogram.TouchEvent) {
      const id = String(e.currentTarget.dataset.id || '');
      if (!id) return;
      triggerHaptic('light');
      this.triggerEvent('selectlantern', { id });
    },

    onTapEmptySlot(e: WechatMiniprogram.TouchEvent) {
      const slotIndex = Number(e.currentTarget.dataset.slot);
      triggerHaptic('light');
      this.triggerEvent('selectempty', { slotIndex });
    },
  },
});
