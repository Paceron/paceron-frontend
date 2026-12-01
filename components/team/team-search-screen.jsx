import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import Toast from 'react-native-toast-message';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';
import { isMobile } from '../../utils/platform.js';
import { useAuthStore } from '../../store/auth-store.js';
import { useTeamSearchStore } from '../../store/team-search-store.js';
import { useUser } from '../../hooks/use-user.js';
import { selectAdministeredTeams } from '../../store/team-store.js';
import { useTeams, useMyMemberTeams } from '../../hooks/use-teams.js';
import { useAddressCascade } from '../../hooks/use-address-cascade.js';
import { useTeamSearch } from '../../hooks/use-team-search.js';
import { useMyJoinRequests, useJoinRequestMutations } from '../../hooks/use-join-requests.js';
import { usePullToRefresh } from '../../hooks/use-pull-to-refresh.js';
import { getCountryName, getProvinceName } from '../../data/locations.js';
import { SectionCard } from '../forms/section-card.jsx';
import { Row, Col } from '../forms/fields.jsx';
import { ResponsiveSelectField } from '../forms/responsive-select-field.jsx';
import { SkeletonBlock, SkeletonCircle } from '../shared/skeleton.jsx';
import { LEVEL_OPTIONS } from './team-general-info-fields.jsx';
import { AvatarPicker } from '../shared/avatar-picker.jsx';
import { RequireAuth } from '../guards/require-auth.jsx';
import { formatMonthlyFee } from '../../utils/currency.js';
import { JoinTeamConfirmModal } from './join-team-confirm-modal.jsx';
import { TeamSearchPreviewModal } from './team-search-preview-modal.jsx';
import { IconTooltip } from '../shared/icon-tooltip.jsx';
import { ScreenCard } from '../shared/screen-card.jsx';
import { PageReveal } from '../shared/page-reveal.jsx';

// `membershipFee` puede venir null si el backend todavía no expone la cuota
// en el DTO de búsqueda: en ese caso no se muestra precio. Mostrar "Gratis"
// sin saberlo sería mostrar un precio equivocado.
function TeamSearchResultCard({ team, membershipFee, onOpen }) {
  const colors = useThemeColors();
  const idPrefix = `team-search-result-${team.id}`;
  const locationLine = [team.city, team.province ? getProvinceName(team.country, team.province) : null, team.country ? getCountryName(team.country) : null].filter(Boolean).join(', ');
  const feeKnown = membershipFee != null;

  return (
    <Pressable
      accessibilityLabel={`Ver detalle de ${team.name}`}
      accessibilityRole="button"
      className="w-full justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 active:opacity-80 lg:w-[calc(50%-6px)] xl:w-[calc(33.333%-8px)] dark:border-slate-700 dark:bg-slate-900"
      nativeID={idPrefix}
      onPress={() => onOpen(team)}
      testID={idPrefix}
    >
      <View className="flex-row items-start gap-3" nativeID={`${idPrefix}-header`} testID={`${idPrefix}-header`}>
        <AvatarPicker accessibilityLabel={`Ícono de ${team.name}`} idPrefix={`${idPrefix}-avatar`} placeholder="team" size={44} uri={team.iconUrl} viewable />
        <View className="flex-1" nativeID={`${idPrefix}-info`} testID={`${idPrefix}-info`}>
          <Text className="text-sm font-semibold text-slate-900 dark:text-white" nativeID={`${idPrefix}-name`} testID={`${idPrefix}-name`}>
            {team.name}
          </Text>
          <Text className="text-xs text-slate-500 dark:text-slate-400" nativeID={`${idPrefix}-meta`} testID={`${idPrefix}-meta`}>
            {LEVEL_OPTIONS.find((l) => l.id === team.level)?.name ?? team.level ?? '—'} · {locationLine || '—'} · {team.memberCount}/{team.maxMembers}
          </Text>
          {team.ownerName && (
            <Text className="text-xs text-slate-500 dark:text-slate-400" nativeID={`${idPrefix}-owner`} testID={`${idPrefix}-owner`}>
              Entrenador: {team.ownerName}
            </Text>
          )}
          {feeKnown && (
            <View className="mt-1 flex-row items-baseline gap-1" nativeID={`${idPrefix}-fee-row`} testID={`${idPrefix}-fee-row`}>
              <Text
                className={`text-xs font-bold ${membershipFee > 0 ? 'text-on-primary-tint dark:text-primary' : 'text-slate-500 dark:text-slate-400'}`}
                nativeID={`${idPrefix}-fee`}
                testID={`${idPrefix}-fee`}
              >
                {formatMonthlyFee(membershipFee)}
              </Text>
              {membershipFee > 0 && (
                <Text className="text-[10px] font-medium text-slate-500 dark:text-slate-400" nativeID={`${idPrefix}-fee-period`} testID={`${idPrefix}-fee-period`}>
                  /mes
                </Text>
              )}
            </View>
          )}
        </View>
      </View>
      <View className="flex-row items-center justify-between gap-2 border-t border-slate-200 pt-3 dark:border-slate-700" nativeID={`${idPrefix}-detail-cta`} testID={`${idPrefix}-detail-cta`}>
        <Text className="text-xs font-semibold text-[#3c6b12] dark:text-primary" nativeID={`${idPrefix}-detail-cta-label`} testID={`${idPrefix}-detail-cta-label`}>
          Ver detalle del equipo
        </Text>
        <MaterialCommunityIcons color={colors.onSurfaceVariant} name="chevron-right" size={18} />
      </View>
    </Pressable>
  );
}

