# Módulo de administración del sistema — diseño

## Contexto

Pedido explícito del usuario (2026-12-19): un rol nuevo, "administrador del sistema", con un panel propio de moderación/gestión de plataforma, accesible desde un botón en el desplegable de la esquina superior derecha (y su equivalente en el drawer mobile).

Esto no es un pedido nuevo para el backend — es deuda técnica ya documentada y esperada:

- `paceron-backend/cmd/api/domains/dbs/role.go:7` ya trae en su comentario `"Ejemplo: corredor, entrenador, admin"` — el modelo de roles/tiers/permisos ya fue diseñado pensando en que iba a existir un tercer rol de este tipo.
- `paceron-backend/cmd/api/services/platform_setting_service.go:57-59` tiene un TODO literal: *"cuando exista el rol de sistema admin, validar aquí... por ahora permite cualquier usuario autenticado para no bloquear desarrollo"* — hoy `PUT /platform-settings/marketplace-fee` lo puede cambiar cualquier usuario logueado.
- `paceron-backend/docs/DEUDA_TECNICA_Y_PENDIENTES.md` (sección "Rol admin global (post-MVP)") y `docs/AUTH_MIGRATION.md` (sección 10) documentan que `/roles`, `/tiers`, `/permissions`, `/auth/permissions` y `/platform-settings/marketplace-fee` están sin role-gating, re-auditado explícitamente en `optimizaciones-y-seguridad-api` (2026-10-16) con la nota: **"esperan el módulo admin, no se tapan ad-hoc"**, y la instrucción de que debe ser su propio change de OpenSpec que defina qué puede hacer el admin, cómo se otorga el rol, y un audit trail.
- El código ya tiene un ciclo de vida de cuenta con estados de moderación (`blocked`, `suspended`, ya enforced en login — `auth_service.go:143,229`), pero **ningún camino para que un tercero los dispare**: `PATCH /users/:id/status` es hoy self-only (`user_controller.go:164-171`, 403 explícito si `authUserID != userID`).

Esta spec cubre el diseño completo del lado frontend (este repo) y el contrato que necesita del backend. El change de OpenSpec correspondiente del lado backend (`paceron-backend/openspec/changes/modulo-administrador-sistema/`) es un documento hermano de este, con su propio formato (Proposal/Design/Tasks/Specs) — no se duplica contenido completo acá, solo lo que el frontend necesita consumir.

## Alcance

**Sí:**
- Rol `admin` nuevo, otorgado con el mismo mecanismo ya existente de `user_roles` (igual que corredor/entrenador) — sin modelo paralelo.
- Punto de entrada condicional en el dropdown web y el drawer mobile.
- Animación de entrada/salida reusando `RoleSwitchOverlay`, generalizado a un tercer destino.
- Guard de acceso nuevo (`RequirePlatformAdmin`), ruta nueva fuera de `routes/catalog.js` (mismo criterio que el dashboard de rendimiento).
- Panel principal con navegación interna por tabs (mismo patrón que `team-detail-screen.jsx`), 7 submódulos + overview:
  1. Gestión global de usuarios
  2. Accesos y permisos por rol/plan
  3. Precios y alcances de planes
  4. Supervisión operativa (usuarios conectados ahora + métricas)
  5. Versionado de Términos y Condiciones
  6. Gestión de soporte al usuario
  7. Finanzas globales
- Las 4 convenciones de estilo que el usuario fijó como criterio de aceptación (ver sección dedicada).
- Segundo factor (TOTP) para entrar al modo admin — ver sección dedicada.
- Reaceptación bloqueante de ToS para todo usuario cuando se publica una versión nueva — ver sección "Versionado de Términos y Condiciones".

**No (fuera de esta spec):**
- Implementación — esto es solo el diseño. Plan e implementación son un paso posterior (spec → plan → código, por el tamaño del cambio).
- El change de OpenSpec del backend en sí (documento hermano, ver arriba).
- Un sistema de presencia en tiempo real vía WebSocket para "usuarios conectados ahora" — se propone la alternativa más simple (`last_seen_at` con ventana), ver sección de Supervisión operativa. Full WS presence queda como posible iteración futura.
- Export CSV/PDF masivo en Finanzas globales o Gestión de usuarios (no hay precedente en el repo — ni siquiera el dashboard de pagos del entrenador lo tiene, solo comprobante individual).

