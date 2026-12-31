import { useRef } from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { usePermissionPromptStore } from '../../store/permission-prompt-store.js';
import { PermissionArt } from './permission-art.jsx';
import { PermissionBody } from './permission-body.jsx';

const ID = 'permission-prompt';

// La hoja que se abre antes del diálogo del sistema. Se monta una vez, en la raíz.
export function PermissionPrompt() {
  const insets = useSafeAreaInsets();
  const { kind, blocked, answer } = usePermissionPromptStore();
  const shown = useRef(null);
  if (kind) shown.current = { blocked, kind };
  const content = shown.current;
  if (!content) return null;
  const close = () => answer(false);
  return (
    <Modal animationType="slide" nativeID={`${ID}-modal`} onRequestClose={close} statusBarTranslucent testID={`${ID}-modal`} transparent visible={Boolean(kind)}>
      {/* Fondo y hoja hermanos: si no, en Android la hoja no se desplaza. */}
      <View className="flex-1 justify-end" nativeID={`${ID}-layer`} testID={`${ID}-layer`}>
        <Pressable accessibilityLabel="Cerrar" className="absolute inset-0 bg-black/60" nativeID={`${ID}-backdrop`} onPress={close} testID={`${ID}-backdrop`} />
        <View className="max-h-[92%] w-full max-w-lg self-center overflow-hidden rounded-t-3xl bg-surface-light dark:bg-surface" nativeID={`${ID}-card`} testID={`${ID}-card`}>
          <ScrollView bounces={false} nativeID={`${ID}-scroll`} style={{ flexGrow: 0, flexShrink: 1 }} testID={`${ID}-scroll`}>
            <View className="items-center justify-center bg-hero py-8" nativeID={`${ID}-stage`} testID={`${ID}-stage`}><PermissionArt idPrefix={ID} kind={content.kind} /></View>
            <View className="px-6 pt-6" nativeID={`${ID}-content`} style={{ paddingBottom: insets.bottom + 16 }} testID={`${ID}-content`}>
              <PermissionBody blocked={content.blocked} idPrefix={ID} kind={content.kind} onAccept={() => answer(true)} onSkip={close} />
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
