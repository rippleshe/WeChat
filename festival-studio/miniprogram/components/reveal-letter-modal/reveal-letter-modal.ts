Component({
  properties: {
    visible: { type: Boolean, value: false },
    item: { type: Object, value: {} },
    unlockDateLabel: { type: String, value: '2027.02.05 20:00' },
    isOwner: { type: Boolean, value: true },
  },

  methods: {
    noop() {},

    onClose() {
      this.triggerEvent('close');
    },

    onRedeem() {
      const item = this.data.item as { id?: string } | null;
      if (!item || !item.id) return;
      this.triggerEvent('redeem', { id: item.id });
    },

    onDelete() {
      const item = this.data.item as { id?: string } | null;
      if (!item || !item.id) return;
      this.triggerEvent('delete', { id: item.id });
    },

    onReport() {
      const item = this.data.item as { id?: string } | null;
      if (!item || !item.id) return;
      this.triggerEvent('report', { id: item.id });
    },
  },
});