## Contrato de backend requerido (resumen)

Detalle completo en el change de OpenSpec del backend. Tabla de lo que el frontend necesita consumir:

| Endpoint | Método | Uso |
|---|---|---|
| `POST /users/{id}/admin-role` (o vía `user_roles` genérico) | POST | Otorgar el rol `admin` a un usuario — igual mecanismo que `assignRole` de entrenador |
| `GET /admin/users` | GET | Listado paginado con filtros (estado, rol, texto libre), para Gestión global de usuarios — `/users/search` actual es insuficiente (máx 5 resultados, sin status/roles/fecha de alta) |
| `PATCH /admin/users/{id}/status` | PATCH | Cambiar estado de CUALQUIER usuario (`active`/`blocked`/`suspended`/etc.) — el endpoint self-only actual no sirve para esto |
| `GET/PUT /admin/roles`, `/admin/tiers`, `/admin/tiers/{id}/permissions` | GET/PUT | CRUD sobre lo que ya existe (`roles`, `tiers`, `tier_permissions`, `permissions`) pero hoy sin UI ni role-gating |
| `GET /admin/online-users` | GET | Usuarios con `last_seen_at` dentro de una ventana configurable (ver Supervisión operativa) |
| `GET /admin/operational-summary` | GET | Métricas agregadas para el panel principal y Supervisión operativa (ver esa sección) |
| `GET/POST /admin/tos-versions`, `GET /admin/tos-versions/{id}/acceptance-stats` | GET/POST | Versionado de ToS — dominio 100% nuevo |
| `GET/POST/PATCH /admin/support-tickets`, `/admin/support-tickets/{id}/messages` | GET/POST/PATCH | Soporte al usuario — dominio 100% nuevo |
| `GET /admin/finance/summary`, `/admin/finance/by-trainer` | GET | Finanzas globales, con `byTrainer[].teams[]` anidado (ambos niveles) — requiere un DAO nuevo en backend sin el `WHERE seller_user_id = ?` hardcodeado (ver `payment_history_dao.go:161-173`), pero reusa la lógica de agregación/neto ya existente en `payment_history_service.go` |
| `POST /users/{id}/totp/enroll`, `POST /users/{id}/totp/verify`, `GET /users/{id}/totp/status` | POST/GET | Alta, verificación y estado de 2FA (TOTP) — secreto cifrado server-side (mismo criterio que `infrastructure/crypto`, ya usado para otros secretos). `status` no estaba en el diseño original; se agregó al implementar el backend (2026-12-19) porque el frontend necesita saber si ya hay un secreto activo para decidir alta vs. verificación, sin depender de intentar un `verify` a ciegas. |
| `GET /tos-versions/current`, `POST /tos-versions/{id}/accept` | GET/POST | Para TODO usuario (no admin-only): resolver si debe ver la pantalla bloqueante de reaceptación, y aceptar |
| Toda mutación de arriba | — | Debe quedar en un audit trail persistente (tabla nueva, no existe hoy — ver "Seguridad y auditoría") — excepto la aceptación de ToS por un usuario común, que no es una acción administrativa |

## Diseño

### Rol de administrador y cómo se otorga

Se reusa el modelo existente **sin tablas nuevas para esto**: una fila nueva en `roles` (`name = 'admin'`), asignada a un usuario vía `user_roles` — el mismo mecanismo que ya activa entrenador. Esto significa:

- El rol se otorga/revoca desde el propio submódulo de "Gestión global de usuarios" (una acción más sobre un usuario, como cambiar su estado), **nunca** por un script manual o acceso directo a la base — así el audit trail lo captura igual que cualquier otra acción administrativa.
- A diferencia de corredor/entrenador, `admin` **no es parte del toggle `activeRole`** (`store/auth-store.js`). Un usuario puede ser corredor y admin a la vez, o entrenador y admin a la vez — el modo admin es una capa que se entra/sale, no un tercer valor de un switch binario.
- Selector derivado, mismo patrón que `isTrainer` en `payments-screen.jsx:58`: `hasPlatformAdminRole = roles.some(r => r.name === 'admin')`, calculado donde ya se resuelve el roster de roles (`usePermissions`/`useUser`).

### Punto de entrada

