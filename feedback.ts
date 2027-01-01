import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';
import * as Clipboard from 'expo-clipboard';

const native = Platform.OS !== 'web';

export function hapticTap(enabled: boolean) {
  if (!enabled || !native) return;
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
}

export function hapticStrong(enabled: boolean) {
  if (!enabled || !native) return;
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
}

export function hapticError(enabled: boolean) {
  if (!enabled || !native) return;
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
}

export async function copyText(text: string): Promise<boolean> {
  // strip the invisible direction marks used for display
  const clean = text.replace(/[\u202D\u202C]/g, '');
  try {
    await Clipboard.setStringAsync(clean);
    return true;
  } catch {
    return false;
  }
}
