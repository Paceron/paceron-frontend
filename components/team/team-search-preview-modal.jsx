import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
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
import { DetailField } from '../shared/detail-field.jsx';
import { GroupLabel } from '../shared/group-label.jsx';
import { PersonAvatar } from '../shared/person-avatar.jsx';
import { StatusTag } from '../shared/status-tag.jsx';
import { groupColorIndex } from '../../utils/group-color.js';
import { getTeamJoinState } from '../../utils/team-join-state.js';
import { Button } from '../shared/button.jsx';

const ID_PREFIX = 'team-search-preview-modal';

function DetailSection({ children, icon, idPrefix, title }) {
  const colors = useThemeColors();
  return (
    <View className="mt-4" nativeID={idPrefix} testID={idPrefix}>
      <View className="mb-1.5 flex-row items-center gap-1.5" nativeID={`${idPrefix}-header`} testID={`${idPrefix}-header`}>
        <MaterialCommunityIcons color={colors.onSurfaceVariant} name={icon} size={15} />
        <Text className="text-xs font-bold text-muted-light dark:text-slate-300" nativeID={`${idPrefix}-title`} testID={`${idPrefix}-title`}>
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
        <View className="relative max-h-[92%] w-full max-w-2xl overflow-hidden rounded-2xl border border-line-light bg-surface-light shadow-2xl dark:border-slate-700 dark:bg-surface" nativeID={`${ID_PREFIX}-card`} testID={`${ID_PREFIX}-card`}>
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
              <IconButton className="absolute right-3 top-3" icon="close" idPrefix={`${ID_PREFIX}-close`} label="Cerrar detalle del equipo" onPress={onClose} size={44} variant="neutral" />
            </View>

            <View className="px-4 pt-3" nativeID={`${ID_PREFIX}-body`} testID={`${ID_PREFIX}-body`}>
              <Text className="text-xl text-on-light dark:text-white" nativeID={`${ID_PREFIX}-title`} style={{ fontFamily: 'Orbitron_700Bold' }} testID={`${ID_PREFIX}-title`}>
                {data?.name ?? 'Equipo'}
              </Text>
              {location ? (
                <View className="mt-1 flex-row items-center gap-1" nativeID={`${ID_PREFIX}-location`} testID={`${ID_PREFIX}-location`}>
                  <MaterialCommunityIcons color={colors.onSurfaceVariant} name="map-marker-outline" size={14} />
                  <Text className="text-xs text-muted-light dark:text-slate-400" nativeID={`${ID_PREFIX}-location-label`} testID={`${ID_PREFIX}-location-label`}>
                    {location}
                  </Text>
                </View>
              ) : null}

              <Text className="mt-1 text-sm text-on-light dark:text-slate-200" nativeID={`${ID_PREFIX}-level`} testID={`${ID_PREFIX}-level`}>{[levelName, data?.isPublic ? 'acepta solicitudes' : 'se entra por invitación'].filter(Boolean).join(', ')}</Text>

              <View className="mt-3 flex-row flex-wrap" nativeID={`${ID_PREFIX}-info-grid`} testID={`${ID_PREFIX}-info-grid`}>
                <DetailField className="mb-3 w-1/2 pr-3" idPrefix={`${ID_PREFIX}-trainer`} label="Entrenador" value={data?.ownerName ?? 'Sin dato'} />
                <DetailField className="mb-3 w-1/2" idPrefix={`${ID_PREFIX}-members`} label="Corredores" value={`${memberCount}${maxMembers ? ` / ${maxMembers}` : ''}`} />
                <DetailField className="mb-3 w-1/2 pr-3" idPrefix={`${ID_PREFIX}-fee`} label="Mensualidad" value={membershipFee == null ? 'A confirmar' : formatMonthlyFee(membershipFee)} />
                {canReceivePayments === false ? (
                  <View className="mb-3 w-1/2 items-start gap-1" nativeID={`${ID_PREFIX}-payments`} testID={`${ID_PREFIX}-payments`}>
                    <Text className="text-xs text-muted-light dark:text-slate-400" nativeID={`${ID_PREFIX}-payments-label`} testID={`${ID_PREFIX}-payments-label`}>Cobros</Text>
                    <StatusTag icon="alert-circle-outline" idPrefix={`${ID_PREFIX}-payments-value`} label="Sin configurar" tone="warn" />
                  </View>
                ) : (
                  <DetailField className="mb-3 w-1/2" idPrefix={`${ID_PREFIX}-payments`} label="Cobros" value={canReceivePayments ? 'Habilitados' : 'A confirmar'} />
                )}
              </View>

              {data?.description ? (
                <DetailSection icon="text-box-outline" idPrefix={`${ID_PREFIX}-description`} title="Sobre el equipo">
                  <Text className="text-sm leading-5 text-muted-light dark:text-slate-300" nativeID={`${ID_PREFIX}-description-value`} testID={`${ID_PREFIX}-description-value`}>
                    {data.description}
                  </Text>
                </DetailSection>
              ) : null}

              {data?.requirements ? (
                <DetailSection icon="clipboard-check-outline" idPrefix={`${ID_PREFIX}-requirements`} title="Requisitos">
                  <Text className="text-sm leading-5 text-muted-light dark:text-slate-300" nativeID={`${ID_PREFIX}-requirements-value`} testID={`${ID_PREFIX}-requirements-value`}>
                    {data.requirements}
                  </Text>
                </DetailSection>
              ) : null}

              <DetailSection icon="account-multiple-outline" idPrefix={`${ID_PREFIX}-groups`} title={`Grupos${groups.length ? ` (${groups.length})` : ''}`}>
                {groupsLoading ? (
                  <Text className="text-xs text-muted-light dark:text-slate-400" nativeID={`${ID_PREFIX}-groups-loading`} testID={`${ID_PREFIX}-groups-loading`}>Cargando grupos…</Text>
                ) : groupsError || groups.length === 0 ? (
                  <Text className="text-xs text-muted-light dark:text-slate-400" nativeID={`${ID_PREFIX}-groups-empty`} testID={`${ID_PREFIX}-groups-empty`}>
                    {groupsError ? 'Vas a ver los grupos cuando te unas.' : 'Todavía no hay grupos visibles.'}
                  </Text>
                ) : (
                  <View className="flex-row flex-wrap gap-x-4 gap-y-2" nativeID={`${ID_PREFIX}-groups-list`} testID={`${ID_PREFIX}-groups-list`}>
                    {groups.map((group) => (
                      <GroupLabel colorIndex={groupColorIndex(group.id, groups)} idPrefix={`${ID_PREFIX}-group-${group.id}`} key={group.id} name={group.name} />
                    ))}
                  </View>
                )}
              </DetailSection>

              <DetailSection icon="run-fast" idPrefix={`${ID_PREFIX}-roster`} title="Corredores">
                {membersLoading ? (
                  <Text className="text-xs text-muted-light dark:text-slate-400" nativeID={`${ID_PREFIX}-roster-loading`} testID={`${ID_PREFIX}-roster-loading`}>Cargando corredores…</Text>
                ) : membersError || members.length === 0 ? (
                  <Text className="text-xs text-muted-light dark:text-slate-400" nativeID={`${ID_PREFIX}-roster-empty`} testID={`${ID_PREFIX}-roster-empty`}>
                    {membersError ? 'Vas a ver a los corredores cuando te unas.' : 'Todavía no hay corredores visibles.'}
                  </Text>
                ) : (
                  <View className="flex-row flex-wrap gap-x-4 gap-y-2" nativeID={`${ID_PREFIX}-roster-list`} testID={`${ID_PREFIX}-roster-list`}>
                    {members.slice(0, 8).map((member) => (
                      <View className="flex-row items-center gap-1.5" key={member.id} nativeID={`${ID_PREFIX}-member-${member.id}`} testID={`${ID_PREFIX}-member-${member.id}`}>
                        <PersonAvatar idPrefix={`${ID_PREFIX}-member-${member.id}-avatar`} name={member.name} size={28} uri={member.photoUrl} />
                        <Text className="max-w-[150px] text-xs text-on-light dark:text-slate-200" nativeID={`${ID_PREFIX}-member-${member.id}-label`} numberOfLines={1} testID={`${ID_PREFIX}-member-${member.id}-label`}>
                          {member.name}
                        </Text>
                      </View>
                    ))}
                    {members.length > 8 ? (
                      <Text className="self-center text-xs text-muted-light dark:text-slate-400" nativeID={`${ID_PREFIX}-roster-more`} testID={`${ID_PREFIX}-roster-more`}>
                        +{members.length - 8} más
                      </Text>
                    ) : null}
                  </View>
                )}
              </DetailSection>
            </View>
          </ScrollView>

          <View className="border-t border-line-light bg-surface-light p-4 dark:border-slate-700 dark:bg-surface" nativeID={`${ID_PREFIX}-footer`} testID={`${ID_PREFIX}-footer`}>
            {primaryAction || secondaryAction ? (
              <View className="flex-row gap-2" nativeID={`${ID_PREFIX}-actions`} testID={`${ID_PREFIX}-actions`}>
                {secondaryAction ? (
                  <Button
                    className="flex-1"
                    disabled={secondaryAction.disabled}
                    idPrefix={`${ID_PREFIX}-secondary-button`}
                    label={secondaryAction.label}
                    loading={secondaryAction.loading}
                    onPress={secondaryAction.onPress}
                  />
                ) : null}
                {primaryAction ? (
                  <Button
                    className="flex-1"
                    disabled={primaryAction.disabled}
                    idPrefix={`${ID_PREFIX}-primary-button`}
                    label={primaryAction.label}
                    level="primary"
                    loading={primaryAction.loading}
                    onPress={primaryAction.onPress}
                  />
                ) : null}
              </View>
            ) : (
              <Button
                className="w-full"
                disabled={joinState.disabled}
                idPrefix={`${ID_PREFIX}-join-button`}
                label={joinState.label}
                level="primary"
                loading={requesting}
                onPress={() => onRequest(team)}
              />
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
}