**Web** — nueva fila en `DropdownMenu` (`components/shell/app-web-shell.jsx`), gateada por `hasPlatformAdminRole`. Mismo molde exacto que la fila de "Ver perfil"/"Ajustes" (línea 69-89 de ese archivo): `Pressable` + `MaterialCommunityIcons` + `Text`, con su propio divisor arriba y abajo. Ubicación: **inmediatamente después** de la fila de `RoleSwitchToggle` (antes del divisor de tema) — es una acción de la misma categoría (cambia el "modo" en el que se ve la app), no una acción de cuenta como perfil/ajustes/logout.

```
nativeID="web-shell-dropdown-admin-link"
icon="shield-crown-outline"
label="Administración"
onPress={() => { enterAdminMode(); onClose(); }}
```

**Mobile** — nueva fila en `NavigationDrawer` (`components/shell/app-mobile-shell.jsx`), **no** dentro de `routes.map` (eso son las rutas del catálogo con su propio gate runner/trainer — ver "Guard de acceso"). Se inserta justo debajo de la fila de `RoleSwitchToggle` (línea ~177), mismo esqueleto que la fila de perfil: `nativeID="mobile-drawer-admin-row"`, usa `goTo(href)` para heredar el cierre del drawer y el guard de back físico ya existentes.

Las dos filas son **opcionales**: si `!hasPlatformAdminRole`, no se renderiza nada (ni siquiera deshabilitado) — mismo criterio que la fila de logros, que solo aparece con `activeRole === 'runner'`.

### Animación de entrada/salida

Se reusa `components/shell/role-switch-overlay.jsx` tal cual, generalizado:

- `COLOR_BY_ROLE`/`ICON_BY_ROLE` (líneas 7-8) suman una tercera clave: `admin: { color: '#4f46e5', icon: 'shield-crown-outline' }` (índigo, distinto del verde de corredor y el ámbar de entrenador — comunica "modo distinto", no una variante de los otros dos. Sujeto a ajuste de paleta en la revisión).
- `store/auth-store.js` suma dos acciones nuevas, **sin tocar `switchRole`/`activeRole`**:
  - `enterAdminMode()`: `set({ adminModeActive: true, roleSwitchAnimating: { from: activeRole, to: 'admin' } })`, navega a `/admin`.
  - `exitAdminMode()`: `set({ adminModeActive: false, roleSwitchAnimating: { from: 'admin', to: activeRole } })`, navega a `/`.
- `RoleSwitchOverlay` (línea 46) hoy navega siempre a `/` cuando el pathname actual no está en `SHARED_ROLE_SCREENS`. Para la entrada a admin necesita navegar a `/admin`, no a `/` — se extiende `roleSwitchAnimating` con un campo opcional `targetRoute` (default `/`), y la línea 46 pasa a `router.replace(content.targetRoute ?? '/')`. `enterAdminMode()` setea `targetRoute: '/admin'`.
- El resto de la animación (fade + cross-fade de color/ícono, ~1s total, `FADE_MS`/`TOTAL_MS` sin cambios) se comporta exactamente igual — es el mismo componente, no uno nuevo.

### Guard de acceso

Nuevo `components/guards/require-platform-admin.jsx`, mismo molde que `components/guards/require-role.jsx` (25 líneas: lee `hydrated` primero para no redirigir en falso durante la carga, `<Redirect>` de expo-router si no cumple) pero el predicado es `hasPlatformAdminRole` (roster de roles), no `activeRole === role`. Envuelve la pantalla `/admin` entera.

### Navegación interna

Un solo archivo de ruta, `app/(tabs)/admin.jsx` — mismo nivel que `settings.jsx`/`notifications.jsx` (ambos archivos planos dentro de `(tabs)/`, no un directorio). **No se agrega a `routes/catalog.js`**: mismo criterio ya establecido para el dashboard de rendimiento (confirmado: no aparece en `navigationRoutes`, se llega por botón dedicado, no por el loop `getRoutesByRole`). Se llega únicamente por `enterAdminMode()`.

Dentro, el mismo patrón que `team-detail-screen.jsx`:
- Array `TABS` con `{id, label, icon}`, uno por submódulo (overview + 7).
- `<TabBar>` compartido (`components/shared/tab-bar.jsx`), variant `default`.
- Montaje perezoso y persistente por `display:none` (no unmount) — cada submódulo conserva sus filtros/scroll al cambiar de tab.
- Store Zustand propio sin persist, `store/admin-panel-tab-store.js`, mismo molde que `team-detail-tab-store.js` (recuerda la tab activa durante la sesión, no entre cold-starts).
- Botón de salida explícito dentro del panel (no solo "atrás" del sistema): llama a `exitAdminMode()`.

