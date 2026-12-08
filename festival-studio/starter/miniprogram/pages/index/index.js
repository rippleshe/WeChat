const makeSlots = () => [[0,50,24],[1,35,41],[2,65,41],[3,25,60],[4,50,59],[5,75,60]].map(([id,x,y]) => ({id,x,y,filled:false,asset:'',message:''}));
Page({
 data: {slots:makeSlots(), selected:null, kind:'gift', message:''},
 selectSlot(e) {
  const id=Number(e.currentTarget.dataset.id), slot=this.data.slots.find(s=>s.id===id);
  if (!slot) return;
  if (slot.filled) { wx.showModal({title:'本地祝福',content:slot.message,showCancel:false}); return; }
  this.setData({selected:id,kind:'gift',message:''});
 },
 chooseKind(e) { const kind=e.currentTarget.dataset.kind; if (['gift','star'].includes(kind)) this.setData({kind}); },
 onInput(e) { this.setData({message:e.detail.value}); },
 hang() {
  const {selected,kind,slots}=this.data, message=this.data.message.trim();
  if (selected===null || !message) { wx.showToast({title:'先写一句话',icon:'none'}); return; }
  const index=slots.findIndex(s=>s.id===selected&&!s.filled); if(index<0)return;
  this.setData({[`slots[${index}].filled`]:true,[`slots[${index}].asset`]:`/assets/${kind}.png`,[`slots[${index}].message`]:message,selected:null,message:''});
 },
 reset() {this.setData({slots:makeSlots(),selected:null,kind:'gift',message:''});}
});
