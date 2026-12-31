import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { isWeb } from '../../utils/platform.js';
import { RequireAuth } from '../guards/require-auth.jsx';
import { ScreenBackButton } from '../shared/screen-back-button.jsx';
// Sin extensión a propósito: Metro resuelve .web.jsx vs .jsx por esto.
import { LocationPicker } from '../shared/location-picker';

// Pantalla interna sin entrada en ningún menú — solo alcanzable
// tipeando /profile/location-picker-testbed. Prueba LocationPicker en
// dispositivo real antes de que exista un consumidor real (el calendario
// de asignaciones). Ver docs/superpowers/specs/2026-09-16-location-picker-design.md.
function LocationPickerTestbedScreenContent() {
  const router = useRouter();
  const [value, setValue] = useState(null);
  const [cardValue, setCardValue] = useState(null);

  return (
    <ScrollView
      className="flex-1 bg-paper dark:bg-ink"
      contentContainerClassName="px-4 py-6"
      nativeID="location-picker-testbed-screen-scroll"
      showsVerticalScrollIndicator={false}
      testID="location-picker-testbed-screen-scroll"
    >
      <View className={`w-full self-center ${isWeb ? 'max-w-3xl' : ''}`} nativeID="location-picker-testbed-screen-container" testID="location-picker-testbed-screen-container">
        <View className="mb-6 flex-row items-center gap-2" nativeID="location-picker-testbed-screen-header" testID="location-picker-testbed-screen-header">
          <ScreenBackButton idPrefix="location-picker-testbed-screen-back" onPress={() => router.back()} />
          <Text
            className="text-xl text-on-light dark:text-white"
            nativeID="location-picker-testbed-screen-title"
            style={{ fontFamily: 'Orbitron_700Bold' }}
            testID="location-picker-testbed-screen-title"
          >
            Testbed de LocationPicker
          </Text>
        </View>

        <Text className="mb-2 text-sm font-semibold text-on-light dark:text-slate-200" nativeID="location-picker-testbed-compact-label" testID="location-picker-testbed-compact-label">
          variant=&quot;compact&quot; (uso real hoy: ubicación de sesión presencial)
        </Text>
        <LocationPicker onChange={setValue} value={value} />

        <Text
          className="mt-4 text-xs text-muted-light dark:text-slate-300"
          nativeID="location-picker-testbed-value"
          testID="location-picker-testbed-value"
        >
          {JSON.stringify(value, null, 2)}
        </Text>

        <Text className="mb-2 mt-8 text-sm font-semibold text-on-light dark:text-slate-200" nativeID="location-picker-testbed-card-label" testID="location-picker-testbed-card-label">
          variant=&quot;card&quot; (sin cablear todavía: pensado para registro/equipo)
        </Text>
        <LocationPicker onChange={setCardValue} value={cardValue} variant="card" />

        <Text
          className="mt-4 text-xs text-muted-light dark:text-slate-300"
          nativeID="location-picker-testbed-card-value"
          testID="location-picker-testbed-card-value"
        >
          {JSON.stringify(cardValue, null, 2)}
        </Text>
      </View>
    </ScrollView>
  );
}

export function LocationPickerTestbedScreen() {
  return (
    <RequireAuth>
      <LocationPickerTestbedScreenContent />
    </RequireAuth>
  );
}
