# Plan: Módulo de administración del sistema

Spec: `docs/superpowers/specs/2026-12-19-system-admin-module-design.md` (frontend) + `paceron-backend/openspec/changes/modulo-administrador-sistema/` (backend).

Por el tamaño, se parte en fases — cada una es su propia rama + PR por repo, mergeable y testeable de forma independiente, igual que el resto del trabajo de este repo (nunca una PR gigante de todo el módulo junto).

**Estado (2026-12-19):** Fase 0 (parcial), Fase 1 y Fase 2 entregadas. Ver el detalle preciso de qué quedó hecho vs. pendiente en `tasks.md` del change de OpenSpec backend (no todo lo listado abajo para Fase 0 se hizo en la primera PR — faltan el endpoint de consulta del audit log, el role-gating de roles/tiers/permissions, y la moderación de cuentas de terceros).

## Fase 0 — Backend: rol, autorización, auditoría (fundación)

Sin esto, nada del resto tiene a quién autorizar ni dónde registrar acciones.

- [x] Seed del rol `admin` (script escrito, sin correr todavía contra ninguna base) + `IsPlatformAdmin`.
- [x] Tabla `admin_audit_log` + wiring.
- [x] Endpoint otorgar/revocar rol admin (sin auto-otorgamiento).
- [x] Cerrar el TODO de `platform_setting_service.go`.
- [ ] Role-gating retroactivo (roles/tiers/permissions).
- [ ] Endpoint de consulta del audit log.
- [ ] Endpoint admin-only de cambio de estado de usuario + listado administrativo de usuarios.

Corresponde a las secciones 2-5 de `tasks.md` del change de OpenSpec backend.

## Fase 1 — Frontend: punto de entrada, guard, animación, panel vacío

El "esqueleto" navegable, sin contenido real en los submódulos todavía. **Entregada completa.**

- [x] `store/auth-store.js`: `enterAdminMode`/`exitAdminMode`/`adminModeActive`.
- [x] `role-switch-overlay.jsx` generalizado (tercer destino `admin`, `targetRoute`).
- [x] Fila nueva en dropdown web (`app-web-shell.jsx`) y drawer mobile (`app-mobile-shell.jsx`), gateada por `hasPlatformAdminRole`.
- [x] `components/guards/require-platform-admin.jsx`.
- [x] `app/(tabs)/admin.jsx`: `TabBar` con los 8 tabs (overview + 7 submódulos), cada uno con placeholder ("Próximamente") hasta su propia fase.
- [x] `store/admin-panel-tab-store.js`.

Depende de que el rol `admin` exista y esté otorgado en el ambiente contra el que se pruebe (ver Fase 0: `scripts/seed_admin_role.sql` sin correr todavía) — sin eso, `hasPlatformAdminRole` siempre da `false` y ni el botón de entrada ni la pantalla son alcanzables, lo cual es el comportamiento correcto (no un bug) hasta que se otorgue el rol de verdad.

## Fase 2 — 2FA (TOTP)

**Entregada completa.**

- [x] Backend: tabla `user_totp_secrets` (secreto cifrado), `enroll`/`verify`/`status` self-only, librería `pquerna/otp` (PR #141, `openspec/changes/modulo-administrador-sistema` D9).
- [x] Frontend: `services/totp.js` + `hooks/use-totp.js` (TanStack Query).
- [x] Alta (QR + secreto manual + confirmación) en Mi Perfil — pestaña nueva "Seguridad" en `edit-profile-screen.jsx`, visible solo con rol admin. QR renderizado client-side con `react-native-qrcode-svg` (sobre `react-native-svg`, ya instalado — sin módulo nativo nuevo).
- [x] Verificación interpuesta antes de `enterAdminMode()`: `components/shell/admin-totp-gate-modal.jsx`, montado en `app-web-shell.jsx`/`app-mobile-shell.jsx`, solo si `GET .../totp/status` devuelve `active: true`. Sin 2FA activo, la entrada sigue siendo directa (no es obligatorio, ver spec "Segundo factor para entrar al modo admin").

## Fase 3 — Gestión global de usuarios

Backend ya cubierto en Fase 0 (listado + cambio de estado). Frontend: tabla con filtros (molde `payments-list.jsx`), modal de cambio de estado (`ConfirmDestructiveModal`), modal de otorgar/revocar admin.

## Fase 4 — Accesos y permisos por rol/plan + Precios y alcances de planes

Dos tabs, backend compartido (ya modelado: `tiers`/`tier_permissions`/`permissions`, falta UI y endpoints CRUD con gating). Matriz de permisos + formulario de edición de tier.

## Fase 5 — Supervisión operativa

Backend: `last_seen_at` + ventana, enumeración de canales del Hub, `operational-summary`. Frontend: tiles del panel principal + lista de usuarios activos.

## Fase 6 — Finanzas globales

Backend: DAO sin scope de seller, ambos niveles anidados. Frontend: reuso de `PaymentsDashboard`/`PaymentsMonthlyChart` con hook nuevo.

## Fase 7 — Versionado de ToS + reaceptación bloqueante

Backend: `tos_versions`/`user_tos_acceptances` + endpoints. Frontend: UI de publicación (admin) + pantalla bloqueante en `(tabs)/_layout.jsx` (para TODO usuario, no solo admin).

## Fase 8 — Soporte al usuario

Backend: `support_tickets`/`support_ticket_messages`. Frontend: subtabs + lista + detalle/hilo.

## Orden y criterio de avance

Fases 0 y 1 son bloqueantes para todo lo demás (sin ellas no hay a dónde entrar ni quién autoriza). De ahí en más, 2-8 son independientes entre sí — se pueden reordenar según prioridad sin romper nada. Cada fase: `npm test`/`npm run lint` (frontend) o `go build`/`go vet`/`go test ./...` (backend) en verde antes de PR, draft → ready → esperar CI → el usuario mergea (salvo que pida lo contrario, como ya pasó varias veces en esta sesión).