### Panel principal (overview)

Tab por defecto al entrar. KPIs de salud de plataforma en tiles (mismo componente `components/shared/stat-tile.jsx` ya usado en pagos/equipo), con atajos a cada submódulo. Candidatos concretos (ajustables en la revisión, ninguno es obligatorio):
- Usuarios activos ahora (ventana de Supervisión operativa).
- Altas de usuario hoy / esta semana.
- Sesiones de entrenamiento en vivo activas ahora mismo (cuenta de canales `session:*` del Hub de realtime existente — dato que YA se puede obtener sin tabla nueva, `Hub.Count` por canal, pero hoy no hay forma de enumerar "todos los canales activos"; requiere una pequeña extensión del Hub para listarlos, no solo contarlos — anotar en el change de backend).
- Tickets de soporte abiertos.
- Cobrado este mes (plataforma completa) con variación vs. mes anterior — mismo criterio que los tiles de "Cobros" del entrenador.

### Gestión global de usuarios

Tabla real con columnas (no cards) — molde de `components/profile/payments-list.jsx` + `payment-row.jsx` (columnas `COLUMNS`/`COLUMNS_NARROW`, igual mecanismo responsive que ya existe para Cobros/Pagos), con filtros arriba estilo `team-search-screen.jsx` (línea 219-232: buscador de texto libre + `ResponsiveSelectField` para rol/estado, no solo selects sin buscador como en `payments-filters.jsx`).

Columnas propuestas: nombre + email, rol(es) asignado(s), estado de cuenta, fecha de alta, acciones. Acciones por fila (menú o iconos, igual criterio de espaciado que el resto de la tabla — ver convenciones de estilo):
- Ver detalle (modal o sub-vista con perfil completo, equipos, roles, historial de pagos resumido).
- Cambiar estado (`active`/`blocked`/`suspended`) — modal de confirmación destructiva reusando `components/shared/confirm-destructive-modal.jsx` (el componente ya consolidado — **no** copiar el patrón viejo de `expel-runner-modal.jsx`, que es deuda técnica reconocida y no debe tener un nuevo imitador).
- Otorgar/revocar rol `admin` — mismo modal de confirmación, con copy que deje explícito que es una acción de alto impacto.

