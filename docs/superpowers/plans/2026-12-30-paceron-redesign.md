# Rediseño Paceron — plan

**Spec:** [`2026-12-30-paceron-redesign-design.md`](../specs/2026-12-30-paceron-redesign-design.md)

Cada etapa termina con tests, lint, capturas y push.

- [x] **1. Bases.** Tokens, `colors.accent`, reemplazo de clases, `Button`, `IconButton`, pestañas,
  segmentado, `SectionCard`, `StatTile`, campos, selects, modales, avisos, esqueletos y estados.
- [x] **2. Navegación.** Barra lateral ancha y compacta, barra superior y menú en angosto y nativo.
- [ ] **3. Inicio.** Entrenador, corredor y bloque de pendientes: listo. Falta la portada pública y sumar los
  cruces de horario a los pendientes.
- [ ] **4. Equipos.** Listado, búsqueda, alta, edición, corredores, grupos, leaderboard,
  solicitudes, invitaciones y cuota.
- [ ] **5. Competencias.** Nombre (backend listo en `feature/competition-name`), lista y detalle, ranking con intentos, alta en pantalla propia.
- [ ] **6. Catálogo.** Planes, sesiones, ejercicios y sus altas.
- [ ] **7. Calendario y asistencia.** Mes, semana, día, calendario de grupo, registro y QR.
- [ ] **8. Finanzas y perfil.** Cobros, pagos, perfil, edición, activación, tier y ajustes.
- [ ] **9. Rendimiento, historial y comparación.**
- [ ] **10. Sesión.** Previa, en vivo (corredor y entrenador), revisión e intentos de trayectoria.
- [ ] **11. Autenticación, notificaciones, logros y administración.**
- [ ] **12. Cierre.** Barrido de clases y colores viejos, documentación, prueba en dispositivo.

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
