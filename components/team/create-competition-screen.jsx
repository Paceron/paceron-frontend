import { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import Toast from 'react-native-toast-message';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';
import { useAuthStore } from '../../store/auth-store.js';
import { useCompetitionMutations } from '../../hooks/use-competitions.js';
import { useContentIsWide } from '../../hooks/use-content-is-wide.js';
import { useFormDirty } from '../../hooks/use-form-dirty.js';
import { useGroups } from '../../hooks/use-groups.js';
import { useTeam } from '../../hooks/use-teams.js';
import { useTeamRoster } from '../../hooks/use-team-roster.js';
import { useUnsavedChangesGuard } from '../../hooks/use-unsaved-changes-guard.js';
import { COMPETITION_NAME_MAX, DEFAULT_ACCEPTANCE_RADIUS, toCompetitionSubmit, validateCompetitionForm } from '../../utils/competition-form.js';
import { describeCompetitionRule } from '../../utils/competition-title.js';
import { COMPETITION_METRIC_OPTIONS } from '../../utils/gamification-metric-options.js';
import { groupColorIndex } from '../../utils/group-color.js';
import { notifyError, notifySuccess } from '../../utils/haptics.js';
import { isWeb } from '../../utils/platform.js';
import { DateField, InputField } from '../forms/fields.jsx';
import { ResponsiveSelectField } from '../forms/responsive-select-field.jsx';
import { SectionCard } from '../forms/section-card.jsx';
import { Button } from '../shared/button.jsx';
import { DiscardChangesModal } from '../shared/discard-changes-modal.jsx';
import { PageReveal } from '../shared/page-reveal.jsx';
import { PersonAvatar } from '../shared/person-avatar.jsx';
import { ScreenCard } from '../shared/screen-card.jsx';
import { ScreenHeader } from '../shared/screen-header.jsx';
import { SegmentedControl } from '../shared/segmented-control.jsx';
import { SkeletonBlock } from '../shared/skeleton.jsx';
import { RouteDrawPicker } from './route-draw-picker';

const ID = 'create-competition';
const TYPE_OPTIONS = [
  { id: 'metric', label: 'Por métrica', icon: 'chart-line' },
  { id: 'route', label: 'Por trayectoria', icon: 'map-marker-path' },
];

function FieldError({ id, children }) {
  if (!children) return null;
  return <Text accessibilityLiveRegion="polite" className="mt-1 text-xs text-rose-700 dark:text-rose-400" nativeID={`${ID}-${id}-error`} testID={`${ID}-${id}-error`}>{children}</Text>;
}

function MemberRow({ member, checked, onPress, colorIndex, wide }) {
  const colors = useThemeColors();
  const id = `${ID}-member-${member.userId}`;
  return (
    <Pressable
      accessibilityLabel={member.name}
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      aria-checked={checked}
      className={`min-h-[48px] flex-row items-center gap-3 rounded-xl px-2 hover:bg-surface-light-2 active:bg-surface-light-3 dark:hover:bg-surface-2 dark:active:bg-surface-3 ${wide ? 'w-1/2' : 'w-full'}`}
      nativeID={id}
      onPress={onPress}
      testID={id}
    >
      <MaterialCommunityIcons color={checked ? colors.accent : colors.onSurfaceVariant} name={checked ? 'checkbox-marked' : 'checkbox-blank-outline'} size={22} />
      <PersonAvatar colorIndex={colorIndex} idPrefix={`${id}-avatar`} name={member.name} size={32} uri={member.photoUrl} />
      <Text className="min-w-0 flex-1 text-sm font-semibold text-on-light dark:text-slate-100" nativeID={`${id}-name`} numberOfLines={1} testID={`${id}-name`}>{member.name}</Text>
    </Pressable>
  );
}

// Alta de competencia. La crea el entrenador, que queda activa, o la propone un
// corredor, que espera aprobación. El dueño del equipo no puede participar: el
// backend lo rechaza, así que no se ofrece.
export function CreateCompetitionScreen({ teamId }) {
  const router = useRouter();
  const wide = useContentIsWide();
  const userId = useAuthStore((s) => s.userId);
  const isTrainer = useAuthStore((s) => s.activeRole) === 'trainer';
  const { team } = useTeam(teamId);
  const { groups } = useGroups(teamId, userId);
  const { members: allMembers, loading: loadingRoster } = useTeamRoster(team?.id, groups.map((g) => g.id));
  // `team.id` y no `teamId`: la ruta trae un string y la lista se guarda con el
  // id numérico, así que invalidar con el string no refrescaría nada.
  const { createCompetition, isCreating } = useCompetitionMutations(team?.id);

  const [form, setForm] = useState({
    name: '', type: 'metric', metric: 'distance', startDate: '', endDate: '', route: null,
    acceptanceRadius: String(DEFAULT_ACCEPTANCE_RADIUS), maxAttempts: '', groupId: '', participantUserIds: [],
  });
  const [showErrors, setShowErrors] = useState(false);
  // En nativo el mapa y el scroll compiten por el mismo gesto: mientras el dedo
  // está sobre el mapa se apaga el scroll de la pantalla.
  const [mapInteracting, setMapInteracting] = useState(false);
  const set = (key) => (value) => setForm((prev) => ({ ...prev, [key]: value }));
  const errors = showErrors ? validateCompetitionForm(form) : {};

  const { confirmVisible, guardedClose, confirmDiscard, cancelDiscard, bypassGuard } = useUnsavedChangesGuard(useFormDirty(form));
  const goBack = () => (router.canGoBack() ? router.back() : router.replace({ pathname: `/teams/${teamId}`, params: { tab: 'competencias' } }));

  const members = useMemo(() => allMembers.filter((m) => m.userId !== String(team?.ownerId)), [allMembers, team?.ownerId]);
  const visibleMembers = form.groupId ? members.filter((m) => String(m.groupId) === String(form.groupId)) : members;
  const selected = form.participantUserIds;
  const allVisible = visibleMembers.length > 0 && visibleMembers.every((m) => selected.includes(m.userId));
  const hidden = selected.filter((id) => !visibleMembers.some((m) => m.userId === id)).length;

  const toggle = (id) => set('participantUserIds')(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);
  const toggleAll = () => {
    const ids = visibleMembers.map((m) => m.userId);
    set('participantUserIds')(allVisible ? selected.filter((id) => !ids.includes(id)) : [...new Set([...selected, ...ids])]);
  };

  const handleSubmit = async () => {
    if (isCreating || !team) return;
    if (Object.keys(validateCompetitionForm(form)).length > 0) {
      setShowErrors(true);
      notifyError();
      return;
    }
    const result = await createCompetition(toCompetitionSubmit(form));
    if (!result.success) {
      notifyError();
      Toast.show({ type: 'error', text1: 'No pudimos crear la competencia', text2: result.error });
      return;
    }
    notifySuccess();
    Toast.show(isTrainer
      ? { type: 'success', text1: 'Competencia creada' }
      : { type: 'success', text1: 'Propuesta enviada', text2: 'Tu entrenador tiene que aprobarla.' });
    bypassGuard(goBack);
  };

  const submitLabel = isTrainer ? 'Crear competencia' : 'Enviar propuesta';
  const errorCount = Object.keys(errors).length;

  return (
    <View className="flex-1 bg-paper dark:bg-ink" nativeID={`${ID}-root`} testID={`${ID}-root`}>
      <PageReveal idPrefix={`${ID}-reveal`}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
          <ScrollView className="flex-1" contentContainerClassName="px-4 py-6" keyboardShouldPersistTaps="handled" nativeID={`${ID}-scroll`} scrollEnabled={!mapInteracting} showsVerticalScrollIndicator={false} testID={`${ID}-scroll`}>
            <ScreenCard maxWidthClassName="max-w-[1080px]" nativeID={`${ID}-container`} testID={`${ID}-container`}>
              <ScreenHeader
                backLabel={team?.name ?? 'Equipo'}
                idPrefix={ID}
                onBack={() => guardedClose(goBack)}
                subtitle={isTrainer ? null : 'La propuesta queda pendiente hasta que tu entrenador la apruebe.'}
                title={isTrainer ? 'Nueva competencia' : 'Proponer competencia'}
              />
              <View className={wide ? 'flex-row items-start gap-5' : 'gap-4'} nativeID={`${ID}-columns`} testID={`${ID}-columns`}>
                <View className={wide ? 'min-w-0 flex-1' : ''} nativeID={`${ID}-rules`} testID={`${ID}-rules`}>
                  <SectionCard scope={`${ID}-rules-card`} title="Cómo se compite">
                    <InputField autoFocus={!isWeb} error={errors.name} hint={`Hasta ${COMPETITION_NAME_MAX} caracteres`} label="Nombre" onChange={set('name')} placeholder="Ej. Desafío de verano" required touched={showErrors} value={form.name} />
                    <SegmentedControl idPrefix={`${ID}-type`} onChange={set('type')} options={TYPE_OPTIONS} stretch value={form.type} />
                    <Text className="mb-4 mt-2 text-[13px] text-muted-light dark:text-slate-400" nativeID={`${ID}-rule`} testID={`${ID}-rule`}>{describeCompetitionRule(form)}</Text>

                    {form.type === 'metric' ? (
                      <>
                        <ResponsiveSelectField label="Qué se mide" onChange={set('metric')} options={COMPETITION_METRIC_OPTIONS} required value={form.metric} />
                        <View className="flex-row gap-3" nativeID={`${ID}-dates`} testID={`${ID}-dates`}>
                          <View className="min-w-0 flex-1" nativeID={`${ID}-start`} testID={`${ID}-start`}>
                            <DateField disableFutureLimit hideErrorRow label="Empieza" onChange={set('startDate')} required value={form.startDate} />
                            <FieldError id="start">{errors.startDate}</FieldError>
                          </View>
                          <View className="min-w-0 flex-1" nativeID={`${ID}-end`} testID={`${ID}-end`}>
                            <DateField disableFutureLimit hideErrorRow label="Termina" onChange={set('endDate')} required value={form.endDate} />
                            <FieldError id="end">{errors.endDate}</FieldError>
                          </View>
                        </View>
                      </>
                    ) : (
                      <View className="gap-3" nativeID={`${ID}-route`} testID={`${ID}-route`}>
                        <View nativeID={`${ID}-start`} testID={`${ID}-start`}>
                          <DateField disableFutureLimit hideErrorRow label="Empieza" onChange={set('startDate')} required value={form.startDate} />
                          <FieldError id="start">{errors.startDate}</FieldError>
                          <Text className="mt-1 text-xs text-muted-light dark:text-slate-400" nativeID={`${ID}-open-ended`} testID={`${ID}-open-ended`}>No tiene fecha de fin: la cierra el entrenador.</Text>
                        </View>
                        <View nativeID={`${ID}-draw`} testID={`${ID}-draw`}>
                          <RouteDrawPicker acceptanceRadiusMeters={Number(form.acceptanceRadius)} onChange={set('route')} onMapTouchEnd={() => setMapInteracting(false)} onMapTouchStart={() => setMapInteracting(true)} value={form.route} />
                          <FieldError id="route">{errors.route}</FieldError>
                        </View>
                        <View className={wide ? 'flex-row gap-3' : ''} nativeID={`${ID}-limits`} testID={`${ID}-limits`}>
                          <View className={wide ? 'min-w-0 flex-1' : ''} nativeID={`${ID}-radius`} testID={`${ID}-radius`}>
                            <InputField error={errors.acceptanceRadius} keyboardType="numeric" label="Margen del trazado (metros)" onChange={set('acceptanceRadius')} required touched={showErrors} value={form.acceptanceRadius} />
                          </View>
                          <View className={wide ? 'min-w-0 flex-1' : ''} nativeID={`${ID}-attempts`} testID={`${ID}-attempts`}>
                            <InputField error={errors.maxAttempts} keyboardType="numeric" label="Intentos por corredor (opcional)" onChange={set('maxAttempts')} placeholder="Sin límite" value={form.maxAttempts} />
                          </View>
                        </View>
                      </View>
                    )}
                  </SectionCard>
                </View>

                <View className={wide ? 'min-w-0 flex-1' : ''} nativeID={`${ID}-people`} testID={`${ID}-people`}>
                  <SectionCard scope={`${ID}-people-card`} title={selected.length ? `Participantes: ${selected.length}` : 'Participantes'}>
                    {groups.length > 1 ? <ResponsiveSelectField hideErrorRow label="Acotar a un grupo (opcional)" onChange={set('groupId')} options={groups} placeholder="Todos los grupos" value={form.groupId} /> : null}
                    <View className="mb-1 mt-3 flex-row items-center justify-between gap-3" nativeID={`${ID}-people-bar`} testID={`${ID}-people-bar`}>
                      <Text className="min-w-0 flex-1 text-[13px] text-muted-light dark:text-slate-400" nativeID={`${ID}-people-hint`} testID={`${ID}-people-hint`}>{hidden ? `${hidden} de otros grupos también ${hidden === 1 ? 'elegido' : 'elegidos'}` : 'Hacen falta al menos 2'}</Text>
                      <Button disabled={visibleMembers.length === 0} idPrefix={`${ID}-people-all`} label={allVisible ? 'Quitar todos' : 'Elegir todos'} onPress={toggleAll} size="sm" />
                    </View>
                    <FieldError id="participants">{errors.participants}</FieldError>
                    {loadingRoster ? (
                      <SkeletonBlock height={200} nativeID={`${ID}-people-loading`} rounded="rounded-xl" testID={`${ID}-people-loading`} width="100%" />
                    ) : visibleMembers.length === 0 ? (
                      <Text className="py-4 text-sm text-muted-light dark:text-slate-400" nativeID={`${ID}-people-empty`} testID={`${ID}-people-empty`}>{form.groupId ? 'Este grupo no tiene corredores.' : 'El equipo todavía no tiene corredores.'}</Text>
                    ) : (
                      <View className="flex-row flex-wrap" nativeID={`${ID}-people-list`} testID={`${ID}-people-list`}>
                        {visibleMembers.map((member) => (
                          <MemberRow checked={selected.includes(member.userId)} colorIndex={groupColorIndex(member.groupId, groups)} key={member.userId} member={member} onPress={() => toggle(member.userId)} wide={wide} />
                        ))}
                      </View>
                    )}
                  </SectionCard>
                </View>
              </View>

              {errorCount ? <Text accessibilityLiveRegion="polite" className="mt-4 text-sm font-semibold text-rose-700 dark:text-rose-400" nativeID={`${ID}-summary-error`} testID={`${ID}-summary-error`}>{errorCount === 1 ? 'Falta corregir 1 dato.' : `Falta corregir ${errorCount} datos.`}</Text> : null}
              <View className={`mt-5 gap-2 ${wide ? 'flex-row justify-end' : ''}`} nativeID={`${ID}-actions`} testID={`${ID}-actions`}>
                {wide ? <Button disabled={isCreating} idPrefix={`${ID}-cancel`} label="Cancelar" onPress={() => guardedClose(goBack)} size="lg" /> : null}
                <Button disabled={!team} idPrefix={`${ID}-submit`} label={submitLabel} level="primary" loading={isCreating} onPress={handleSubmit} size="lg" />
              </View>
            </ScreenCard>
          </ScrollView>
        </KeyboardAvoidingView>
      </PageReveal>
      <DiscardChangesModal onCancel={cancelDiscard} onConfirm={confirmDiscard} visible={confirmVisible} />
    </View>
  );
}
