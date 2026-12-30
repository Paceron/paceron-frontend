import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Button } from '../components/shared/button.jsx';
import { MessageScreen } from '../components/shared/message-screen.jsx';
import { goBackOr } from '../utils/go-back.js';

export default function NotFoundScreen() {
  const router = useRouter();
  return (
    <SafeAreaView className="flex-1 bg-hero" edges={['top', 'bottom']} nativeID="not-found-screen" testID="not-found-screen">
      <MessageScreen icon="map-marker-question-outline" idPrefix="not-found" text="La página que buscás no existe o cambió de lugar." title="Te saliste del recorrido">
        <Button idPrefix="not-found-home-button" label="Ir al inicio" level="primary" onPress={() => router.replace('/')} size="lg" />
        <Button idPrefix="not-found-back-button" label="Volver" level="onHero" onPress={() => goBackOr(router)} size="lg" />
      </MessageScreen>
    </SafeAreaView>
  );
}
