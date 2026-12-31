import { AppState, Linking } from 'react-native';

// Abre los ajustes de la app y espera a que la persona vuelva.
export function openAppSettings() {
  return new Promise((resolve) => {
    let left = false;
    const subscription = AppState.addEventListener('change', (status) => {
      if (status !== 'active') left = true;
      else if (left) {
        subscription.remove();
        resolve();
      }
    });
    Linking.openSettings().catch(() => {
      subscription.remove();
      resolve();
    });
  });
}
