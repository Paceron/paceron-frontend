# Rediseño Paceron — plan

**Spec:** [`2026-12-30-paceron-redesign-design.md`](../specs/2026-12-30-paceron-redesign-design.md)

Cada etapa termina con tests, lint, capturas y push.

- [x] **1. Bases.** Tokens, `colors.accent`, reemplazo de clases, `Button`, `IconButton`, pestañas,
  segmentado, `SectionCard`, `FigureStrip`, campos, selects, modales, avisos, esqueletos y estados.
- [x] **2. Navegación.** Barra lateral ancha y compacta, barra superior y menú en angosto y nativo.
- [x] **3. Inicio.** Entrenador, corredor, pendientes separados por tipo (pagar, cobrar, responder, horarios que se pisan) y portada pública.
- [x] **4. Equipos.** Listado, búsqueda, alta, edición, corredores, grupos, leaderboard,
  solicitudes, invitaciones y cuota.
- [x] **5. Competencias.** Nombre (backend listo en `feature/competition-name`), lista y detalle, ranking con intentos, alta en pantalla propia.
- [x] **6. Catálogo.** Planes, sesiones, ejercicios y sus altas.
- [x] **7. Calendario y asistencia.** Mes, semana, día, calendario de grupo, registro y QR.
- [x] **8. Finanzas y perfil.** Cobros, pagos, perfil, edición, activación, tier y ajustes.
- [x] **9. Rendimiento, historial y comparación.**
- [x] **10. Sesión.** Previa, en vivo (corredor y entrenador), revisión e intentos de trayectoria.
- [x] **11. Autenticación, notificaciones, logros y administración.**
- [ ] **12. Cierre.** Barrido y documentación: listo. Falta la prueba en dispositivo: sesión en vivo (deslizar para pausar y finalizar, mantener para cancelar), arrastre de ejercicios en el alta de sesión, mapas y pago.

## Inventario

| Etapa | Rutas |
|---|---|
| 3 | `/` |
| 4 | `/teams`, `/teams/search`, `/teams/create`, `/teams/:id`, `/teams/:id/edit`, `/teams/:id/invite`, `/teams/:id/subscription`, `/teams/:id/groups/:id/edit`, `/invitations` |
| 5 | `/teams/:id?tab=competencias`, alta nueva |
| 6 | `/training-plans` y sus altas, detalle y edición |
| 7 | `/calendar`, `/administered-calendar`, `/teams/:id/groups/:id/calendar`, su día, `/attendance`, `/attendance/register` |
| 8 | `/profile`, `/profile/edit`, `/profile/payments`, `/profile/tier-upgrade`, `/profile/activate-trainer`, `/settings`, `/checkout`, `/mp-connect/callback` |
| 9 | `/teams/:id/dashboard`, `/training-comparison`, su detalle |
| 10 | `/training-session*`, `/trainer-session-*`, `/route-attempt-*` |
| 11 | `/login`, `/register`, `/forgot-password`, `/reset-password`, `/notifications`, `/achievements`, `/admin`, no encontrada |
