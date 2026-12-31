import { useEffect, useRef, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, TextInput, View } from 'react-native';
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
import { useAdministeredTeams, useMyMemberTeams } from '../../hooks/use-teams.js';
import { useAddressCascade } from '../../hooks/use-address-cascade.js';
import { useTeamSearch } from '../../hooks/use-team-search.js';
import { useMyJoinRequests, useJoinRequestMutations } from '../../hooks/use-join-requests.js';
import { usePullToRefresh } from '../../hooks/use-pull-to-refresh.js';
import { getCountryName, getProvinceName } from '../../data/locations.js';
import { Row, Col } from '../forms/fields.jsx';
import { ResponsiveSelectField } from '../forms/responsive-select-field.jsx';
import { SkeletonBlock, SkeletonCircle } from '../shared/skeleton.jsx';
import { LEVEL_OPTIONS } from './team-general-info-fields.jsx';
import { AvatarPicker } from '../shared/avatar-picker.jsx';
import { RequireAuth } from '../guards/require-auth.jsx';
import { formatMonthlyFee } from '../../utils/currency.js';
import { JoinTeamConfirmModal } from './join-team-confirm-modal.jsx';
import { TeamSearchPreviewModal } from './team-search-preview-modal.jsx';
import { ScreenCard } from '../shared/screen-card.jsx';
import { ScreenHeader } from '../shared/screen-header.jsx';
import { PageReveal } from '../shared/page-reveal.jsx';
import { useContentIsWide } from '../../hooks/use-content-is-wide.js';
import { Button } from '../shared/button.jsx';
import { Collapsible } from '../shared/collapsible.jsx';
import { ErrorState } from '../shared/error-state.jsx';