**Implementado 2026-12-19 (PR backend #142), con dos ajustes sobre lo de arriba:**
- **"Cambiar estado" no pudo reusar `ConfirmDestructiveModal` tal cual** — esa acción necesita elegir ENTRE 5 estados posibles (`active`/`inactive`/`pause`/`blocked`/`suspended`), y `ConfirmDestructiveModal` no tiene dónde meter un input/select (es título + descripción + confirmar, sin children). Se armó `components/admin/change-user-status-modal.jsx`: mismo shell visual, con un `ResponsiveSelectField` adentro para elegir el estado nuevo antes de confirmar. "Otorgar/revocar admin" sí reusa `ConfirmDestructiveModal` directo, como estaba pensado (ahí no hay nada que elegir).
- **"Ver detalle" quedó acotado a los campos que ya trae el listado** (nombre, email, estado, roles, fecha de alta) — equipos + historial de pagos resumido necesitan agregación/endpoints nuevos que no existen todavía. Queda como incremento futuro, no bloqueante.

### Accesos y permisos por rol/plan

CRUD sobre lo que el backend ya modela (`roles`, `tiers`, `tier_permissions`, `permissions`) pero sin UI hoy. Vista de matriz: filas = permisos, columnas = tiers (agrupados por rol), celda = toggle asignado/no asignado — `tier_permission_service.go` ya blinda el tier base de corredor contra permisos (líneas 45-73), el frontend debe reflejar esa celda como deshabilitada, no solo confiar en que el backend la rechace.

**Implementado 2026-12-19, con un recorte de alcance:** "CRUD" acá terminó siendo solo las ASIGNACIONES (tier_permissions) — ninguna de las dos pantallas de Fase 4 ofrece crear roles/tiers/permisos nuevos desde cero. Un permiso o rol nuevo sin código en ningún lado que lo verifique no hace nada funcional, así que no había valor real en exponer ese CRUD completo todavía; se puede sumar más adelante si hace falta. La protección del tier `corredor` se refleja a nivel de COLUMNA entera (no celda por celda): `protectedRoleName` en el backend bloquea CUALQUIER tier de ese rol, no solo el base, así que `utils/protected-tier.js#isProtectedTierRole` deshabilita todas las columnas de ese rol en la matriz. La matriz en sí (`components/admin/access-permissions-tab.jsx`) simula el agrupamiento "columnas por rol" con `flex` (ancho de la celda de grupo = cantidad de tiers de ese rol) porque React Native no tiene equivalente a `colspan` de HTML.

### Precios y alcances de planes

Submódulo separado (a pedido explícito), aunque comparte entidad (`tiers`) con el anterior — edición de `TierAmount`/`PaymentRequired`/`Description`/`Hierarchy` por tier. Formulario estándar (`InputField`/`ResponsiveSelectField` de `forms/fields.jsx`), con el mismo guard de cambios sin guardar (`useFormDirty`/`useUnsavedChangesGuard`) que el resto de los forms de edición del repo.

**Implementado 2026-12-19, con dos desvíos sobre lo de arriba:**
- **`Hierarchy` quedó de solo lectura, no editable.** `UpdateTierRequest` del backend (`cmd/api/domains/tier/tier_request.go`) nunca lo aceptó — solo `name`/`description`/`payment_required`/`tier_amount` son parte del update parcial. Mandar `hierarchy` en el PUT no haría nada (Gin lo ignora, no está bindeado en el struct). Cambiar el orden jerárquico de un tier necesitaría una capacidad de backend nueva.
- **Sin `useFormDirty`/`useUnsavedChangesGuard`.** Ese guard depende de `usePreventRemove` de React Navigation, pensado para interceptar NAVEGACIÓN de ruta (back, gesto, header back) — acá no hay navegación de ruta involucrada (es un modal sobre un tab interno de `/admin`, `activeTab` es estado local de Zustand, no una ruta), así que el mecanismo no aplica. El modal de edición (`edit-tier-modal.jsx`) resetea su estado local al abrir/cambiar de tier en vez de perseguir "cambios sin guardar" con ese hook.

### Supervisión operativa

**Decisión de diseño**: no se propone presencia en tiempo real vía WebSocket para la v1 — la infraestructura de `realtime/hub.go` es por canal (una sesión de entrenamiento puntual), no un registro global de usuarios conectados, y extenderla a eso es un cambio de arquitectura mayor al alcance de este módulo. En cambio: columna nueva `users.last_seen_at`, actualizada en cada request autenticado (o con throttle, ej. máximo una vez por minuto por usuario, para no agregar una escritura en cada request) — "conectado ahora" = `last_seen_at` dentro de los últimos N minutos (configurable, candidato: 5). Es el patrón estándar para esto sin construir presencia real, y sirve igual para la pregunta real del usuario ("qué usuarios están usando la app ahora").

Pantalla: lista de usuarios con `last_seen_at` reciente (reusa la tabla de Gestión global de usuarios con un filtro adicional), más la fila de sesiones en vivo activas (del Hub existente, con la extensión de enumeración mencionada en Panel principal). "Otros datos de interés" quedan abiertos a decidir en la revisión — candidatos: distribución web/mobile de quién está conectado, errores recientes (no hay tracking de errores hoy, sería building-block nuevo si se quiere esto).

### Versionado de Términos y Condiciones

Dominio 100% nuevo (confirmado: hoy el ToS vive solo como `data/legal/terms-and-conditions.md` estático, sin ningún tracking server-side). Pantalla: lista de versiones publicadas (fecha, resumen de cambios, cantidad de usuarios que aceptaron esa versión vs. el total), botón "Publicar nueva versión" con editor (reusa `components/legal/markdown-view.jsx` para la vista previa, mismo subset de markdown ya soportado). Publicar una versión nueva es una acción administrativa con audit trail.

**Reaceptación: bloqueante (confirmado con el usuario, 2026-12-19).** Punto de inserción: `app/(tabs)/_layout.jsx`, que ya es el límite real entre landing pública (sin `userId`) y contenido autenticado (líneas 13-35 actuales: `if (!hydrated) return <AppLoadingScreen />` seguido de la rama `pathname === '/' && !userId`). Se agrega una tercera rama, evaluada después de esas dos (con sesión ya hidratada): si `userId` existe y la versión de ToS aceptada por el usuario no es la última publicada, se renderiza una vista de pantalla completa de "Aceptar Términos y Condiciones" en vez de `<Slot/>` — ningún shell (`AppWebShell`/`AppMobileShell`), ninguna forma de salir sin aceptar (no es un `Modal` con backdrop, es una pantalla propia, para no sugerir siquiera que tiene un cierre). Contenido: el texto vía `components/legal/markdown-view.jsx` (mismo subset ya soportado) + botón "Aceptar" (dispara el endpoint de aceptación del backend, invalida el query de sesión/usuario, y recién ahí se desbloquea `<Slot/>`). No hay botón de "Rechazar" ni de logout dentro de esta pantalla — si el usuario no quiere aceptar, cierra la app (igual criterio que cualquier ToS bloqueante de cualquier app).

### Gestión de soporte al usuario

El módulo "grande" explícitamente pedido. Dominio 100% nuevo (sin precedente de sistema de tickets en el repo — lo más parecido conceptualmente son `invitation`/`joinrequest`, que son flujos de negocio distintos, no soporte).

Estructura propuesta para v1 (ajustable en la revisión, evitando comprometerse de más en una primera iteración):
- Subtabs internas (`TabBar` variant `compact`, mismo patrón que las subtabs de `CompetitionsTab`): Abiertos / En curso / Resueltos.
- Lista de tickets (tabla, mismo molde que Gestión de usuarios): usuario, asunto, estado, fecha de creación, admin asignado.
- Vista de detalle: hilo de mensajes (usuario ↔ admin), cambio de estado, asignación a un admin.
- **Fuera de v1** (anotar como "fuera de alcance" explícito, no implícito): prioridades, SLA/tiempos de respuesta, respuestas predefinidas/canned responses, adjuntos de archivos. Se agregan si se confirma que hacen falta después de ver el volumen real de uso.

### Finanzas globales

Reusa los componentes de presentación del dashboard de pagos del entrenador **tal cual** (`PaymentsDashboard`/`PaymentsMonthlyChart`/`PaymentsDueCard` de `components/profile/`) — son agnósticos del scope, solo el hook de datos está atado a "mis cobros de entrenador" (`useReceivedPaymentsSummary`). Se agrega un hook nuevo, misma forma de respuesta (`monthly`, `byTeam`→`byTrainer`, `dueThisMonth`, `overdue`, `pendingPeriods`, `rejectedPeriods`), consumiendo el endpoint global nuevo del backend. El backend necesita un DAO nuevo sin el `WHERE seller_user_id = ?` hardcodeado (`payment_history_dao.go:161-173`) — la lógica de agregación por mes/equipo y cálculo de neto en `payment_history_service.go` se reusa sin reescribir.

**Agrupación: ambos niveles (confirmado con el usuario, 2026-12-19).** "Cobros por equipo" se extiende a dos niveles — entrenador como fila principal (igual molde visual que hoy, barra horizontal de progreso), expandible para ver sus equipos individuales debajo (mismo patrón de expansión que `ChartGridItem`/`chart-grid.jsx` del dashboard de rendimiento: colapsado por default, expande sin desmontar el resto). El backend expone ambos niveles en la misma respuesta (`byTrainer: [{ trainerId, trainerName, amount, teams: [{teamId, teamName, amount}] }]`) para no pedir dos requests separados.

### Convenciones de estilo obligatorias

Las 4 reglas que el usuario fijó como criterio de aceptación — se listan acá como checklist explícito para la fase de implementación/review, no son negociables:

1. **Cero overflow de texto en cualquier componente.** Todo `Text` con contenido potencialmente largo (nombre de usuario, asunto de ticket, descripción de plan) lleva `numberOfLines` + `ellipsizeMode` donde corresponda, o `flex-shrink`/`min-w-0` en contenedores flex — mismo criterio ya usado en `labelSubtext` de `InputField` (CLAUDE.md, sección Forms: "un label más largo que otro partiría en dos líneas... con la línea siempre reservada, los boxes quedan a la misma altura").
2. **Todo centrado o alineado a la izquierda, con espaciado consistente.** No hay alineación a la derecha salvo casos ya establecidos (ej. un monto en una tabla, que por convención tabular SÍ va a la derecha — pero eso es "según corresponda", no una excepción inventada). El espaciado entre elementos de un mismo tipo (filas de una lista, tiles de un dashboard, botones de una barra de acciones) usa la MISMA clase de gap/padding en todos los casos — no valores ad-hoc por sección.
3. **Botones contiguos del mismo componente DEBEN tener el mismo tamaño.** Ej.: si el panel principal tiene una fila de botones de acceso rápido a submódulos, todos miden lo mismo (ancho y alto), sin importar el largo de su label — mismo criterio que ya aplica el "renglón siempre reservado" de los labels (arriba) pero para tamaño de botón en vez de altura de campo. Un grupo de pestañas, de la misma manera, nunca tiene una pestaña visualmente más alta/ancha que sus vecinas por tener un label más corto.
4. **Animación de entrada al módulo = la de cambio de rol; animaciones internas consistentes con el resto de la app.** Ver sección de animación arriba para la entrada. Para las transiciones internas (abrir un modal, cambiar de tab, aparecer un error), usar el lenguaje ya establecido del repo: `LinearTransition`/`FadeIn`/`FadeOut` de reanimated con estilo en `style`/no en `className` del `Animated.View` (bug documentado, ver `auth-field.jsx` como ejemplo correcto), `PageReveal`/`Reveal` para la entrada de pantallas completas (igual que `payments-screen.jsx`/`team-search-screen.jsx`), respetando `useReducedMotion` en todas.

### Seguridad y auditoría

Toda mutación administrativa (cambiar estado de usuario, otorgar/revocar rol admin, editar tier/permiso, publicar ToS, cambiar estado de ticket) debe quedar registrada en un audit trail persistente del lado backend (tabla nueva — hoy no existe ninguna, el único precedente es el campo suelto `platform_settings.updated_by`). El frontend no implementa lógica de auditoría — solo debe mandar en cada request lo necesario para que el backend pueda registrar "quién hizo qué" (el JWT ya resuelve el actor, no hace falta mandarlo aparte).

### Segundo factor para entrar al modo admin (2FA)

**Decisión (confirmada con el usuario, 2026-12-19): sí, con la menor fricción posible, y si se usa algo externo tiene que integrarse sin romper el estilo de la app** — nada de pantallas de un proveedor con su propia marca/diseño.

**Recomendación: TOTP (RFC 6238, Google Authenticator/Authy/1Password/etc.), no un proveedor hosteado.** Es la opción que mejor cumple la condición del usuario porque **no hay ningún proveedor externo que mostrar**: el secreto se genera y valida en nuestro propio backend (librería estándar, ej. `pquerna/otp` en Go), y las dos únicas pantallas (alta y verificación) son 100% nuestras, con los componentes de siempre (`InputField`, `SectionCard`, etc.) — cero riesgo de un redirect/WebView con la marca de otro (el mismo problema ya documentado con el OAuth de Mercado Pago: *"MP lo deprecó... recomienda Custom Tabs/Safari View Controller"* — cualquier MFA-as-a-service hosteado (Auth0 Guard, Duo, Twilio Verify) choca con el mismo tipo de problema). Después del alta (una vez, escanear un QR), verificar es un código de 6 dígitos — fricción mínima, igual de rápido que cualquier 2FA de verdad.

- **Alta**: desde el perfil del usuario con rol admin (no desde el modo admin en sí, para no depender de estar ya adentro) — "Activar verificación en dos pasos", muestra QR + secreto en texto (para apps que no escanean) + campo de confirmación (un código válido antes de activarlo, para no dejar al usuario con un 2FA roto).
- **Verificación**: al presionar "Administración" en el dropdown/drawer (antes de `enterAdminMode()`), si el usuario tiene 2FA activo, se interpone una pantalla/modal de un solo campo (6 dígitos, mismo patrón de `OtpInput`/validación que ya usa `reset-password-screen.jsx` — `utils/otp-validators.js#validateOtpCode`, reusado tal cual aunque acá el código lo genera el dispositivo del usuario, no un mail) — recién si el código es válido se dispara la animación y la navegación a `/admin`.
- **Alternativa sin 2FA nuevo, para el primer admin antes de que exista la pantalla de alta**: reusar el mecanismo de OTP por mail YA construido para recuperación de contraseña (`services/password.js`, `utils/otp-validators.js`, 6 dígitos, vence a los 10 minutos) como *fallback* si el usuario no tiene TOTP configurado — mismo nivel de fricción que "iniciar sesión de nuevo", cero infraestructura nueva de frontend (la pantalla de `reset-password-screen.jsx` ya es el molde exacto), y sigue sin depender de ningún proveedor externo. Queda como la opción B si TOTP se posterga por alcance/tiempo de la implementación.
- El backend necesita guardar el secreto TOTP por usuario (columna/tabla nueva, cifrada igual que otros secretos del repo — ver `infrastructure/crypto` ya usado para otros campos sensibles) y un endpoint de verificación — se agrega al change de OpenSpec del backend.

**Actualización 2026-12-19, tras implementar y probar en el preview — el 2FA pasó de opcional a OBLIGATORIO en el primer ingreso, pedido explícito del usuario.** El diseño de arriba (alta opcional desde Mi Perfil, verificación solo si ya estaba activo) se implementó y se probó tal cual, pero el usuario pidió el cambio apenas lo vio funcionando: "el primer setup siempre debería pasar cuando tratás de entrar por primera vez el módulo de administración, y no debería dejarte entrar hasta que no lo configures por primera vez". Comportamiento final:
- Mi Perfil ("Seguridad") ya **no ofrece alta desde cero** — solo muestra el estado y, si ya está activo, "Reconfigurar" (vuelve a generar un secreto y repite el mismo flujo de alta).
- El gate de entrada al modo admin (`components/shell/admin-totp-gate-modal.jsx`) se abre SIEMPRE al presionar "Administración". Si el usuario no tiene 2FA activo, el modal exige el alta (QR + secreto + confirmación) ahí mismo, y no hay forma de entrar al modo admin sin completarla. Con 2FA ya activo, pide solo el código, como el diseño original.
- La UI de alta (QR + secreto manual + `OtpInput` + confirmar) se extrajo a `components/shared/totp-enrollment-form.jsx`, compartida entre "Reconfigurar" (Mi Perfil) y el alta de primera vez (el gate) — mismo componente, dos callers.
- La "Alternativa sin 2FA nuevo" (fallback por mail) de más arriba queda sin usar: con el alta obligatoria en el propio gate, nunca hace falta un camino alternativo para "el primer admin antes de que exista la pantalla de alta" — la pantalla de alta siempre está disponible, es parte del gate mismo.

## Fuera de alcance

- Implementación de código (spec → plan → implementación, pasos separados).
- El change de OpenSpec del backend en sí (documento hermano).
- Presencia en tiempo real vía WebSocket (se usa `last_seen_at` con ventana en su lugar).
- Prioridades/SLA/respuestas predefinidas en soporte (v1 queda simple: abierto/en curso/resuelto + hilo de mensajes).
- Export CSV/PDF masivo en cualquier submódulo nuevo.

## Decisiones confirmadas con el usuario (2026-12-19)

Todas las preguntas abiertas de la primera versión de esta spec quedaron resueltas:

1. **Nombre**: "Administración" / rol `admin` — confirmado.
2. **Color/ícono de la animación**: índigo `#4f46e5` + `shield-crown-outline` — confirmado.
3. **2FA**: sí, con la menor fricción posible, sin ningún proveedor externo con marca propia visible — ver sección "Segundo factor para entrar al modo admin (2FA)".
4. **Finanzas globales**: ambos niveles (entrenador expandible a sus equipos) — ver sección "Finanzas globales".
5. **Reaceptación de ToS**: bloqueante — ver sección "Versionado de Términos y Condiciones".
6. **Métricas de Supervisión operativa/panel principal**: las propuestas de esta spec quedan como punto de partida, ajustables una vez armado.
7. **Auto-otorgamiento del rol admin**: NO permitido — un admin no puede otorgarse/revocarse el rol a sí mismo (ya reflejado en el change de OpenSpec del backend, D1 y Requirement "Rol de administrador de plataforma").

## Verificación

- `npm test`/`npm run lint` en verde antes de cualquier PR de implementación.
- Las 4 convenciones de estilo (ver sección dedicada) se verifican manualmente en preview — no tienen enforcement automático posible (son criterios visuales/de consistencia, no reglas de ESLint).
- Guard de acceso probado: un usuario sin rol `admin` que llega a `/admin` por URL directa es redirigido, igual que `RequireRole` hoy.
- Animación de entrada/salida probada en preview web (el timing real de reanimated no se puede verificar con eventos sintéticos, mismo límite ya documentado en CLAUDE.md para el resto de las animaciones del repo — confirmación final en dispositivo/browser real).
