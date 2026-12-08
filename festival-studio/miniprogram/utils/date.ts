export function formatCountdownText(revealAt: number, nowMs: number = Date.now()): string {
  const diff = revealAt - nowMs;
  if (diff <= 0) {
    return '除夕祝福已解封 · 点花灯读心里话';
  }
  const days = Math.floor(diff / (24 * 3600 * 1000));
  const hours = Math.floor((diff % (24 * 3600 * 1000)) / (3600 * 1000));
  if (days >= 1) {
    return `除夕拆祝福倒计时 · 还剩 ${days} 天`;
  }
  const mins = Math.max(1, Math.floor((diff % (3600 * 1000)) / (60 * 1000)));
  return `除夕拆祝福倒计时 · 仅剩 ${hours} 小时 ${mins} 分`;
}

export function formatUnlockDateLabel(revealAt: number): string {
  const d = new Date(revealAt);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  if (y <= 2026 && m === '01' && day === '01') {
    return '随时可拆';
  }
  return `${y}.${m}.${day} ${hh}:${mm}`;
}
