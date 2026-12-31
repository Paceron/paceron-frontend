import { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useSessionRuntimeStore } from '../store/session-runtime-store.js';
import { useLiveSessionStore } from '../store/live-session-store.js';
import { useSessionSyncStore } from '../store/session-sync-store.js';
import { useAuthStore } from '../store/auth-store.js';
import {
  cancelRun,
  createRun,
  finalizeRun,
  finishSet as finishSetDb,
  getActiveRun,
  getGpsPoints,
  getRun,
  getSetsForRun,
  initSessionDb,
  insertGpsPoint,
  interruptStartedSets,
  markSetSkipped,
  markSetStarted,
  skipSetsForExercise,
  updateSetDistance,
  updateSetTimings,
} from '../services/session-db.js';
import { syncRun } from '../services/session-sync.js';
import { send as sendRaw } from '../services/realtime-client.js';
import { acceptGpsLeg, smoothGpsPoint } from '../utils/distance.js';
import { buildSetGpsResumeState } from '../utils/live-session-resume.js';
import { appendTracePoint } from '../utils/trace-points.js';
import { applyPeerPresence } from '../utils/connected-peers.js';
import { toIsoUtc } from '../utils/time.js';
import { useSessionGpsTracker } from './use-session-gps-tracker.js';
import { useRealtimeChannel } from './use-realtime-channel.js';
import { TIMING_SAVE_MS, useStopwatch } from './use-stopwatch.js';
import { logDebug } from '../utils/debug-log.js';

