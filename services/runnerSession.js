import api, { BULK_REQUEST_TIMEOUT_MS } from './api.js';
import { USE_MOCKS } from '../config/env.js';
import { toRunnerSessionStartPayload } from './normalizers.js';
import {
  mockCreateRunnerSession,
  mockFinishRunnerSession,
  mockGetRunnerSession,
  mockGetSessionFeedback,
  mockGetSessionParticipantsStatus,
  mockInterruptRunnerSession,
  mockRecordRunnerSession,
  mockUpdateWorkoutFeedback,
} from './__mocks__/runner-session-mock.js';
import { mockGetWorkoutFeedbackPoints } from './__mocks__/workoutFeedback-mock.js';

// Estado de sesión del corredor (runner_session) + feedback por sesión para
// la pantalla de "Registro de Sesión" — ver
// docs/superpowers/specs/2026-09-24-session-registration-review-design.md.
// El create es idempotente server-side (nunca duplica fila por
// session_instance_id + athlete_user_id): 201 si creó, 200 si ya existía.

const sessionPath = (sessionInstanceId) => `/session-instances/${Number(sessionInstanceId)}/runner`;

const withAthleteQuery = (athleteUserId) => (athleteUserId ? `?athlete_user_id=${Number(athleteUserId)}` : '');

// POST /api/v1/session-instances/:id/runner — crea el estado wip (idempotente).
export async function createRunnerSession(sessionInstanceId, { startDate, athleteUserId, competitionId } = {}) {
  const body = toRunnerSessionStartPayload({ startDate: startDate ?? new Date().toISOString(), athleteUserId, competitionId });
  if (USE_MOCKS) return await mockCreateRunnerSession(sessionInstanceId, body);
  return await api.post(sessionPath(sessionInstanceId), body);
}

// PATCH /api/v1/session-instances/:id/runner — pasa a finished (idempotente,
// el end_date lo pone el servidor). Es lo que hace aparecer el badge.
export async function finishRunnerSession(sessionInstanceId, { athleteUserId } = {}) {
  const body = { status: 'finished' };
  if (athleteUserId != null) body.athlete_user_id = Number(athleteUserId);
  if (USE_MOCKS) return await mockFinishRunnerSession(sessionInstanceId, body);
  return await api.patch(sessionPath(sessionInstanceId), body);
}

// PATCH /api/v1/session-instances/:id/runner — pasa a interrupted (Gap 19,
// terminación temprana: el corredor canceló a mitad de camino). Idempotente
// igual que finish; finished→interrupted es inválido (400 del backend).
export async function interruptRunnerSession(sessionInstanceId, { athleteUserId } = {}) {
  const body = { status: 'interrupted' };
  if (athleteUserId != null) body.athlete_user_id = Number(athleteUserId);
  if (USE_MOCKS) return await mockInterruptRunnerSession(sessionInstanceId, body);
  return await api.patch(sessionPath(sessionInstanceId), body);
}

// POST /api/v1/session-instances/:id/runner/record — una sesión terminada entera:
// estado, series, recorridos y cierre. Idempotente: repetirlo completa lo que falte.
export async function recordRunnerSession(sessionInstanceId, payload) {
  if (USE_MOCKS) return await mockRecordRunnerSession(sessionInstanceId, payload);
  return await api.post(`${sessionPath(sessionInstanceId)}/record`, payload, { timeout: BULK_REQUEST_TIMEOUT_MS });
}

// GET /api/v1/session-instances/:id/runner — estado actual. 404 (todavía no
// existe) se interpreta como "sin estado" → ver useRunnerSession.
export async function getRunnerSession(sessionInstanceId, athleteUserId) {
  if (USE_MOCKS) return await mockGetRunnerSession(sessionInstanceId, athleteUserId);
  return await api.get(`${sessionPath(sessionInstanceId)}${withAthleteQuery(athleteUserId)}`);
}

// GET /api/v1/session-instances/:id/feedback — los workout_feedback activos de
// la sesión (una fila por set registrado), ordenados por (ejercicio, serie).
export async function getSessionFeedback(sessionInstanceId, athleteUserId) {
  if (USE_MOCKS) return await mockGetSessionFeedback(sessionInstanceId, athleteUserId);
  return await api.get(
    `/session-instances/${Number(sessionInstanceId)}/feedback${withAthleteQuery(athleteUserId)}`,
  );
}

export async function getSessionParticipantsStatus(sessionInstanceId) {
  if (USE_MOCKS) return await mockGetSessionParticipantsStatus(sessionInstanceId);
  return await api.get(`/session-instances/${Number(sessionInstanceId)}/participants-status`);
}

// GET /api/v1/workout-feedback/:id/points — puntos GPS de una serie (solo
// lectura en la revisión; se preservan tal como se grabaron). Bug real
// 2026-10-21: esta función no tenía rama de mocks -- pegaba siempre
// contra el backend real (401 con USE_MOCKS=true, auth de mock no es
// válida ahí), encontrado al verificar route-attempt-detail-screen.jsx
// en preview web.
export async function getWorkoutFeedbackPoints(feedbackId) {
  if (USE_MOCKS) return await mockGetWorkoutFeedbackPoints(feedbackId);
  return await api.get(`/workout-feedback/${Number(feedbackId)}/points`);
}

// PUT /api/v1/workout-feedback/:id — edita tiempos/distancia de una serie
// existente (solo completion_status = 'completed').
export async function updateWorkoutFeedback(feedbackId, payload) {
  if (USE_MOCKS) return await mockUpdateWorkoutFeedback(feedbackId, payload);
  return await api.put(`/workout-feedback/${Number(feedbackId)}`, payload);
}