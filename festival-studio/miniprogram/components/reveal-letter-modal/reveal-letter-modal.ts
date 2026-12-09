import type { PublicContributionView } from '../../types/domain';
import { triggerHaptic } from '../../utils/haptics';

Component({
  options: {
    styleIsolation: 'apply-shared',
  },

  properties: {
    visible: { type: Boolean, value: false },
    items: { type: Array, value: [] },
    activeId: { type: String, value: '' },
    unlockDateLabel: { type: String, value: '2027.02.05 20:00' },
    isOwner: { type: Boolean, value: true },
  },

  data: {
    currentIndex: 0,
    totalCount: 0,
    currentItem: null as PublicContributionView | null,
    tearing: false,
  },

  observers: {
    'visible, items, activeId'(visible: boolean, items: PublicContributionView[], activeId: string) {
      if (!visible) return;
      const list = Array.isArray(items) ? items : [];
      if (list.length === 0) {
        this.setData({ currentItem: null, totalCount: 0, currentIndex: 0 });
        return;
      }
      const idx = Math.max(0, list.findIndex((x) => x.id === activeId));
      this.setData({
        currentIndex: idx,
        totalCount: list.length,
        currentItem: list[idx],
        tearing: false,
      });
    },
  },

  methods: {
    noop() {},

    onClose() {
      this.triggerEvent('close');
    },

    onPrev() {
      const list = (this.data.items as PublicContributionView[]) || [];
      if (this.data.currentIndex <= 0 || list.length === 0) return;
      const nextIdx = this.data.currentIndex - 1;
      triggerHaptic('light');
      this.setData({
        currentIndex: nextIdx,
        currentItem: list[nextIdx],
        tearing: false,
      });
    },

    onNext() {
      const list = (this.data.items as PublicContributionView[]) || [];
      if (this.data.currentIndex >= list.length - 1) return;
      const nextIdx = this.data.currentIndex + 1;
      triggerHaptic('light');
      this.setData({
        currentIndex: nextIdx,
        currentItem: list[nextIdx],
        tearing: false,
      });
    },

    onUnseal() {
      const item = this.data.currentItem;
      if (!item || !item.id || item.isLocked) return;
      triggerHaptic('medium');
      this.setData({ 'currentItem.isUnsealed': true });
      this.triggerEvent('unseal', { id: item.id });
    },

    onRedeem() {
      const item = this.data.currentItem;
      if (!item || !item.id) return;
      triggerHaptic('medium');
      this.setData({ tearing: true });
      setTimeout(() => {
        this.setData({ tearing: false });
        this.triggerEvent('redeem', { id: item.id });
      }, 260);
    },

    onDelete() {
      const item = this.data.currentItem;
      if (!item || !item.id) return;
      this.triggerEvent('delete', { id: item.id });
    },

    onReport() {
      const item = this.data.currentItem;
      if (!item || !item.id) return;
      this.triggerEvent('report', { id: item.id });
    },
  },
});
