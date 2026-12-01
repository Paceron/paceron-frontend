import { ActivityIndicator, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';
import { useAuthStore } from '../../store/auth-store.js';
import { useTeam } from '../../hooks/use-teams.js';
import { useTeamPreview } from '../../hooks/use-team-preview.js';
import { useGroups } from '../../hooks/use-groups.js';
import { useTeamRoster } from '../../hooks/use-team-roster.js';
import { formatMonthlyFee } from '../../utils/currency.js';
import { getCountryName, getProvinceName } from '../../data/locations.js';
import { LEVEL_OPTIONS } from './team-general-info-fields.jsx';
import { AvatarPicker } from '../shared/avatar-picker.jsx';
import { IconButton } from '../shared/icon-button.jsx';
import { getTeamJoinState } from '../../utils/team-join-state.js';

const ID_PREFIX = 'team-search-preview-modal';

function InfoPill({ colors, icon, label, value, tone = 'neutral', idPrefix }) {
  const toneClass = tone === 'warning'
    ? 'border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-900/20'
    : tone === 'success'
      ? 'border-emerald-200 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-900/20'
      : 'border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-900';
  const iconColor = tone === 'warning' ? '#d97706' : tone === 'success' ? '#059669' : colors.onSurfaceVariant;
  return (
    <View className={`min-w-[46%] flex-1 flex-row items-center gap-2 rounded-xl border px-3 py-2 ${toneClass}`} nativeID={idPrefix} testID={idPrefix}>
      <MaterialCommunityIcons color={iconColor} name={icon} size={18} />
      <View className="min-w-0 flex-1" nativeID={`${idPrefix}-content`} testID={`${idPrefix}-content`}>
        <Text className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400" nativeID={`${idPrefix}-label`} testID={`${idPrefix}-label`}>
          {label}
        </Text>
        <Text className="text-xs font-semibold text-slate-800 dark:text-slate-100" nativeID={`${idPrefix}-value`} numberOfLines={2} testID={`${idPrefix}-value`}>
          {value}
        </Text>
      </View>
    </View>
  );
}

function DetailSection({ children, icon, idPrefix, title }) {
  return (
    <View className="mt-4" nativeID={idPrefix} testID={idPrefix}>
      <View className="mb-1.5 flex-row items-center gap-1.5" nativeID={`${idPrefix}-header`} testID={`${idPrefix}-header`}>
        <MaterialCommunityIcons color="#64748b" name={icon} size={15} />
        <Text className="text-xs font-bold uppercase tracking-wide text-slate-600 dark:text-slate-300" nativeID={`${idPrefix}-title`} testID={`${idPrefix}-title`}>
          {title}
        </Text>
      </View>
      {children}
    </View>
  );
}

export function TeamSearchPreviewModal({ visible, team, onClose, onRequest, requesting, pendingTeamIds, primaryAction = null, secondaryAction = null, usePublicPreview = false }) {
  const colors = useThemeColors();
  const userId = useAuthStore((state) => state.userId);
  const { preview, loading: previewLoading, error: previewError } = useTeamPreview(team?.id, { enabled: usePublicPreview });
  const { team: teamDetail } = useTeam(team?.id, { enabled: !usePublicPreview });
  const { groups: detailGroups, loading: detailGroupsLoading, error: detailGroupsError } = useGroups(team?.id, userId, { enabled: !usePublicPreview });
  const { members: detailMembers, loading: detailMembersLoading, error: detailMembersError } = useTeamRoster(team?.id, [], { enabled: !usePublicPreview });
  const fullTeam = usePublicPreview ? preview?.team : teamDetail;
  const groups = usePublicPreview ? (preview?.groups ?? []) : detailGroups;
  const members = usePublicPreview ? (preview?.members ?? []) : detailMembers;
  const groupsLoading = usePublicPreview ? previewLoading : detailGroupsLoading;
  const groupsError = usePublicPreview ? previewError : detailGroupsError;
  const membersLoading = usePublicPreview ? previewLoading : detailMembersLoading;
  const membersError = usePublicPreview ? previewError : detailMembersError;
  const data = { ...(team ?? {}), ...(fullTeam ?? {}) };
  const membershipFee = fullTeam?.membershipFee ?? team?.membershipFee ?? null;
  const canReceivePayments = fullTeam?.canReceivePayments ?? team?.canReceivePayments;
  const location = [data?.city, data?.province ? getProvinceName(data.country, data.province) : null, data?.country ? getCountryName(data.country) : null].filter(Boolean).join(', ');
  const memberCount = team?.memberCount || members.length;
  const maxMembers = data?.maxMembers ?? team?.maxMembers;
  const joinState = team ? getTeamJoinState(team, pendingTeamIds ?? new Set()) : { disabled: true, label: 'Cargando…' };
  const levelName = LEVEL_OPTIONS.find((level) => level.id === data?.level)?.name ?? data?.level ?? 'Sin nivel';

  return (
    <Modal animationType="fade" nativeID={ID_PREFIX} onRequestClose={onClose} testID={ID_PREFIX} transparent visible={visible}>
      <View className="flex-1 items-center justify-center bg-black/50 px-4" nativeID={`${ID_PREFIX}-container`} testID={`${ID_PREFIX}-container`}>
        <Pressable className="absolute inset-0" nativeID={`${ID_PREFIX}-backdrop`} onPress={onClose} testID={`${ID_PREFIX}-backdrop`} />
        <View className="relative max-h-[92%] w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-surface" nativeID={`${ID_PREFIX}-card`} testID={`${ID_PREFIX}-card`}>
          <ScrollView contentContainerClassName="pb-4" nativeID={`${ID_PREFIX}-scroll`} showsVerticalScrollIndicator={false} testID={`${ID_PREFIX}-scroll`}>
            <View className="relative h-40 w-full items-center justify-center overflow-hidden bg-primary-tint-subtle dark:bg-primary/10" nativeID={`${ID_PREFIX}-banner`} testID={`${ID_PREFIX}-banner`}>
              {data?.iconUrl ? (
                <Image
                  accessibilityLabel={`Foto de ${data?.name ?? 'equipo'}`}
                  contentFit="cover"
                  nativeID={`${ID_PREFIX}-banner-image`}
                  source={{ uri: data.iconUrl }}
                  style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }}
                  testID={`${ID_PREFIX}-banner-image`}
                />
              ) : (
                <AvatarPicker accessibilityLabel={`Ícono de ${data?.name ?? 'equipo'}`} idPrefix={`${ID_PREFIX}-avatar`} placeholder="team" size={96} uri={data?.iconUrl} />
              )}
              {data?.iconUrl ? <View className="absolute inset-0 bg-black/25" nativeID={`${ID_PREFIX}-banner-scrim`} testID={`${ID_PREFIX}-banner-scrim`} /> : null}
              <IconButton className="absolute right-3 top-3" icon="close" idPrefix={`${ID_PREFIX}-close`} label="Cerrar detalle del equipo" onPress={onClose} size={32} variant="neutral" />
            </View>

            <View className="px-4 pt-3" nativeID={`${ID_PREFIX}-body`} testID={`${ID_PREFIX}-body`}>
              <View className="flex-row flex-wrap items-center gap-1.5" nativeID={`${ID_PREFIX}-badges`} testID={`${ID_PREFIX}-badges`}>
                <View className="rounded-full bg-primary-tint px-2 py-0.5 dark:bg-primary/15" nativeID={`${ID_PREFIX}-level-badge`} testID={`${ID_PREFIX}-level-badge`}>
                  <Text className="text-[10px] font-bold uppercase tracking-wide text-[#3c6b12] dark:text-primary" nativeID={`${ID_PREFIX}-level-label`} testID={`${ID_PREFIX}-level-label`}>
                    {levelName}
                  </Text>
                </View>
                {data?.isPublic ? (
                  <View className="rounded-full bg-emerald-50 px-2 py-0.5 dark:bg-emerald-900/20" nativeID={`${ID_PREFIX}-public-badge`} testID={`${ID_PREFIX}-public-badge`}>
                    <Text className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-300" nativeID={`${ID_PREFIX}-public-label`} testID={`${ID_PREFIX}-public-label`}>
                      Acepta solicitudes
                    </Text>
                  </View>
                ) : (
                  <View className="rounded-full bg-slate-100 px-2 py-0.5 dark:bg-slate-800" nativeID={`${ID_PREFIX}-private-badge`} testID={`${ID_PREFIX}-private-badge`}>
                    <Text className="text-[10px] font-semibold text-slate-600 dark:text-slate-300" nativeID={`${ID_PREFIX}-private-label`} testID={`${ID_PREFIX}-private-label`}>
                      Solo por invitación
                    </Text>
                  </View>
                )}
              </View>

              <Text className="mt-2 text-xl font-bold text-slate-900 dark:text-white" nativeID={`${ID_PREFIX}-title`} style={{ fontFamily: 'Orbitron_700Bold' }} testID={`${ID_PREFIX}-title`}>
                {data?.name ?? 'Equipo'}
              </Text>
              {location ? (
                <View className="mt-1 flex-row items-center gap-1" nativeID={`${ID_PREFIX}-location`} testID={`${ID_PREFIX}-location`}>
                  <MaterialCommunityIcons color={colors.onSurfaceVariant} name="map-marker-outline" size={14} />
                  <Text className="text-xs text-slate-500 dark:text-slate-400" nativeID={`${ID_PREFIX}-location-label`} testID={`${ID_PREFIX}-location-label`}>
                    {location}
                  </Text>
                </View>
              ) : null}

              <View className="mt-3 flex-row flex-wrap gap-2" nativeID={`${ID_PREFIX}-info-grid`} testID={`${ID_PREFIX}-info-grid`}>
                <InfoPill colors={colors} icon="account-tie-outline" idPrefix={`${ID_PREFIX}-trainer`} label="Entrenador" value={data?.ownerName ?? '—'} />
                <InfoPill colors={colors} icon="account-group-outline" idPrefix={`${ID_PREFIX}-members`} label="Corredores" value={`${memberCount}${maxMembers ? ` / ${maxMembers}` : ''}`} />
                <InfoPill colors={colors} icon="cash-multiple" idPrefix={`${ID_PREFIX}-fee`} label="Mensualidad" value={membershipFee == null ? 'A confirmar' : formatMonthlyFee(membershipFee)} />
                <InfoPill
                  colors={colors}
                  icon={canReceivePayments === false ? 'alert-circle-outline' : 'credit-card-check-outline'}
                  idPrefix={`${ID_PREFIX}-payments`}
                  label="Cobros"
                  tone={canReceivePayments === false ? 'warning' : canReceivePayments === true ? 'success' : 'neutral'}
                  value={canReceivePayments == null ? 'A confirmar' : canReceivePayments ? 'Habilitados' : 'Pendiente de configurar'}
                />
              </View>

              {data?.description ? (
                <DetailSection icon="text-box-outline" idPrefix={`${ID_PREFIX}-description`} title="Sobre el equipo">
                  <Text className="text-sm leading-5 text-slate-600 dark:text-slate-300" nativeID={`${ID_PREFIX}-description-value`} testID={`${ID_PREFIX}-description-value`}>
                    {data.description}
                  </Text>
                </DetailSection>
              ) : null}

              {data?.requirements ? (
                <DetailSection icon="clipboard-check-outline" idPrefix={`${ID_PREFIX}-requirements`} title="Requisitos">
                  <Text className="text-sm leading-5 text-slate-600 dark:text-slate-300" nativeID={`${ID_PREFIX}-requirements-value`} testID={`${ID_PREFIX}-requirements-value`}>
                    {data.requirements}
                  </Text>
                </DetailSection>
              ) : null}

              <DetailSection icon="account-multiple-outline" idPrefix={`${ID_PREFIX}-groups`} title={`Grupos${groups.length ? ` (${groups.length})` : ''}`}>
                {groupsLoading ? (
                  <Text className="text-xs text-slate-500 dark:text-slate-400" nativeID={`${ID_PREFIX}-groups-loading`} testID={`${ID_PREFIX}-groups-loading`}>Cargando grupos…</Text>
                ) : groupsError || groups.length === 0 ? (
                  <Text className="text-xs text-slate-500 dark:text-slate-400" nativeID={`${ID_PREFIX}-groups-empty`} testID={`${ID_PREFIX}-groups-empty`}>
                    {groupsError ? 'El equipo no expone sus grupos antes de unirte.' : 'Todavía no hay grupos visibles.'}
                  </Text>
                ) : (
                  <View className="flex-row flex-wrap gap-2" nativeID={`${ID_PREFIX}-groups-list`} testID={`${ID_PREFIX}-groups-list`}>
                    {groups.map((group) => (
                      <View className="flex-row items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 dark:border-slate-700 dark:bg-slate-900" key={group.id} nativeID={`${ID_PREFIX}-group-${group.id}`} testID={`${ID_PREFIX}-group-${group.id}`}>
                        <MaterialCommunityIcons color={colors.primary} name="account-multiple" size={13} />
                        <Text className="text-xs font-medium text-slate-700 dark:text-slate-200" nativeID={`${ID_PREFIX}-group-${group.id}-label`} testID={`${ID_PREFIX}-group-${group.id}-label`}>
                          {group.name}
                        </Text>
                      </View>
                    ))}
                  </View>
                )}
              </DetailSection>

              <DetailSection icon="run-fast" idPrefix={`${ID_PREFIX}-roster`} title="Corredores">
                {membersLoading ? (
                  <Text className="text-xs text-slate-500 dark:text-slate-400" nativeID={`${ID_PREFIX}-roster-loading`} testID={`${ID_PREFIX}-roster-loading`}>Cargando corredores…</Text>
                ) : membersError || members.length === 0 ? (
                  <Text className="text-xs text-slate-500 dark:text-slate-400" nativeID={`${ID_PREFIX}-roster-empty`} testID={`${ID_PREFIX}-roster-empty`}>
                    {membersError ? 'El equipo no expone sus corredores antes de unirte.' : 'Todavía no hay corredores visibles.'}
                  </Text>
                ) : (
                  <View className="flex-row flex-wrap gap-2" nativeID={`${ID_PREFIX}-roster-list`} testID={`${ID_PREFIX}-roster-list`}>
                    {members.slice(0, 8).map((member) => (
                      <View className="flex-row items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2 py-1 dark:border-slate-700 dark:bg-slate-900" key={member.id} nativeID={`${ID_PREFIX}-member-${member.id}`} testID={`${ID_PREFIX}-member-${member.id}`}>
                        <AvatarPicker fallbackIcon="account" idPrefix={`${ID_PREFIX}-member-${member.id}-avatar`} size={20} uri={member.photoUrl} />
                        <Text className="max-w-[150px] text-xs text-slate-700 dark:text-slate-200" nativeID={`${ID_PREFIX}-member-${member.id}-label`} numberOfLines={1} testID={`${ID_PREFIX}-member-${member.id}-label`}>
                          {member.name}
                        </Text>
                      </View>
                    ))}
                    {members.length > 8 ? (
                      <Text className="self-center text-xs text-slate-500 dark:text-slate-400" nativeID={`${ID_PREFIX}-roster-more`} testID={`${ID_PREFIX}-roster-more`}>
                        +{members.length - 8} más
                      </Text>
                    ) : null}
                  </View>
                )}
              </DetailSection>
            </View>
          </ScrollView>

          <View className="border-t border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-surface" nativeID={`${ID_PREFIX}-footer`} testID={`${ID_PREFIX}-footer`}>
            {primaryAction || secondaryAction ? (
              <View className="flex-row gap-2" nativeID={`${ID_PREFIX}-actions`} testID={`${ID_PREFIX}-actions`}>
                {secondaryAction ? (
                  <Pressable
                    accessibilityRole="button"
                    className="h-11 flex-1 flex-row items-center justify-center rounded-full border border-slate-200 px-4 active:opacity-80 disabled:opacity-60 dark:border-slate-700"
                    disabled={secondaryAction.disabled || secondaryAction.loading}
                    nativeID={`${ID_PREFIX}-secondary-button`}
                    onPress={secondaryAction.onPress}
                    testID={`${ID_PREFIX}-secondary-button`}
                  >
                    {secondaryAction.loading ? (
                      <ActivityIndicator color={colors.onSurfaceVariant} size="small" />
                    ) : (
                      <Text className="text-sm font-semibold text-slate-700 dark:text-slate-200" nativeID={`${ID_PREFIX}-secondary-label`} testID={`${ID_PREFIX}-secondary-label`}>
                        {secondaryAction.label}
                      </Text>
                    )}
                  </Pressable>
                ) : null}
                {primaryAction ? (
                  <Pressable
                    accessibilityRole="button"
                    className={`h-11 flex-1 flex-row items-center justify-center rounded-full px-4 active:opacity-80 ${primaryAction.disabled ? 'bg-slate-200 dark:bg-slate-700' : 'bg-primary'}`}
                    disabled={primaryAction.disabled || primaryAction.loading}
                    nativeID={`${ID_PREFIX}-primary-button`}
                    onPress={primaryAction.onPress}
                    testID={`${ID_PREFIX}-primary-button`}
                  >
                    {primaryAction.loading ? (
                      <ActivityIndicator color={primaryAction.disabled ? colors.onSurfaceVariant : colors.onPrimary} size="small" />
                    ) : (
                      <Text className={`text-sm font-bold uppercase tracking-wide ${primaryAction.disabled ? 'text-slate-500 dark:text-slate-400' : 'text-[#111518]'}`} nativeID={`${ID_PREFIX}-primary-label`} testID={`${ID_PREFIX}-primary-label`}>
                        {primaryAction.label}
                      </Text>
                    )}
                  </Pressable>
                ) : null}
              </View>
            ) : (
              <Pressable
                accessibilityRole="button"
                className={`h-11 w-full flex-row items-center justify-center rounded-full px-4 active:opacity-80 ${joinState.disabled ? 'bg-slate-200 dark:bg-slate-700' : 'bg-primary'}`}
                disabled={joinState.disabled || requesting}
                nativeID={`${ID_PREFIX}-join-button`}
                onPress={() => onRequest(team)}
                testID={`${ID_PREFIX}-join-button`}
              >
                {requesting ? (
                  <ActivityIndicator color={joinState.disabled ? colors.onSurfaceVariant : colors.onPrimary} size="small" />
                ) : (
                  <Text className={`text-sm font-bold uppercase tracking-wide ${joinState.disabled ? 'text-slate-500 dark:text-slate-400' : 'text-[#111518]'}`} nativeID={`${ID_PREFIX}-join-label`} testID={`${ID_PREFIX}-join-label`}>
                    {joinState.label}
                  </Text>
                )}
              </Pressable>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
}
