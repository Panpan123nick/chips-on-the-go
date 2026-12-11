import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

let enabled = true;

export function setHapticsEnabled(on: boolean) {
  enabled = on;
}

const active = () => enabled && Platform.OS !== 'web';

// Light tick for steppers and toggles.
export function tick() {
  if (active()) Haptics.selectionAsync().catch(() => {});
}

// Firmer bump for buttons that move you to the next screen.
export function thump() {
  if (active()) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
}
