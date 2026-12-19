import api from './api.js';

// Segundo factor (TOTP, RFC 6238) para el modo admin — self-only, los 3
// endpoints resuelven el actor desde el JWT contra el mismo :id del path (el
// backend 403 si no coinciden, ver user_totp_controller.go). Sin mocks a
// propósito (mismo criterio que services/trainingsHistory.js): generar un
// secreto TOTP real y validar su código de 6 dígitos no se puede simular de
// forma útil sin reimplementar el algoritmo del lado del mock.

// POST /users/{id}/totp/enroll — genera un secreto nuevo, queda pendiente
// hasta la primera verificación exitosa.
export async function enrollTotp(userId) {
  const data = await api.post(`/users/${userId}/totp/enroll`);
  return { secret: data?.secret ?? null, otpauthUrl: data?.otpauth_url ?? null };
}

// POST /users/{id}/totp/verify — activa un secreto pendiente, o valida uno
// ya activo (gating de entrada al modo admin).
export async function verifyTotp(userId, code) {
  const data = await api.post(`/users/${userId}/totp/verify`, { code });
  return { active: Boolean(data?.active) };
}

// GET /users/{id}/totp/status — si el usuario ya tiene el segundo factor activo.
export async function getTotpStatus(userId) {
  const data = await api.get(`/users/${userId}/totp/status`);
  return { active: Boolean(data?.active) };
}
