# Plan: Módulo de administración del sistema

Spec: `docs/superpowers/specs/2026-12-19-system-admin-module-design.md` (frontend) + `paceron-backend/openspec/changes/modulo-administrador-sistema/` (backend).

Por el tamaño, se parte en fases — cada una es su propia rama + PR por repo, mergeable y testeable de forma independiente, igual que el resto del trabajo de este repo (nunca una PR gigante de todo el módulo junto).

**Estado (2026-12-25):** Fase 0 (parcial), Fase 1, Fase 2, Fase 3, Fase 4, Fase 5 y Fase 6 entregadas. Ver el detalle preciso de qué quedó hecho vs. pendiente en `tasks.md` del change de OpenSpec backend (de Fase 0 solo sigue faltando el endpoint de consulta del audit log — el role-gating retroactivo, que originalmente estaba acá, se entregó como parte de Fase 4; la moderación de cuentas de terceros se entregó como parte de Fase 3). Quedan Fase 7 (ToS) y Fase 8 (Soporte), independientes entre sí.

## Fase 0 — Backend: rol, autorización, auditoría (fundación)

Sin esto, nada del resto tiene a quién autorizar ni dónde registrar acciones.

- [x] Seed del rol `admin` (script escrito, sin correr todavía contra ninguna base) + `IsPlatformAdmin`.
- [x] Tabla `admin_audit_log` + wiring.
- [x] Endpoint otorgar/revocar rol admin (sin auto-otorgamiento).
- [x] Cerrar el TODO de `platform_setting_service.go`.
- [x] Role-gating retroactivo (roles/tiers/permissions) — entregado junto con Fase 4 (`RequireAdminRole`, middleware nuevo, no en la PR original de esta fase).
- [ ] Endpoint de consulta del audit log.
- [x] Endpoint admin-only de cambio de estado de usuario + listado administrativo de usuarios — entregado junto con Fase 3 (PR #142), no en la PR original de esta fase.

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
- [x] Mi Perfil ("Seguridad", visible solo con rol admin): muestra el estado del 2FA y, si ya está activo, "Reconfigurar". **No ofrece alta desde cero** — eso pasa obligatoriamente al entrar al modo admin (decisión del usuario 2026-12-19, revierte el diseño original donde el 2FA era opcional).
- [x] `components/shell/admin-totp-gate-modal.jsx` (montado en `app-web-shell.jsx`/`app-mobile-shell.jsx`): se abre SIEMPRE al tocar "Administración". Sin 2FA configurado, exige el alta (QR + secreto + confirmación, `components/shared/totp-enrollment-form.jsx`) ahí mismo antes de dejar entrar; con 2FA activo, solo pide el código. QR renderizado client-side con `react-native-qrcode-svg` (sobre `react-native-svg`, ya instalado — sin módulo nativo nuevo).

## Fase 3 — Gestión global de usuarios

**Entregada completa** (backend PR #142, frontend en la misma rama que esta nota).

- [x] Backend: `GET /admin/users` (paginado, filtros estado/rol/texto libre, roles resueltos en batch) + `PATCH /admin/users/:id/status` (admin-only, paralelo al self-only existente) — sección 5 de `tasks.md`.
- [x] Frontend: `components/admin/admin-users-tab.jsx` (tabla responsive, molde `payments-list.jsx`/`payment-row.jsx`), filtros (texto libre + `ResponsiveSelectField` para estado/rol, molde `team-search-screen.jsx`), paginación simple (anterior/siguiente).
- [x] Acciones por fila: ver detalle (`admin-user-detail-modal.jsx`), cambiar estado (`change-user-status-modal.jsx`, select + confirmar), otorgar/revocar rol admin (reusa `ConfirmDestructiveModal`).
- **Alcance recortado a propósito**: "Ver detalle" muestra solo los campos que ya trae el listado (nombre, email, estado, roles, fecha de alta) — la spec original pedía también equipos + historial de pagos resumido ahí, pero eso necesita endpoints/agregación que no existen todavía. Queda para un incremento futuro, no bloqueante para el resto del módulo.

## Fase 4 — Accesos y permisos por rol/plan + Precios y alcances de planes

**Entregada completa** (backend PR #144, frontend en la misma rama que esta nota).

- [x] Backend: `RequireAdminRole` (middleware nuevo en `app/middleware.go`, no un cambio de firma en los 4 services CRUD existentes) gatea las mutaciones de `/roles`, `/tiers`, `/tiers/:id/permissions` y `/permissions`. Los GET quedan abiertos (pantallas no administrativas resuelven nombres de tier/rol). `GET /auth/permissions` no se toca, es self-service.
- [x] Frontend "Accesos y permisos por rol/plan": `components/admin/access-permissions-tab.jsx` — matriz filas=permisos, columnas=tiers agrupados por rol (simulada con flex, RN no tiene colspan), toggle por celda. Columnas de tiers del rol `corredor` quedan deshabilitadas (`utils/protected-tier.js`, espejo de `protectedRoleName` del backend).
- [x] Frontend "Precios y alcances de planes": `components/admin/plans-pricing-tab.jsx` + `edit-tier-modal.jsx` — lista de tiers agrupados por rol, modal de edición (Name/Description/PaymentRequired/TierAmount).
- **Alcance recortado a propósito (dos puntos):**
  - Ninguna de las dos pantallas permite crear roles/tiers/permisos nuevos desde cero — solo gestionan asignaciones/edición sobre el catálogo YA existente. Un permiso o rol nuevo sin código que lo verifique en ningún lado no haría nada funcional.
  - `Hierarchy` se muestra de solo lectura en el modal de edición de tier — `UpdateTierRequest` del backend (`cmd/api/domains/tier/tier_request.go`) no lo acepta (solo `name`/`description`/`payment_required`/`tier_amount`), a diferencia de lo que decía la spec original. Cambiar el orden jerárquico de un tier necesitaría una capacidad de backend que no existe todavía.

## Fase 5 — Supervisión operativa

**Entregada completa** (backend PR #145, frontend en la misma rama que esta nota).

- [x] Backend: `users.last_seen_at` + `TouchLastSeenMiddleware` (throttle en memoria de proceso, nuevo, sin tocar `AuthMiddleware`), `GET /admin/online-users` (ventana de 5 min, paginado), `GET /admin/operational-summary` (usuarios online, altas hoy/semana en hora argentina, sesiones en vivo vía `Hub.CountChannelsWithPrefix`, extensión nueva del Hub).
- [x] Frontend "Panel principal": `components/admin/admin-overview-tab.jsx` — 4 tiles (`StatTile`, mismo componente para los 4 → tamaño consistente), 2 de ellos navegan a "Supervisión operativa" al tocarlos.
- [x] Frontend "Supervisión operativa": `components/admin/operations-tab.jsx` — lista de usuarios conectados (nombre/email/hace cuánto), paginada, con refetch automático cada 30s (`hooks/use-admin-operations.js`, única query del módulo con `refetchInterval` — el resto no lo necesita, esta sí porque el dato cambia solo).
- **"Tickets abiertos" y "cobrado del mes" quedan fuera del resumen operativo a propósito** (ya documentado en el backend) — dependen de Soporte (Fase 8) y Finanzas globales (Fase 6), que todavía no existen.
- `utils/last-seen.js` (nuevo, no reusa `utils/relative-time.js`): esa función solo distingue a nivel de día ("Hoy" para cualquier cosa de <24hs), inútil acá porque la ventana entera de "conectado ahora" es de 5 minutos — todo se vería "Hoy" sin decir nada. El nuevo formatea en minutos ("Ahora mismo", "Hace 3 minutos").

## Fase 6 — Finanzas globales

**Entregada completa.**

- [x] Backend: `GET /admin/finance/summary` (PR #146) — `AdminFinanceDaoInterface` nuevo sin scope de `seller_user_id`, agregación reusada de `payment_history_service.go` vía funciones puras extraídas (`filterReceivedWindow`/`aggregateReceivedWindow`), `byTrainer[].teams[]` anidado en una sola respuesta.
- [x] `services/admin-finance.js`/`hooks/use-admin-finance.js` (`useGlobalFinanceSummary`) — mismo patrón que `useReceivedPaymentsSummary` (`hooks/use-payment-history.js`): `until` corre la ventana hacia atrás, cacheada aparte.
- [x] `services/normalizers.js#toGlobalFinanceSummaryModel` — misma forma que `toReceivedSummaryModel`, reusando `toAmountBucket`/`toObligationsBlock`/`toPeriodAmounts` tal cual; sin `payers`.
- [x] `PaymentsDashboard` (`components/profile/payments-dashboard.jsx`) ganó un prop opcional `teamsPanel` (override del panel "Cobros por equipo", default `undefined` = comportamiento idéntico al de siempre) para que Finanzas globales pueda swapear ese panel por el desglose de dos niveles, sin duplicar KPIs/gráfico/"por cobrar este mes" ni tocar el comportamiento de `payments-screen.jsx` (que no pasa el prop).
- [x] `components/admin/global-finance-tab.jsx`: `GlobalFinanceTab` (reusa `PaymentsDashboard` tal cual) + `TrainerBreakdown`/`TrainerRow` (desglose de dos niveles, entrenador expandible a sus equipos, `Set` local de expandidos — colapsado por default, expandir uno no afecta a los demás; mismo criterio de `chart-grid.jsx` pero sin su infraestructura de grilla/"maximizar todos", que no aplica acá).
- [x] Wireado en `app/(tabs)/admin.jsx`, reemplazando el `ComingSoonTab` del tab `finance`.

`npm test` (2394/2394) y `npm run lint` en verde tras el cambio.

## Fase 7 — Versionado de ToS + reaceptación bloqueante

Backend: `tos_versions`/`user_tos_acceptances` + endpoints. Frontend: UI de publicación (admin) + pantalla bloqueante en `(tabs)/_layout.jsx` (para TODO usuario, no solo admin).

## Fase 8 — Soporte al usuario

Backend: `support_tickets`/`support_ticket_messages`. Frontend: subtabs + lista + detalle/hilo.

## Orden y criterio de avance

Fases 0 y 1 son bloqueantes para todo lo demás (sin ellas no hay a dónde entrar ni quién autoriza). De ahí en más, 2-8 son independientes entre sí — se pueden reordenar según prioridad sin romper nada. Cada fase: `npm test`/`npm run lint` (frontend) o `go build`/`go vet`/`go test ./...` (backend) en verde antes de PR, draft → ready → esperar CI → el usuario mergea (salvo que pida lo contrario, como ya pasó varias veces en esta sesión).
