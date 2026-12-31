import { useCallback, useEffect, useRef } from 'react';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import Toast from 'react-native-toast-message';
import { useAuthStore } from '../store/auth-store.js';
import { registerPushToken } from '../services/notifications.js';
import { getItem, setItem } from '../services/storage.js';
import { usePermissionPromptStore } from '../store/permission-prompt-store.js';
import { isSnoozed } from '../utils/permission-copy.js';
import { isAndroid } from '../utils/platform.js';
import { normalizeNotificationRoute } from '../utils/notification-route.js';

// Con la app abierta (foreground) no se muestra el banner nativo del
// sistema — se maneja con Toast en el segundo useEffect de abajo, mismo
// mecanismo de feedback que el resto de la app (ver
// docs/superpowers/specs/2026-08-16-notifications-design.md). Gateado por
// isAndroid igual que los dos useEffect de abajo — sin esto, este call a
// nivel de módulo corre en cualquier plataforma (usePushNotifications se
// monta global en app/_layout.jsx) y expo-notifications tira "Listening
// to push token changes is not yet fully supported on web" en consola web,
// sin que nada de nuestro código llame a un listener explícito.
if (isAndroid) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: false,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

const SNOOZE_KEY = 'paceron-notifications-snoozed-at';
// Que primero se vea el Inicio.
const PROMPT_DELAY_MS = 2500;

// Desde SDK 53, Expo Go ya no soporta push remoto (ni Android ni iOS) —
// llamar a las APIs de Notifications ahí solo genera warnings en consola sin
// aportar nada, la app sigue andando igual. `executionEnvironment` distingue
// Expo Go ('storeClient') de un build real (dev-client/standalone) donde sí
// hay soporte nativo completo.
const isExpoGo = Constants.executionEnvironment === 'storeClient';

// Pide permiso tras el login, registra el token contra el backend, y
// cablea los listeners de foreground (Toast) y tap-to-navigate
// (data.route). Android-only — en web/iOS no hace nada (isAndroid, no
// isMobile: iOS no está contemplado todavía, aunque isMobile lo incluya).
export function usePushNotifications() {
  const router = useRouter();
  const userId = useAuthStore((s) => s.userId);
  const hydrated = useAuthStore((s) => s.hydrated);
  const registeredForUserId = useRef(null);
  const pendingRouteRef = useRef(null);

  const navigateToNotificationRoute = useCallback((rawRoute) => {
    const route = normalizeNotificationRoute(rawRoute);
    if (!route) {
      if (__DEV__ && rawRoute) console.warn('[push] ruta de notificación inválida', { route: rawRoute });
      return;
    }
    if (!hydrated || !userId) {
      pendingRouteRef.current = route;
      return;
    }
    router.push(route);
  }, [hydrated, router, userId]);

  useEffect(() => {
    if (!hydrated || !userId || !pendingRouteRef.current) return;
    const route = pendingRouteRef.current;
    pendingRouteRef.current = null;
    router.push(route);
  }, [hydrated, router, userId]);

  useEffect(() => {
    if (!isAndroid || isExpoGo || !hydrated || !userId) return;
    if (registeredForUserId.current === userId) return;
    registeredForUserId.current = userId;

    (async () => {
      try {
        const { status: existingStatus, canAskAgain } = await Notifications.getPermissionsAsync();
        let finalStatus = existingStatus;
        if (existingStatus !== 'granted') {
          // Se explica antes de gastar la pregunta del sistema, y un "Ahora no" se
          // respeta unas semanas. Bloqueado ya no se insiste.
          if (canAskAgain === false || isSnoozed(await getItem(SNOOZE_KEY))) return;
          await new Promise((resolve) => setTimeout(resolve, PROMPT_DELAY_MS));
          if (!(await usePermissionPromptStore.getState().ask('notifications'))) {
            await setItem(SNOOZE_KEY, String(Date.now()));
            return;
          }
          const { status } = await Notifications.requestPermissionsAsync();
          finalStatus = status;
        }
        if (finalStatus !== 'granted') {
          if (__DEV__) console.warn('[push] permiso no concedido, no se registra token', { finalStatus });
          return;
        }

        const projectId = Constants.expoConfig?.extra?.eas?.projectId;
        const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });
        await registerPushToken(token, 'android');
        if (__DEV__) console.log('[push] token registrado contra el backend', { token });
      } catch (err) {
        // best-effort — permiso rechazado o fallo de red no debe romper
        // el arranque de la app; el badge in-app sigue siendo el fallback.
        // El log (solo __DEV__) es a propósito: sin él, un fallo de
        // registro (token/permiso/red) es indistinguible de "todo bien
        // pero no llegó ninguna notificación" — bug reportado 2026-11-12
        // donde no se podía saber en qué paso se estaba perdiendo.
        if (__DEV__) console.warn('[push] error registrando token', err?.message ?? err);
      }
    })();
  }, [hydrated, userId]);

  useEffect(() => {
    if (!isAndroid || isExpoGo) return undefined;

    // Tap con la app CERRADA (cold start): el evento nativo puede dispararse
    // antes de que este efecto llegue a suscribir el listener de abajo (la
    // app recién está arrancando), así que esa respuesta se pierde y el
    // usuario termina en la ruta inicial (Home) en vez de en `data.route` —
    // el bug reportado de "las notificaciones llevan a Home en vez de a la
    // pantalla correcta". getLastNotificationResponseAsync() recupera esa
    // respuesta "perdida" una sola vez al montar (gateado por isAndroid:
    // en web esa llamada tira UnavailabilityError, el módulo del navegador
    // no la implementa — por eso va DENTRO de este efecto ya gateado, no
    // como el hook useLastNotificationResponse suelto, que se llamaría
    // incondicionalmente y rompería ahí). clearLastNotificationResponseAsync
    // es necesario: sin limpiarla, cada apertura futura de la app (no solo
    // la causada por el tap) volvería a navegar a esa misma ruta vieja para
    // siempre, en vez de una sola vez.
    (async () => {
      try {
        const response = await Notifications.getLastNotificationResponseAsync();
        if (!response) return;
        const route = response.notification.request.content.data?.route;
        if (__DEV__) console.log('[push] respuesta de cold-start recuperada', { route });
        if (route) navigateToNotificationRoute(route);
        await Notifications.clearLastNotificationResponseAsync();
      } catch (err) {
        // best-effort, mismo criterio que el resto del archivo
        if (__DEV__) console.warn('[push] error recuperando respuesta de cold-start', err?.message ?? err);
      }
    })();

    const foregroundSub = Notifications.addNotificationReceivedListener((notification) => {
      const { title, body, data } = notification.request.content;
      if (__DEV__) console.log('[push] notificación recibida en foreground', { title, body, data });
      Toast.show({
        type: 'info',
        text1: title ?? '',
        text2: body ?? '',
        // Mismo destino que el tap del banner nativo (responseSub de abajo) —
        // antes tocar este toast solo lo cerraba, sin navegar a nada (bug
        // reportado 2026-11-12: "adentro de la app no te lleva a la pantalla
        // correcta").
        onPress: data?.route ? () => navigateToNotificationRoute(data.route) : undefined,
      });
    });

    const responseSub = Notifications.addNotificationResponseReceivedListener((response) => {
      const route = response.notification.request.content.data?.route;
      if (__DEV__) console.log('[push] tap sobre notificación (app abierta/background)', { route });
      if (route) navigateToNotificationRoute(route);
    });

    return () => {
      foregroundSub.remove();
      responseSub.remove();
    };
  }, [navigateToNotificationRoute]);
}
