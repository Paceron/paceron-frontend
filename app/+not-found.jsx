import { Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { PaceronBrand } from '../components/brand/paceron-brand.jsx';
import { Button } from '../components/shared/button.jsx';
import { PageReveal } from '../components/shared/page-reveal.jsx';

export default function NotFoundScreen() {
  const router = useRouter();

  return (
    <SafeAreaView className="flex-1 bg-paper dark:bg-ink" edges={['top', 'bottom']} nativeID="not-found-screen" testID="not-found-screen">
      <PageReveal idPrefix="not-found-screen-page-reveal">
        <SafeAreaView className="flex-1 items-center justify-center px-6" edges={[]} nativeID="not-found-screen-content" testID="not-found-screen-content">
          <PaceronBrand size={16} style={{ marginBottom: 24 }} />
          <Text accessibilityRole="header" className="mb-2 text-center text-2xl text-on-light dark:text-white" nativeID="not-found-screen-title" style={{ fontFamily: 'Orbitron_700Bold' }} testID="not-found-screen-title">Página no encontrada</Text>
          <Text className="mb-8 max-w-sm text-center text-sm leading-5 text-muted-light dark:text-slate-400" nativeID="not-found-screen-subtitle" testID="not-found-screen-subtitle">
            La ruta que buscás no existe o cambió de lugar.
          </Text>
          <Button icon="home-outline" idPrefix="not-found-screen-home-button" label="Volver al inicio" level="primary" onPress={() => router.replace('/')} />
        </SafeAreaView>
      </PageReveal>
    </SafeAreaView>
  );
}