function TeamSearchScreenContent() {
  const router = useRouter();
  const colors = useThemeColors();
  // Semilla de una sola vez (no reactiva a propósito) -- useAddressCascade
  // solo lee `initial` en el primer render, igual que su uso de "edit" en
  // otras pantallas. getState() es la lectura vanilla de Zustand, no un hook.
  const address = useAddressCascade(useTeamSearchStore.getState());
  const name = useTeamSearchStore((s) => s.name);
  const setName = useTeamSearchStore((s) => s.setName);
  const level = useTeamSearchStore((s) => s.level);
  const setLevel = useTeamSearchStore((s) => s.setLevel);
  const searched = useTeamSearchStore((s) => s.searched);
  const setSearched = useTeamSearchStore((s) => s.setSearched);
  const setStoredAddress = useTeamSearchStore((s) => s.setAddress);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [filtersCollapsed, setFiltersCollapsed] = useState(false);
  const { results, hasMore, loading, search, loadMore } = useTeamSearch();
  const { requests: myRequests } = useMyJoinRequests();
  const { createJoinRequest, isCreating } = useJoinRequestMutations();
  const [requestingTeamId, setRequestingTeamId] = useState(null);
  const [confirmingTeam, setConfirmingTeam] = useState(null);
  const [previewTeam, setPreviewTeam] = useState(null);

  const handleCountryChange = (code) => {
    address.handleCountryChange(code);
    setStoredAddress({ country: code, province: '', city: '' });
  };
  const handleProvinceChange = (id) => {
    address.handleProvinceChange(id);
    setStoredAddress({ country: address.country, province: id, city: '' });
  };
  const handleCityChange = (city) => {
    address.handleCityChange(city);
    setStoredAddress({ country: address.country, province: address.province, city });
  };

  // Un equipo que el usuario ya administra o integra nunca debería
  // aparecer como resultado de búsqueda — el backend ya excluye "donde el
  // caller ya es miembro" (ver spec, confirmado 2026-09-05), pero no está
  // confirmado si eso cubre también al dueño (el owner puede no estar
  // trackeado como team_user en todos los casos). Filtro client-side
  // como red de seguridad, sin depender de que el backend lo resuelva.
  const userId = useAuthStore((s) => s.userId);
  const { user } = useUser(userId);
  const { teams } = useTeams();
  const { teams: myMemberTeams } = useMyMemberTeams(user?.userId);

  const administeredTeams = selectAdministeredTeams(teams, user?.userId);
  const excludedTeamIds = new Set([...administeredTeams.map((t) => t.id), ...myMemberTeams.map((t) => t.id)]);
  const visibleResults = results.filter((team) => !excludedTeamIds.has(team.id));

  const myPendingTeamIds = new Set(myRequests.filter((r) => r.status === 'pending').map((r) => r.teamId));

  const buildSearchFilters = () => ({ name: name.trim() || undefined, level: level || undefined, country: address.country || undefined, province: address.province || undefined, city: address.city || undefined });

  const handleSearch = () => {
    setSearched(true);
    search(buildSearchFilters());
  };

  // Si ya había una búsqueda hecha (restaurada del store tras volver del
  // detalle de un equipo), se vuelve a disparar sola al montar -- mismos
  // resultados que se perdieron con el remount, pero frescos (no un
  // snapshot). Solo una vez: no depende de name/level/address porque no
  // debe re-dispararse mientras se edita el formulario, solo al entrar.
  const ranInitialSearchRef = useRef(false);
  useEffect(() => {
    if (ranInitialSearchRef.current) return;
    ranInitialSearchRef.current = true;
    if (searched) search(buildSearchFilters());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const queryClient = useQueryClient();
  const { refreshing, onRefresh } = usePullToRefresh(() => Promise.all([
    searched ? search(buildSearchFilters()) : Promise.resolve(),
    queryClient.invalidateQueries({ queryKey: ['join-requests-mine'] }),
  ]));

  const submitJoinRequest = async (teamId) => {
    setRequestingTeamId(teamId);
    try {
      await createJoinRequest(teamId);
      Toast.show({ type: 'success', text1: 'Solicitud enviada' });
    } catch (error) {
      Toast.show({ type: 'error', text1: 'No pudimos enviar la solicitud', text2: error.message });
    }
    setRequestingTeamId(null);
  };

  // Un equipo que cobra pide confirmación explícita antes de la solicitud: el
  // corredor tiene que ver a qué se compromete antes de pedir, no enterarse del
  // precio recién cuando lo aceptan. Equipos gratis (fee 0) y equipos cuya cuota
  // todavía no resolvió van directo, igual que antes de esta rama — un fetch
  // lento no puede trabar el flujo de unirse.
  const handleRequest = async (team) => {
    const fee = team.membershipFee ?? 0;
    if (fee > 0) {
      setConfirmingTeam({ id: team.id, name: team.name, fee });
      return;
    }
    await submitJoinRequest(team.id);
    setPreviewTeam(null);
  };

  const handleConfirmJoin = async () => {
    const teamId = confirmingTeam?.id;
    setConfirmingTeam(null);
    setPreviewTeam(null);
    if (teamId) await submitJoinRequest(teamId);
  };

  return (
    <PageReveal idPrefix="team-search-screen-page-reveal">
    <ScrollView className="flex-1 bg-paper dark:bg-ink" contentContainerClassName="px-4 py-6" nativeID="team-search-screen-scroll" refreshControl={isMobile ? <RefreshControl onRefresh={onRefresh} refreshing={refreshing} tintColor={colors.primary} /> : undefined} showsVerticalScrollIndicator={false} testID="team-search-screen-scroll">
      <ScreenCard nativeID="team-search-screen-container" testID="team-search-screen-container">
        <View className="mb-6 flex-row items-center gap-2" nativeID="team-search-screen-header" testID="team-search-screen-header">
          <Pressable className="flex-row items-center gap-1.5 py-1 pr-1 hover:opacity-70 active:opacity-70" nativeID="team-search-screen-back-button" onPress={() => router.back()} testID="team-search-screen-back-button">
            <MaterialCommunityIcons color={colors.onSurfaceVariant} name="arrow-left" size={18} />
          </Pressable>
          <Text className="text-xl text-slate-900 dark:text-white" nativeID="team-search-screen-title" style={{ fontFamily: 'Orbitron_700Bold' }} testID="team-search-screen-title">
            Buscar equipos
          </Text>
        </View>

        <SectionCard collapsed={filtersCollapsed} collapsible icon="magnify" onToggle={() => setFiltersCollapsed((v) => !v)} scope="team-search-filters-section" title="Filtros" variant="nested">
          <View className="flex-row items-center gap-2" nativeID="team-search-quick-row" testID="team-search-quick-row">
            <View className="h-11 flex-1 flex-row items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 dark:border-slate-700 dark:bg-slate-900" nativeID="team-search-name-wrapper" testID="team-search-name-wrapper">
              <MaterialCommunityIcons color={colors.onSurfaceVariant} name="magnify" size={18} />
              <TextInput
                className="flex-1 text-sm text-slate-900 outline-none dark:text-white"
                nativeID="team-search-name-input"
                onChangeText={setName}
                onSubmitEditing={handleSearch}
                placeholder="Buscar por nombre"
                placeholderTextColor={colors.onSurfaceVariant}
                returnKeyType="search"
                testID="team-search-name-input"
                value={name}
              />
            </View>
            <IconTooltip idPrefix="team-search-advanced-toggle-tooltip" label={advancedOpen ? 'Ocultar filtros avanzados' : 'Mostrar filtros avanzados'}>
              <Pressable
                accessibilityLabel={advancedOpen ? 'Ocultar filtros avanzados' : 'Mostrar filtros avanzados'}
                className={`h-11 w-11 items-center justify-center rounded-xl border hover:bg-slate-100 dark:hover:bg-slate-800 ${advancedOpen ? 'border-primary bg-primary-tint dark:bg-primary/15' : 'border-slate-200 bg-transparent dark:border-slate-700'}`}
                nativeID="team-search-advanced-toggle"
                onPress={() => setAdvancedOpen((v) => !v)}
                testID="team-search-advanced-toggle"
              >
                <MaterialCommunityIcons color={advancedOpen ? colors.primary : colors.onSurfaceVariant} name="tune-variant" size={20} />
              </Pressable>
            </IconTooltip>
            <IconTooltip idPrefix="team-search-submit-button-tooltip" label="Buscar">
              <Pressable
                accessibilityLabel="Buscar"
                className="h-11 w-11 items-center justify-center rounded-xl bg-primary hover:opacity-90 active:opacity-80"
                nativeID="team-search-submit-button"
                onPress={handleSearch}
                testID="team-search-submit-button"
              >
                <MaterialCommunityIcons color={colors.onPrimary} name="magnify" size={20} />
              </Pressable>
            </IconTooltip>
          </View>

          {advancedOpen && (
            <View className="mt-3" nativeID="team-search-advanced-fields" testID="team-search-advanced-fields">
              <Row>
                <Col>
                  <ResponsiveSelectField dense label="Nivel" onChange={setLevel} options={LEVEL_OPTIONS} placeholder="Cualquiera" value={level} />
                </Col>
                <Col>
                  <ResponsiveSelectField dense label="País" onChange={handleCountryChange} options={address.countryOptions} placeholder="Cualquiera" value={address.country} />
                </Col>
              </Row>
              <Row>
                <Col>
                  <ResponsiveSelectField dense disabled={!address.country} label="Provincia" onChange={handleProvinceChange} options={address.provinceOptions} placeholder={address.country ? 'Cualquiera' : 'Elegí un país'} value={address.province} />
                </Col>
                <Col>
                  <ResponsiveSelectField dense disabled={!address.province} label="Localidad" onChange={handleCityChange} options={address.cityOptions} placeholder={address.province ? 'Cualquiera' : 'Elegí una provincia'} value={address.city} />
                </Col>
              </Row>
            </View>
          )}
        </SectionCard>

        {!searched && (
          <View className="items-center rounded-xl border border-dashed border-slate-300 px-6 py-10 dark:border-slate-600" nativeID="team-search-initial-state" testID="team-search-initial-state">
            <MaterialCommunityIcons color={colors.onSurfaceVariant} name="account-search-outline" size={36} />
            <Text className="mt-3 text-base font-semibold text-slate-900 dark:text-white" nativeID="team-search-initial-title" testID="team-search-initial-title">
              Encontrá tu próximo equipo
            </Text>
            <Text className="mt-1 max-w-sm text-center text-sm text-slate-500 dark:text-slate-400" nativeID="team-search-initial-description" testID="team-search-initial-description">
              Buscá por nombre o abrí los filtros para encontrar equipos por nivel y ubicación.
            </Text>
          </View>
        )}

        {searched && (
          loading && visibleResults.length === 0 ? (
            <View className="flex-row flex-wrap gap-3" nativeID="team-search-loading" testID="team-search-loading">
              {[0, 1].map((i) => (
                <View className="w-full gap-3 rounded-xl border border-slate-200 p-4 lg:w-[calc(50%-6px)] xl:w-[calc(33.333%-8px)] dark:border-slate-700" key={i} nativeID={`team-search-loading-card-${i}`} testID={`team-search-loading-card-${i}`}>
                  <View className="flex-row items-center gap-3" nativeID={`team-search-loading-card-${i}-header`} testID={`team-search-loading-card-${i}-header`}>
                    <SkeletonCircle nativeID={`team-search-loading-card-${i}-avatar`} size={44} testID={`team-search-loading-card-${i}-avatar`} />
                    <SkeletonBlock height={14} nativeID={`team-search-loading-card-${i}-name`} testID={`team-search-loading-card-${i}-name`} width="70%" />
                  </View>
                  <SkeletonBlock height={36} nativeID={`team-search-loading-card-${i}-button`} rounded="rounded-full" testID={`team-search-loading-card-${i}-button`} width="100%" />
                </View>
              ))}
            </View>
          ) : visibleResults.length === 0 ? (
            <Text className="py-2 text-sm text-slate-500 dark:text-slate-400" nativeID="team-search-empty" testID="team-search-empty">
              No encontramos equipos con esos filtros.
            </Text>
          ) : (
            <>
              <View className="flex-row flex-wrap gap-3" nativeID="team-search-results-list" testID="team-search-results-list">
                {visibleResults.map((team) => (
                  <TeamSearchResultCard
                    key={team.id}
                    membershipFee={team.membershipFee}
                    onOpen={setPreviewTeam}
                    team={team}
                  />
                ))}
              </View>
              {hasMore && (
                <Pressable
                  className="mt-4 h-10 flex-row items-center justify-center gap-2 self-center rounded-full border border-slate-200 px-6 hover:bg-slate-100 active:opacity-80 dark:border-slate-700 dark:hover:bg-slate-800"
                  disabled={loading}
                  nativeID="team-search-load-more-button"
                  onPress={loadMore}
                  testID="team-search-load-more-button"
                >
                  {loading ? <ActivityIndicator color={colors.onSurfaceVariant} size="small" /> : (
                    <Text className="text-sm font-semibold text-slate-700 dark:text-slate-200" nativeID="team-search-load-more-button-label" testID="team-search-load-more-button-label">
                      Cargar más
                    </Text>
                  )}
                </Pressable>
              )}
            </>
          )
        )}

        <TeamSearchPreviewModal
          onClose={() => setPreviewTeam(null)}
          onRequest={handleRequest}
          pendingTeamIds={myPendingTeamIds}
          requesting={isCreating && requestingTeamId === previewTeam?.id}
          team={previewTeam}
          usePublicPreview
          visible={Boolean(previewTeam)}
        />

        <JoinTeamConfirmModal
          membershipFee={confirmingTeam?.fee}
          onCancel={() => setConfirmingTeam(null)}
          onConfirm={handleConfirmJoin}
          teamName={confirmingTeam?.name}
          visible={Boolean(confirmingTeam)}
        />
      </ScreenCard>
    </ScrollView>
    </PageReveal>
  );
}

export function TeamSearchScreen() {
  return (
    <RequireAuth>
      <TeamSearchScreenContent />
    </RequireAuth>
  );
}
