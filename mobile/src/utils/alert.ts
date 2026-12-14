import { Alert, Platform } from 'react-native';

/**
 * Cross-platform alert helper:
 * React Native Web treats Alert.alert() as a no-op, so fall back to window.alert on web.
 */
export function showAlert(title: string, message?: string): void {
  if (Platform.OS === 'web') {
    const text = message ? `${title}\n${message}` : title;
    if (typeof window !== 'undefined' && typeof window.alert === 'function') {
      window.alert(text);
    }
    return;
  }
  Alert.alert(title, message);
}
