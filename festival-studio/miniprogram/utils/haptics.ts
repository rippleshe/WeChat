import { getSceneService } from '../services/sceneService';

export function triggerHaptic(level: 'light' | 'medium' = 'light'): void {
  try {
    const prefs = getSceneService().getPreferences();
    if (prefs.enableHaptics === false) return;
    if (typeof wx !== 'undefined' && typeof wx.vibrateShort === 'function') {
      wx.vibrateShort({ type: level });
    }
  } catch {
    // Simulator or unsupported device: silently ignore
  }
}