// Motor no-visual de la pantalla presencial en vivo (Task 10 la consume).
// GPS continuo: TODO punto aceptado se manda en vivo por WS
// (presence:position, sin importar si hay serie activa) -- la persistencia
// durable sigue el timing de siempre (solo cuando una serie TERMINA), vía
// syncRun sin modificar, llamado por serie en vez de solo al final.
//
// El cronómetro/fase de la serie activa vive ACÁ (no en cada fila de la
// pantalla, a diferencia de un primer borrador) -- así un control remoto
// (control:session_paused del entrenador) puede pausarlo sin importar qué
// fila esté montada, y cada transición (started/paused/finished/skipped) se
// puede avisar en vivo por el mismo canal, no solo lo que ya se persistió.
export function useLiveSessionRuntime() {
  const pendingSession = useSessionRuntimeStore((s) => s.pendingSession);
  const gpsEnabled = useLiveSessionStore((s) => s.gpsEnabled);
  const setSessionStarted = useLiveSessionStore((s) => s.setSessionStarted);
  const userId = useAuthStore((s) => s.userId);
  const startSync = useSessionSyncStore((s) => s.startSync);
  const finishSync = useSessionSyncStore((s) => s.finishSync);
  const queryClient = useQueryClient();

  const [booted, setBooted] = useState(false);
  const [bootError, setBootError] = useState(null);
  const [run, setRun] = useState(null);
  const [sets, setSets] = useState([]);
  const [distanceBySetId, setDistanceBySetId] = useState(new Map());
  const [tracePoints, setTracePoints] = useState([]);
  const [pendingControl, setPendingControl] = useState(null);
  // Roster liviano de "quién está conectado" para el selector de
  // destinatario de mensajería (Gap 27) -- nunca incluye mi propio userId
  // (nunca recibo mis propios broadcasts de presence de vuelta).
  const [connectedPeerIds, setConnectedPeerIds] = useState(() => new Set());
  const [activeSetId, setActiveSetIdState] = useState(null);
  const [activePhase, setActivePhaseState] = useState('idle'); // 'idle' | 'running' | 'paused'

  const stopwatch = useStopwatch();

  const activeSetIdRef = useRef(null);
  const activePhaseRef = useRef('idle');
  const lastPointRef = useRef(null);
  const pointOrderRef = useRef(0);
  const pausedSnapshotRef = useRef({ wallMs: 0, activeMs: 0 });
  // Acumulador real por set-id, en un ref -- handleGpsPoint se pasa a
  // gps.start() UNA sola vez (el efecto de abajo corre solo al bootear), así
  // que cualquier valor leído de useState ahí quedaría pegado al snapshot de
  // ese momento para siempre. distanceBySetId (state) es solo el espejo para
  // renderizar -- la cuenta real vive acá. activeSetIdRef/activePhaseRef
  // siguen el mismo criterio y por la misma razón (los lee handleGpsPoint).
  const distanceRef = useRef(new Map());
  const lastSmoothedPointRef = useRef(null);

  const setActiveSet = (setId) => {
    activeSetIdRef.current = setId;
    setActiveSetIdState(setId);
  };

  const setPhase = (phase) => {
    activePhaseRef.current = phase;
    setActivePhaseState(phase);
  };

  const channel = run ? `session:${run.session_instance_id}` : null;

  const broadcastSetStatus = (payload) => {
    send('presence', undefined, { event: 'set_status', payload });
  };

  // `setId` es un id LOCAL de SQLite -- sin significado para el entrenador,
  // que no tiene esa base. exerciseInstanceId/exerciseName/setNumber sí
  // vienen del backend (misma fila ya cargada acá) y son lo que le permite al
  // entrenador mostrar "Sentadillas · Serie 2" en vez de nada (bug real,
  // 2026-10-01: "no puedo ver la serie o ejercicio que se está realizando").
  const setMeta = (setId) => {
    const row = sets.find((s) => s.id === setId);
    if (!row) return {};
    // row.set_number es 0-indexado en el almacenamiento local (ver
    // session-db.js#createRun, `for (let setNumber = 0; ...)`) -- mismo
    // criterio ya documentado en utils/session-sync-payload.js, "Serie N" en
    // pantalla siempre le suma 1. Sin este +1, un ejercicio de UNA sola serie
    // (setNumber local 0) le aparecía al entrenador como "Serie 0" (bug real,
    // 2026-10-03).
    return { exerciseInstanceId: row.exercise_instance_id, exerciseName: row.exercise_name, setNumber: row.set_number + 1 };
  };

  const handleChannelMessage = (msg) => {
    setConnectedPeerIds((current) => applyPeerPresence(current, msg));

    // Gap 27: aviso de mensaje nuevo -- `run` ya está seteado en este punto
    // (el canal solo se habilita cuando `run` existe, ver `channel` abajo),
    // así que `run.session_instance_id` es seguro de leer acá.
    if (msg.type === 'control:message_created') {
      // String(...) -- `run.session_instance_id` sale de SQLite como number
      // crudo, pero la query key de useSessionMessages en la pantalla (y en
      // session-messages-delivery.jsx, montado a nivel app) se arma con
      // pendingSession.sessionInstance.id, que ya es string (normalizers.js
      // siempre stringifica ids). Sin este cast, TanStack Query las trata
      // como DOS keys distintas (['session-messages', 123] !=
      // ['session-messages', '123']) y esta invalidación nunca llegaba a
      // ningún observer -- bug real: el corredor solo recibía avisos/alertas
      // al salir y reentrar (remonte = fetch fresco), nunca en vivo.
      queryClient.invalidateQueries({ queryKey: ['session-messages', String(run.session_instance_id)] });
      return;
    }

    if (msg.type !== 'control') return;
    setPendingControl({ event: msg.event, payload: msg.payload });
    // El entrenador pausa remotamente pausando la serie que esté corriendo
    // en ESTE momento -- misma acción que el botón local de pausa, no hay
    // "reanudar" remoto en esta spec (ver nota de alcance en Task 10).
    if (msg.event === 'session_paused') pauseSet();
  };

  // joined/left van por sendRaw (no por el `send` que devuelve este mismo
  // hook -- todavía no existe en este punto) y se disparan DENTRO del efecto
  // de suscripción del hook (onSubscribed/onBeforeUnsubscribe), no en un
  // efecto propio aparte -- ver el comentario en use-realtime-channel.js.
  const { status: connectionStatus, send } = useRealtimeChannel(channel, {
    onMessage: handleChannelMessage,
    enabled: Boolean(channel),
    onSubscribed: () => sendRaw(channel, 'presence', undefined, { event: 'joined', payload: {} }),
    onBeforeUnsubscribe: () => sendRaw(channel, 'presence', undefined, { event: 'left', payload: {} }),
  });

  const gps = useSessionGpsTracker(gpsEnabled);

  const reloadSets = async (runId) => {
    const all = await getSetsForRun(runId);
    setSets(all);
    return all;
  };

  const hydrateSetGpsState = async (setId, setRow) => {
    const points = await getGpsPoints(setId);
    const resume = buildSetGpsResumeState(setRow, points);
    distanceRef.current.set(setId, resume.distanceMeters);
    setDistanceBySetId(new Map(distanceRef.current));
    pointOrderRef.current = resume.nextPointOrder;
    lastPointRef.current = resume.lastPoint;
    lastSmoothedPointRef.current = resume.lastPoint;
    return resume;
  };

  const bootstrap = async () => {
    const startedAt = Date.now();
    logDebug('[live] bootstrap start');
    try {
      await initSessionDb();
      const sessionInstance = pendingSession.sessionInstance;
      const sessionDate = pendingSession.date;
      let runRow = await getActiveRun(sessionInstance.id, sessionDate, userId);
      logDebug(`[live] getActiveRun -> ${runRow ? `reuso run=${runRow.id}` : 'sin run existente, voy a crear uno'} (${Date.now() - startedAt}ms)`);
      if (!runRow) {
        const createdId = await createRun({
          sessionInstanceId: sessionInstance.id,
          sessionName: sessionInstance.name ?? 'Entrenamiento',
          sessionDate,
          teamId: pendingSession.teamId,
          userId,
          gpsEnabled,
          exercises: sessionInstance.exercises ?? [],
        });
        runRow = await getRun(createdId);
        logDebug(`[live] createRun -> run=${createdId} (${Date.now() - startedAt}ms)`);
      }
      setSessionStarted(runRow.id, Boolean(runRow.gps_enabled));
      setRun(runRow);
      const allSets = await reloadSets(runRow.id);
      const hydratedDistances = new Map();
      for (const set of allSets) {
        const distance = Number(set.distance_meters);
        if (Number.isFinite(distance)) hydratedDistances.set(set.id, distance);
      }
      distanceRef.current = hydratedDistances;
      setDistanceBySetId(new Map(hydratedDistances));
      // La app se cerró en plena serie: queda en pausa para poder retomarla. Sin
      // esto seguía "empezada" sin dueño y la sesión no terminaba nunca.
      const interrupted = allSets.find((set) => set.status === 'started');
      if (interrupted) {
        pausedSnapshotRef.current = { wallMs: interrupted.duration_ms ?? 0, activeMs: interrupted.active_duration_ms ?? 0 };
        setActiveSet(interrupted.id);
        setPhase('paused');
      }
      setBooted(true);
      logDebug(`[live] bootstrap OK total=${Date.now() - startedAt}ms`);
    } catch (error) {
      logDebug(`[live] bootstrap ERROR (${Date.now() - startedAt}ms): ${error.message}`);
      setBootError(error);
    }
  };

  useEffect(() => {
    if (pendingSession) bootstrap();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingSession]);

  const handleGpsPoint = async (point) => {
    const smoothed = smoothGpsPoint(lastSmoothedPointRef.current, point);
    lastSmoothedPointRef.current = smoothed;
    setTracePoints((prev) => appendTracePoint(prev, smoothed));

    // Movimiento en vivo: SIEMPRE, haya o no serie activa -- efímero, nunca
    // se persiste. Ver spec 2026-09-28, sección "GPS continuo".
    send('presence', undefined, { event: 'position', payload: { latitude: point.latitude, longitude: point.longitude } });

    const setId = activeSetIdRef.current;
    // Los puntos que caen mientras la serie está en PAUSA no suman distancia
    // -- mismo criterio que async (ahí el GPS se corta del todo en pausa).
    // Acá el tracker es de toda la sesión y no se detiene, así que el filtro
    // se hace por fase (leída del ref, no del state -- ver comentario de
    // distanceRef arriba, misma razón).
    if (!setId || activePhaseRef.current !== 'running') return;

    if (!lastPointRef.current) {
      lastPointRef.current = point;
      await insertGpsPoint(setId, pointOrderRef.current, point.latitude, point.longitude, point.timestamp ?? Date.now());
      if (!distanceRef.current.has(setId)) {
        distanceRef.current.set(setId, 0);
        setDistanceBySetId(new Map(distanceRef.current));
        await updateSetDistance(setId, 0);
      }
      return;
    }
    const leg = acceptGpsLeg({ from: lastPointRef.current, to: point });
    if (leg == null) return;
    lastPointRef.current = point;
    pointOrderRef.current += 1;
    await insertGpsPoint(setId, pointOrderRef.current, point.latitude, point.longitude, point.timestamp ?? Date.now());
    if (leg > 0) {
      const nextTotal = (distanceRef.current.get(setId) ?? 0) + leg;
      distanceRef.current.set(setId, nextTotal);
      setDistanceBySetId(new Map(distanceRef.current));
      await updateSetDistance(setId, nextTotal);
    }
  };

  useEffect(() => {
    if (!booted) return undefined;
    logDebug(`[live] gps.start() gpsEnabled=${gpsEnabled}`);
    gps.start({ onPoint: handleGpsPoint });
    return () => { gps.stop(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [booted]);

  // Heartbeat de presencia -- bug real reportado: el entrenador no veía a un
  // corredor en el mapa/lista hasta que ese corredor salía y volvía a entrar
  // (resuscribe -> nuevo `presence:joined` vía onSubscribed) o arrancaba una
  // serie (primer `presence:set_status`). El `joined` de onSubscribed es UN
  // SOLO tiro -- si el entrenador no estaba conectado en ese instante exacto
  // (o el mensaje se perdió), nunca se repite por su cuenta. Si además el
  // corredor tiene el GPS apagado (gpsEnabled=false o sin permiso), tampoco
  // hay `position` continuo que lo salve -- quedaba invisible hasta una
  // acción manual. Reenviar `joined` cada 15s mientras el canal esté activo
  // autocura cualquier mensaje perdido sin esperar ninguna acción del
  // corredor -- el reducer del entrenador (applyParticipantMessage) ya trata
  // `joined` repetido como no-op seguro.
  useEffect(() => {
    if (!channel) return undefined;
    const heartbeat = setInterval(() => {
      send('presence', undefined, { event: 'joined', payload: {} });
    }, 15000);
    return () => clearInterval(heartbeat);
  }, [channel, send]);

  const syncIncrementally = ({ track = false } = {}) => {
    if (!run) return;
    logDebug(`[live] syncRun(${run.id}) disparado`);
    if (track) startSync(run.session_instance_id);
    // Fire-and-forget, mismo patrón que createRunnerSession en el pre-start --
    // pero logueamos el resultado igual, para poder confirmar en los logs de
    // dispositivo si el feedback de cada serie efectivamente sube (y cuántas
    // quedaron sin sincronizar si algo falló).
    syncRun(run.id)
      .then((result) => logDebug(`[live] syncRun(${run.id}) OK synced=${result.synced} conflicts=${result.conflicts} errors=${result.errors.length}`))
      .catch((error) => logDebug(`[live] syncRun(${run.id}) ERROR ${error.message}`))
      .finally(() => {
        if (track) finishSync(run.session_instance_id);
      });
  };

  // Guarda el tiempo cada tanto, no solo al pausar: si el teléfono cierra la app
  // en plena serie se pierden segundos y no la serie entera.
  const savedSlice = Math.floor(stopwatch.wallMs / TIMING_SAVE_MS);
  useEffect(() => {
    const setId = activeSetIdRef.current;
    if (activePhaseRef.current !== 'running' || !setId || savedSlice === 0) return;
    updateSetTimings(setId, { durationMs: stopwatch.wallMs, activeDurationMs: stopwatch.activeMs }).catch((error) => logDebug(`[live] no se guardó el tiempo: ${error.message}`));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [savedSlice]);

  const startSet = async (setId) => {
    logDebug(`[live] startSet(${setId})`);
    setActiveSet(setId);
    lastPointRef.current = null;
    pointOrderRef.current = 0;
    await hydrateSetGpsState(setId, sets.find((s) => s.id === setId));
    pausedSnapshotRef.current = { wallMs: 0, activeMs: 0 };
    stopwatch.start();
    setPhase('running');
    await markSetStarted(setId, toIsoUtc());
    await reloadSets(run.id);
    broadcastSetStatus({ setId, status: 'started', ...setMeta(setId) });
  };

  // Pausa la serie activa -- la llama tanto el propio corredor (botón
  // Pausar) como un control:session_paused remoto del entrenador. No-op si
  // no hay ninguna serie corriendo en este momento.
  const pauseSet = async () => {
    const setId = activeSetIdRef.current;
    if (!setId || activePhaseRef.current !== 'running') return;
    logDebug(`[live] pauseSet(${setId})`);
    const snap = stopwatch.pause();
    pausedSnapshotRef.current = snap;
    await updateSetTimings(setId, { durationMs: snap.wallMs, activeDurationMs: snap.activeMs });
    setPhase('paused');
    await reloadSets(run.id);
    broadcastSetStatus({ setId, status: 'paused', ...setMeta(setId) });
  };

  // Reanudar es siempre una acción del propio corredor -- no hay "reanudar"
  // remoto en esta spec, el entrenador solo puede pausar (ver Task 10).
  const resumeSet = async () => {
    const setId = activeSetIdRef.current;
    if (!setId || activePhaseRef.current !== 'paused') return;
    logDebug(`[live] resumeSet(${setId})`);
    await hydrateSetGpsState(setId, sets.find((s) => s.id === setId));
    // Lo que se camine en pausa no cuenta: se mide desde el punto nuevo.
    lastPointRef.current = null;
    stopwatch.resumeFrom(pausedSnapshotRef.current);
    setPhase('running');
    broadcastSetStatus({ setId, status: 'started', ...setMeta(setId) });
  };

  const finishSet = async (setId) => {
    logDebug(`[live] finishSet(${setId})`);
    const snap = activePhaseRef.current === 'running' ? stopwatch.pause() : pausedSnapshotRef.current;
    const distance = distanceRef.current.get(setId) ?? null;
    await finishSetDb(setId, { endedAtIso: toIsoUtc(), durationMs: snap.wallMs, activeDurationMs: snap.activeMs, distanceMeters: distance });
    setActiveSet(null);
    setPhase('idle');
    lastPointRef.current = null;
    await reloadSets(run.id);
    broadcastSetStatus({ setId, status: 'finished' });
    syncIncrementally();
    // La pantalla necesita el snapshot para el resumen post-serie -- para
    // entonces el cronómetro del hook ya se reinició, así que se devuelve acá.
    return { wallMs: snap.wallMs, activeMs: snap.activeMs, distanceMeters: distance };
  };

  // Devuelven el array de sets recién recargado -- el caller (la pantalla)
  // lo necesita para decidir "cuál es la próxima serie" sin depender de la
  // variable `sets` de su propio closure, que en este flujo queda desactualizada
  // (bug real, 2026-09-30: `advance()` corría con el `sets` de ANTES del
  // saltear, encontraba la serie recién salteada como si siguiera "pending" y
  // volvía a abrir esa misma serie -- ya con su status real (`skipped`), sin
  // ningún botón visible porque ninguno de los bloques de control matchea ese
  // status). El flujo de Completar en regla no sufre esto porque el avance
  // lo dispara el usuario recién al cerrar el modal de resumen, momento en el
  // que la pantalla ya tuvo tiempo de re-renderizar con el `sets` fresco.
  const skipSet = async (setId) => {
    logDebug(`[live] skipSet(${setId})`);
    await markSetSkipped(setId);
    if (activeSetIdRef.current === setId) {
      setActiveSet(null);
      setPhase('idle');
      lastPointRef.current = null;
    }
    const updated = await reloadSets(run.id);
    broadcastSetStatus({ setId, status: 'skipped' });
    syncIncrementally();
    return updated;
  };

  const skipExercise = async (exerciseInstanceId) => {
    await skipSetsForExercise(run.id, exerciseInstanceId);
    setActiveSet(null);
    setPhase('idle');
    lastPointRef.current = null;
    const updated = await reloadSets(run.id);
    // A diferencia de skipSet (una serie puntual), esto puede afectar varias
    // series del mismo ejercicio a la vez -- un único aviso a nivel
    // ejercicio en vez de uno por serie.
    broadcastSetStatus({ exerciseInstanceId, status: 'skipped', scope: 'exercise' });
    syncIncrementally();
    return updated;
  };

  const cancelSession = async () => {
    await interruptStartedSets(run.id);
    await cancelRun(run.id);
    syncIncrementally();
  };

  const finalizeSession = async () => {
    await finalizeRun(run.id);
    syncIncrementally({ track: true });
  };

  return {
    booted,
    bootError,
    run,
    sets,
    connectionStatus,
    connectedPeerIds,
    pendingControl,
    clearPendingControl: () => setPendingControl(null),
    distanceBySetId,
    tracePoints,
    activeSetId,
    activePhase,
    stopwatchWallMs: activePhase === 'paused' ? pausedSnapshotRef.current.wallMs : stopwatch.wallMs,
    stopwatchActiveMs: stopwatch.activeMs,
    startSet,
    pauseSet,
    resumeSet,
    finishSet,
    skipSet,
    skipExercise,
    cancelSession,
    finalizeSession,
  };
}
