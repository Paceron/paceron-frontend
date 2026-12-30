import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PermissionArt } from './permission-art.jsx';
import { PermissionBody } from './permission-body.jsx';

// A pantalla completa, para lo que sin el permiso no se puede usar (el escáner).
export function PermissionScreen({ kind, blocked, idPrefix, onAccept, onSkip, skipLabel }) {
  return (
    <SafeAreaView className="flex-1 bg-hero" edges={['top', 'bottom']} nativeID={`${idPrefix}-root`} testID={`${idPrefix}-root`}>
      <ScrollView bounces={false} contentContainerStyle={{ flexGrow: 1 }} nativeID={`${idPrefix}-scroll`} testID={`${idPrefix}-scroll`}>
        <View className="grow items-center justify-center py-10" nativeID={`${idPrefix}-stage`} style={{ minHeight: 230 }} testID={`${idPrefix}-stage`}><PermissionArt idPrefix={idPrefix} kind={kind} /></View>
        <View className="items-center rounded-t-3xl bg-surface-light px-6 pb-6 pt-7 dark:bg-surface" nativeID={`${idPrefix}-sheet`} testID={`${idPrefix}-sheet`}>
          <View className="w-full max-w-md" nativeID={`${idPrefix}-content`} testID={`${idPrefix}-content`}>
            <PermissionBody blocked={blocked} idPrefix={idPrefix} kind={kind} onAccept={onAccept} onSkip={onSkip} skipLabel={skipLabel} />
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
