import { useEffect, useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';
import { notifyWarning } from '../../utils/haptics.js';
import { LEAVE_KEPT, leaveOptions } from '../../utils/leave-team.js';
import { Button } from '../shared/button.jsx';

const ID = 'leave-modal';

function Option({ option, onPress }) {
  const colors = useThemeColors();
  const id = `${ID}-option-${option.id}`;
  return (
    <Pressable accessibilityLabel={`${option.title}. ${option.detail}`} accessibilityRole="button" className="flex-row items-center gap-3 rounded-xl border border-line-strong-light p-3.5 active:bg-surface-light-3 dark:border-slate-600 dark:active:bg-surface-3" nativeID={id} onPress={onPress} testID={id}>
      <View className="min-w-0 flex-1" nativeID={`${id}-text`} testID={`${id}-text`}>
        <Text className="text-[15px] font-bold text-on-light dark:text-white" nativeID={`${id}-title`} testID={`${id}-title`}>{option.title}</Text>
        <Text className="mt-0.5 text-[13px] text-muted-light dark:text-slate-400" nativeID={`${id}-detail`} testID={`${id}-detail`}>{option.detail}</Text>
      </View>
      <MaterialCommunityIcons color={colors.onSurfaceVariant} name="chevron-right" size={20} />
    </Pressable>
  );
}

// Salir, del lado del corredor: del grupo, del equipo, o por qué todavía no
// puede. `onLeaveTeam` devuelve el mensaje si el servidor lo rechaza por deuda.
export function LeaveModal({ visible, teamName, groupName, canLeaveGroup, hasDebt, debtText, onCancel, onLeaveGroup, onLeaveTeam, onPay }) {
  const colors = useThemeColors();
  const options = leaveOptions({ canLeaveGroup, groupName, hasDebt });
  const [picked, setPicked] = useState(null);
  const [loading, setLoading] = useState(false);
  const [rejected, setRejected] = useState(null);
  const step = picked ?? (options.length === 1 ? 'team' : null);
  const blocked = step === 'team' && (hasDebt || rejected);

  useEffect(() => {
    if (!visible) return;
    setPicked(null);
    setRejected(null);
    notifyWarning();
  }, [visible]);

  const close = () => { if (!loading) onCancel(); };
  const confirm = async () => {
    setLoading(true);
    try {
      if (step === 'group') await onLeaveGroup();
      else setRejected((await onLeaveTeam()) ?? null);
    } finally {
      setLoading(false);
    }
  };

  const title = !step ? '¿De dónde querés salir?' : step === 'group' ? `Salir del grupo ${groupName}` : blocked ? 'Todavía no podés salir' : `Salir de ${teamName}`;
  const text = !step ? null : step === 'group' ? 'Pasás al grupo principal y seguís en el equipo.' : blocked ? `${rejected || debtText || 'Tenés cuotas vencidas.'} Cuando estés al día vas a poder salir.` : LEAVE_KEPT;

  return (
    <Modal animationType="fade" nativeID={ID} onRequestClose={close} statusBarTranslucent testID={ID} transparent visible={visible}>
      <Pressable className="flex-1 items-center justify-center bg-black/50 px-4" nativeID={`${ID}-backdrop`} onPress={close} testID={`${ID}-backdrop`}>
        <Pressable className="w-full max-w-md rounded-2xl border border-line-light bg-surface-light p-5 shadow-xl dark:border-slate-700 dark:bg-surface" nativeID={`${ID}-card`} onPress={() => {}} testID={`${ID}-card`}>
          <View className="flex-row items-center gap-2.5" nativeID={`${ID}-header`} testID={`${ID}-header`}>
            {blocked ? <MaterialCommunityIcons color={colors.warn} name="calendar-alert" size={22} /> : null}
            <Text accessibilityRole="header" className="min-w-0 flex-1 text-lg font-bold text-on-light dark:text-white" nativeID={`${ID}-title`} testID={`${ID}-title`}>{title}</Text>
          </View>
          {text ? <Text className="mt-2 text-sm leading-5 text-muted-light dark:text-slate-300" nativeID={`${ID}-text`} testID={`${ID}-text`}>{text}</Text> : null}
          {step ? null : <View className="mt-4 gap-2.5" nativeID={`${ID}-options`} testID={`${ID}-options`}>{options.map((option) => <Option key={option.id} onPress={() => setPicked(option.id)} option={option} />)}</View>}
          <View className="mt-5 flex-row gap-3" nativeID={`${ID}-actions`} testID={`${ID}-actions`}>
            <Button className="flex-1" disabled={loading} idPrefix={`${ID}-cancel-button`} label={step ? 'Quedarme' : 'Volver'} onPress={close} />
            {!step ? null : blocked ? (
              <Button className="flex-1" idPrefix={`${ID}-pay-button`} label="Ver mi cuota" level="primary" onPress={onPay} />
            ) : (
              <Button className="flex-1" idPrefix={`${ID}-confirm-button`} label={step === 'group' ? 'Salir del grupo' : 'Salir del equipo'} level="danger" loading={loading} onPress={confirm} />
            )}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