// `membershipFee` puede venir null si el backend todavía no expone la cuota
// en el DTO de búsqueda: en ese caso no se muestra precio. Mostrar "Gratis"
// sin saberlo sería mostrar un precio equivocado.
function TeamSearchResultCard({ team, membershipFee, onOpen }) {
  const idPrefix = `team-search-result-${team.id}`;
  const locationLine = [team.city, team.province ? getProvinceName(team.country, team.province) : null, team.country ? getCountryName(team.country) : null].filter(Boolean).join(', ');
  const feeKnown = membershipFee != null;

  const level = LEVEL_OPTIONS.find((l) => l.id === team.level)?.name ?? team.level;
  return (
    <Pressable
      accessibilityLabel={`Ver detalle de ${team.name}`}
      accessibilityRole="button"
      className="w-full gap-3 rounded-2xl border border-line-light bg-surface-light p-4 hover:bg-surface-light-2 active:bg-surface-light-3 lg:w-[calc(50%-6px)] xl:w-[calc(33.333%-8px)] dark:border-slate-800 dark:bg-surface dark:hover:bg-surface-2 dark:active:bg-surface-3"
      nativeID={idPrefix}
      onPress={() => onOpen(team)}
      testID={idPrefix}
    >
      <View className="flex-row items-center gap-3" nativeID={`${idPrefix}-header`} testID={`${idPrefix}-header`}>
        <AvatarPicker accessibilityLabel={`Ícono de ${team.name}`} idPrefix={`${idPrefix}-avatar`} placeholder="team" size={44} uri={team.iconUrl} viewable />
        <View className="min-w-0 flex-1" nativeID={`${idPrefix}-info`} testID={`${idPrefix}-info`}>
          <Text className="text-base font-bold text-on-light dark:text-white" nativeID={`${idPrefix}-name`} numberOfLines={1} testID={`${idPrefix}-name`}>{team.name}</Text>
          {locationLine ? <Text className="text-[13px] text-muted-light dark:text-slate-400" nativeID={`${idPrefix}-place`} numberOfLines={1} testID={`${idPrefix}-place`}>{locationLine}</Text> : null}
        </View>
      </View>
      <Text className="text-[13px] text-on-light dark:text-slate-200" nativeID={`${idPrefix}-meta`} testID={`${idPrefix}-meta`}>{[level, `${team.memberCount} de ${team.maxMembers} lugares ocupados`, team.ownerName ? `entrena ${team.ownerName}` : null].filter(Boolean).join(', ')}</Text>
      {feeKnown ? <Text className="mt-auto text-sm font-bold text-on-light dark:text-white" nativeID={`${idPrefix}-fee`} testID={`${idPrefix}-fee`}>{formatMonthlyFee(membershipFee)}{membershipFee > 0 ? ' por mes' : ''}</Text> : null}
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
  const wide = useContentIsWide();
  const { results, hasMore, loading, error, refetch, fetching, loadingMore, search, loadMore } = useTeamSearch();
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
  const { teams } = useAdministeredTeams();
  const { teams: myMemberTeams } = useMyMemberTeams(user?.userId);

  const administeredTeams = selectAdministeredTeams(teams, user?.userId);
  const excludedTeamIds = new Set([...administeredTeams.map((t) => t.id), ...myMemberTeams.map((t) => t.id)]);
  const visibleResults = results.filter((team) => !excludedTeamIds.has(team.id));

  const myPendingTeamIds = new Set(myRequests.filter((r) => r.status === 'pending').map((r) => r.teamId));

  const filterCount = [level, address.country, address.province, address.city].filter(Boolean).length;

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
    <ScrollView className="flex-1 bg-paper dark:bg-ink" contentContainerClassName="px-4 py-6" nativeID="team-search-screen-scroll" refreshControl={isMobile ? <RefreshControl onRefresh={onRefresh} refreshing={refreshing} tintColor={colors.accent} /> : undefined} showsVerticalScrollIndicator={false} testID="team-search-screen-scroll">
      <ScreenCard maxWidthClassName="max-w-[1280px]" nativeID="team-search-screen-container" testID="team-search-screen-container">
        <ScreenHeader
          backLabel="Equipos"
          idPrefix="team-search-screen"
          onBack={() => router.back()}
          title="Buscar equipos"
        />

        <View className="mb-5 rounded-2xl border border-line-light bg-surface-light p-4 dark:border-slate-800 dark:bg-surface" nativeID="team-search-filters" testID="team-search-filters">
          <View className={`gap-2 ${wide ? 'flex-row' : ''}`} nativeID="team-search-quick-row" testID="team-search-quick-row">
            <View className={`h-12 flex-row items-center gap-2 rounded-xl border border-line-strong-light bg-surface-light px-3 dark:border-slate-700 dark:bg-slate-900 ${wide ? 'min-w-0 flex-1' : ''}`} nativeID="team-search-name-wrapper" testID="team-search-name-wrapper">
              <MaterialCommunityIcons color={colors.onSurfaceVariant} name="magnify" size={18} />
              <TextInput accessibilityLabel="Buscar por nombre" className="min-w-0 flex-1 text-sm text-on-light outline-none dark:text-white" nativeID="team-search-name-input" onChangeText={setName} onSubmitEditing={handleSearch} placeholder="Buscar por nombre" placeholderTextColor={colors.onSurfaceVariant} returnKeyType="search" testID="team-search-name-input" value={name} />
            </View>
            <View className="flex-row gap-2" nativeID="team-search-actions" testID="team-search-actions">
              <Button accessibilityState={{ expanded: advancedOpen }} className={wide ? '' : 'flex-1'} icon="filter-variant" iconRight={advancedOpen ? 'chevron-up' : 'chevron-down'} idPrefix="team-search-advanced-toggle" label={filterCount ? `Filtros: ${filterCount}` : 'Filtros'} level="outline" onPress={() => setAdvancedOpen((v) => !v)} size="lg" />
              <Button className={wide ? '' : 'flex-1'} idPrefix="team-search-submit-button" label="Buscar" level="primary" onPress={handleSearch} size="lg" />
            </View>
          </View>

          <Collapsible expanded={advancedOpen} idPrefix="team-search-advanced">
            <View className="mt-3" nativeID="team-search-advanced-fields" testID="team-search-advanced-fields">
              <Row>
                <Col>
                  <ResponsiveSelectField label="Nivel" onChange={setLevel} options={LEVEL_OPTIONS} placeholder="Cualquiera" value={level} />
                </Col>
                <Col>
                  <ResponsiveSelectField label="País" onChange={handleCountryChange} options={address.countryOptions} placeholder="Cualquiera" value={address.country} />
                </Col>
              </Row>
              <Row>
                <Col>
                  <ResponsiveSelectField disabled={!address.country} label="Provincia" onChange={handleProvinceChange} options={address.provinceOptions} placeholder={address.country ? 'Cualquiera' : 'Elegí un país'} value={address.province} />
                </Col>
                <Col>
                  <ResponsiveSelectField disabled={!address.province} label="Localidad" onChange={handleCityChange} options={address.cityOptions} placeholder={address.province ? 'Cualquiera' : 'Elegí una provincia'} value={address.city} />
                </Col>
              </Row>
            </View>
          </Collapsible>
        </View>

        {!searched && (
          <Text className="py-6 text-center text-sm text-muted-light dark:text-slate-400" nativeID="team-search-initial-state" testID="team-search-initial-state">Buscá por nombre, o por nivel y zona con los filtros.</Text>
        )}

        {searched && (
          loading && visibleResults.length === 0 ? (
            <View className="flex-row flex-wrap gap-3" nativeID="team-search-loading" testID="team-search-loading">
              {[0, 1].map((i) => (
                <View className="w-full gap-3 rounded-2xl border border-line-light p-4 lg:w-[calc(50%-6px)] xl:w-[calc(33.333%-8px)] dark:border-slate-700" key={i} nativeID={`team-search-loading-card-${i}`} testID={`team-search-loading-card-${i}`}>
                  <View className="flex-row items-center gap-3" nativeID={`team-search-loading-card-${i}-header`} testID={`team-search-loading-card-${i}-header`}>
                    <SkeletonCircle nativeID={`team-search-loading-card-${i}-avatar`} size={44} testID={`team-search-loading-card-${i}-avatar`} />
                    <SkeletonBlock height={14} nativeID={`team-search-loading-card-${i}-name`} testID={`team-search-loading-card-${i}-name`} width="70%" />
                  </View>
                  <SkeletonBlock height={14} nativeID={`team-search-loading-card-${i}-meta`} testID={`team-search-loading-card-${i}-meta`} width="90%" />
                  <SkeletonBlock height={16} nativeID={`team-search-loading-card-${i}-fee`} testID={`team-search-loading-card-${i}-fee`} width="40%" />
                </View>
              ))}
            </View>
          ) : error && visibleResults.length === 0 ? (
            <ErrorState idPrefix="team-search-error" message="No pudimos buscar equipos." onRetry={refetch} retrying={fetching} />
          ) : visibleResults.length === 0 ? (
            <Text className="py-2 text-sm text-muted-light dark:text-slate-400" nativeID="team-search-empty" testID="team-search-empty">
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
              {(hasMore || loadingMore) && (
                <Button className="mt-4 self-center" idPrefix="team-search-load-more-button" label="Cargar más" loading={loadingMore} onPress={loadMore} />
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
