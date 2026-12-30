# Cuenta, navegación, Asistente IA y Administración

## 1. Puntajes (Espacio / Jerarquía / Fidelidad / Costo RN)

| Pantalla | Base | Pista | Pulso |
|---|---|---|---|
| Finanzas Cobros (entrenador) | 3/3/4/5 | 4/4/2/3 | 3/4/2/3 |
| Pagos (entrenador y corredor) | 3/3/4/4 | 5/4/3/3 | 3/4/4/3 |
| Perfil entrenador | 3/4/3/5 | 4/2/3/3 | 4/3/3/3 |
| Perfil corredor | 3/4/4/5 | 3/2/2/3 | 4/4/3/3 |

## 2. Ganadoras
- **Cobros: Base.** Es la única que respeta "Monto = neto" sin bruto por fila y reusa la tabla real.
- **Pagos: Pista.** Vencimientos en columna lateral: la lista arranca ~200 px antes en 1280 (alto 883 contra 1018/1035). Hay que arreglarle el padding.
- **Perfil entrenador: Base**, tomando de Pulso la banda de membresía en 3 columnas.
- **Perfil corredor: Base** (Pulso muy cerca).

## 3. Hallazgos

### P1
1. **Bruto y neto mezclados en Perfil** (las tres). La tarjeta dice "Cobrado en noviembre $189.000" y "+$13.000 vs octubre"; Finanzas dice "$179.550" y "+$12.350". Mismo rótulo, dos cifras. Contradice la regla "el panel muestra solo neto" (payments-dashboard.jsx:27-30). La app real tiene el mismo defecto: payments-summary-card.jsx usa `grossAmount` como valor principal. Hay que corregirlo en código, no solo en el mockup.
2. **Pista y Pulso contradicen CLAUDE.md en Cobros**: agregan "bruto $15.000" bajo cada monto (screens-pista-finances.js:123, screens-pulso-finances.js:122). La regla deja el bruto solo en el tooltip del mes.
3. **"Cobros por equipo · jun – nov"** suma $143.700 + $35.850 = $179.550, que es solo noviembre (la ventana suma ~$784 mil). Las tres. En la app real `byTeam` es de la ventana (payments-dashboard.jsx:99-102): el dato de ejemplo engaña sobre qué se está viendo.
4. **Perfil Pista entierra la acción pagable**: "Pagar cuota" queda debajo de Personales, Dirección y Contacto (~1,9 pantallas en 390; ~1350 px en 768). Base la muestra en la primera pantalla.
5. **Cobros en 390 mide ~3,5 pantallas** (2950-3060 px) y la tabla de movimientos arranca cerca de 2300 px. En 1280 arranca ~1270 px. Ninguna lo resuelve (rediseño A).

### P2
- **Pista y Pulso: filas sin padding lateral.** Montos, badges y fechas tocan el borde de la card (Pagos 390; Cobros Pista 768, "FECHA" a 1 px del borde).
- **Cuotas rechazadas o en proceso muestran "— sin neto"** (las tres). CLAUDE.md: el backend calcula siempre el neto (5% de fallback); "—" es un borde excepcional (payment-row.jsx:~129). Como ejemplo principal oculta cuánto se rechazó.
- **Subtítulo "Pagos de noviembre 2026" / "Atletas del Río · noviembre 2026"** sobre una lista que llega a agosto. El historial real no está acotado a un mes.
- **Datos de ejemplo incoherentes**: vence "cuota 8" el 05/12 y el historial ya tiene la #8 aprobada; Perfil dice cuota 9, vence 01/12.
- **Notas de diseño dentro de la UI**: "Cargando esqueleto de 4 filas… Sin resultados…" al pie de Finanzas; "El corredor no tiene suscripciones de tier…" (Pista). No migrarlas.
- **Targets < 44 px** en casi todos los controles (metrics.json: 7/7 en Pagos 390).
- **Perfil Base en 1280 usa 69% del ancho**: buena línea de lectura pero 1757 px de alto. Pista usa 97% y separa etiqueta y valor hasta ~200 px (cuesta leerlos como par).

## 4. Datos inventados o no soportados
- Pista, perfil corredor: tiles "Pagos aprobados 3 en total", "Último pago", "Cuota del equipo", "Membresía al día". El perfil real no consulta nada de eso; "3 en total" contradice "4 de 9 pagos"; con varios equipos "la cuota" no está definida.
- Pulso, corredor: "Último pago 01/11 · $15.000" exige consultar el historial desde Perfil.
- "CORTE 28 NOV 2026", "PERFIL · 01 DIC 2026", "CUENTA · …": kickers sin función en la app.
- Pista, bloque "Cuenta" (Contraseña/Ajustes/Cerrar sesión): no está en el perfil real, pero enlaza a cosas que existen. Aceptable.
- Verificado y correcto: activar entrenador solo exige MP (`canSubmit = mpConnected`, activate-trainer-screen.jsx:29). CLAUDE.md, que pide además alias, está desactualizado.

## 5. Para combinar
Base: tablas, orden del perfil, cabeceras. Pista: columna lateral de vencimientos, "Cuenta" como lista. Pulso: hero de vencimiento con botón a todo el ancho en 390, "Tu mes" y Membresía en 3 columnas.

## 6. Navegación: ¿aguanta IA y Administración?
- **1280: sí.** El asistente es un icono de 40 px (rama IA) y Administración vive en el menú de usuario. Ningún ítem nuevo en la nav.
- **1024-1100: riesgo** (estimación, no captura). Marca + 6 pestañas + campana + robot + pill con nombre y rol supera ~1024; la nav es un ScrollView horizontal sin indicador (app-web-shell.jsx), así que "Finanzas" quedaría oculta sin aviso. Ocultar el nombre del pill bajo 1200 px.
- **768/390 web: Administración es inalcanzable.** app-web-shell-narrow.jsx en develop no tiene fila admin; sí la tienen el shell ancho y el nativo. **P1 real.** La rama IA sí agrega el asistente ahí.
- **390:** acciones rápidas Ajustes | Notificaciones | Asistente en 3 columnas de 130 px: entra justo (a 360, "Notificaciones" probablemente se corta).
- **El drawer de los mockups no tiene Notificaciones ni Ajustes** (shell.js:121-140), tampoco Asistente/Administración. Migrar el estilo, no esa estructura.

## 7. Asistente IA (origin/feature/ai-assistant-chat) — lectura de código, sin captura
**Hoy:** chat solo para entrenador en `/assistant`; historial con tipo (rag/sql/ejercicios), razonamiento plegable, 3 sugerencias, contador de 1000 caracteres máximo (sin mostrarlo).
**Endpoints:** POST /ai/sessions, POST /ai/sessions/{id}/messages, GET /ai/conversations, GET /ai/sessions/{id}. Respuesta síncrona, sin streaming; espera 160 s (GPU) u 680 s (CPU).
**Estados:** lista cargando/error con reintento/vacía; conversación cargando; "Pensando…"; error en el hilo; conversación terminada; no entrenador. Sin mocks.

**Problemas**
- P1: **"Nueva" del sidebar no se deshabilita mientras envía** (assistant-conversation-list.jsx, `onPress={onNew}`; `reset()` no mira `sending`). La respuesta pendiente se agrega a la conversación nueva. El botón del header sí se deshabilita solo en ese caso.
- P1: hasta 11 minutos de "Pensando…" sin tiempo transcurrido ni cancelar; si se sale de la pantalla, el hilo local se pierde.
- P2: ante error el borrador ya se borró y no hay reintento.
- P2 (1280): `max-w-6xl` menos sidebar de 288 px deja burbujas de hasta ~750 px (líneas largas). "Nueva" duplicado (header y sidebar). La leyenda de 3 chips ocupa alto fijo y muestra tipos que no se pueden elegir al crear.
- P2: el robot de la barra no tiene estado activo.
- 390: entra bien; el historial reemplaza al chat. Teclado en Android sin verificar (`behavior` solo iOS).

**Faltante:** la rama no trae spec ni plan, así que no hay fases documentadas. No existen borrar/renombrar, paginado del historial, streaming ni cancelar. PRODUCT.md todavía dice que la IA no está confirmada.

**Propuesta (lenguaje Base, columna lateral de Pista)**
```
1280
┌ Topbar ───────────────────────────────────── campana [robot•] usuario ┐
│ Asistente Paceron                                                     │
│ ┌ 280 ────────────┐ ┌ hilo, contenido máx 720 centrado ─────────────┐ │
│ │ [+ Nueva]       │ │ Título conversación        [Consultas]        │ │
│ │ Filtro: Todos ▾ │ │                        ( pregunta )           │ │
│ │ Hoy             │ │ Razonamiento · 3 pasos ▾                      │ │
│ │ ▍Plan 10K       │ │ ( respuesta )                                 │ │
│ │ ▍Asistencia QR  │ │ Pensando… 0:42                     [Cancelar] │ │
│ │ Ayer            │ ├───────────────────────────────────────────────┤ │
│ │ ▍…              │ │ [Escribí tu pregunta…            ] [Enviar]   │ │
│ └─────────────────┘ └───────────────────────────────────────────────┘ │
└───────────────────────────────────────────────────────────────────────┘
390
┌ ☰  PACERON                     ┐
│ ← Asistente        [hist] [+]  │
│ Título · Consultas             │
│                  (pregunta)    │
│ (respuesta)                    │
│ Pensando… 0:42     Cancelar    │
│ [Escribí…              ] [➤]   │
└────────────────────────────────┘
```

## 8. Administración (develop + origin/feature/admin-user-management) — lectura de código
**Hoy:** develop tiene entrada, animación y 8 pestañas "Próximamente". La rama implementa Usuarios (Fase 3).
**Endpoints:** GET /admin/users (page, status, role, q), PATCH /admin/users/{id}/status, POST /admin/roles/grant, DELETE /admin/roles/{id}.
**Estados:** skeleton, error (sin reintento), vacío, spinner de página, toasts; 5 estados de cuenta.

**Problemas**
- P1: entrada ausente en web angosta (§6).
- P2: en 390, columnas flex 2,2/1/1,6 dan ~146/66/106 px; las 3 acciones miden 108 px (desborda, más a 360) y "Bloqueada/Suspendida" no entra en 66. Email truncado. Acciones de 32 px. Incumple la convención 1 del propio spec.
- P2: 8 pestañas en `flex-wrap` son 4-5 filas en 390 web antes del contenido; 2 en 768.
- P2: el toast muestra el valor crudo ("ahora está blocked"). Bloquear se confirma con botón verde. La fila propia ofrece bloquearse o revocarse (el spec prohíbe auto-revocar).
- P3: búsqueda solo con Enter (sin botón ni blur, aunque el comentario lo dice); sin `max-width` en monitores anchos.

**Fases faltantes (spec/plan):** resumen; 4 accesos, permisos, planes y precios; 5 supervisión; 6 finanzas globales; 7 ToS con reaceptación bloqueante; 8 soporte. Detalle de usuario sin equipos ni pagos.

**Propuesta: navegación lateral agrupada en ancho, selector en angosto**
```
1280
┌ Topbar ───────────────────────────────────────────────────────────────┐
│ ◆ ADMINISTRACIÓN (banda índigo)                              [Salir]  │
│ ┌ 220 ─────────┐ Usuarios                               312 en total  │
│ │ Panel        │ [Buscar nombre o email      ][Estado ▾][Rol ▾]      │
│ │ PERSONAS     │ Usuario          Roles        Estado    Alta     ⋯   │
│ │ ▸Usuarios    │ Ana Gómez        Entrenador   Activa    03/11    ⋯   │
│ │  Soporte     │ ana@…                                                │
│ │ NEGOCIO      │ …                                                    │
│ │  Accesos     │                                 ‹ 1 de 16 ›          │
│ │  Planes      │                                                      │
│ │  Finanzas    │                                                      │
│ │ PLATAFORMA   │                                                      │
│ │  Supervisión │                                                      │
│ │  Términos    │                                                      │
│ └──────────────┘                                                      │
└───────────────────────────────────────────────────────────────────────┘
390
┌ ☰  PACERON                        ┐
│ ◆ Administración          [Salir] │
│ [Sección: Usuarios            ▾]  │
│ [Buscar…             ] [Filtros]  │
│ Ana Gómez            [Activa]  ⋯  │
│ ana.gomez@correo.com              │
│ Entrenador · alta 03/11           │
│───────────────────────────────────│
│            ‹ 1 de 16 ›            │
└───────────────────────────────────┘
```
"⋯" abre Ver detalle / Cambiar estado / Rol admin, con 44 px y sin la fila propia.

## 9. Rediseños de cuenta
**A. Cobros** (ninguna acorta el camino a los movimientos)
```
1280                                          390
[Cobros|Pagos]                                [Cobros|Pagos]
┌ Cobrado · Adeudado · Rechazado ─────────┐   Cobrado $179.550 +7%
└─────────────────────────────────────────┘   Adeudado | Rechazado
┌ Movimientos (8/12) ──┐┌ Por cobrar (4/12)┐  Vencidos 1 · A vencer 2  ›
│ filtros + tabla      ││ vencidos, a vencer│ [Movimientos | Análisis]
│                      ││ ingresos por mes ││ [Filtros (0)]
└──────────────────────┘│ por equipo       ││ filas…
                        └──────────────────┘
```
Cuidado: la tabla ancha real tiene 6 columnas; en 8/12 hay que usar la variante de 4 (`RECEIVED_COLUMNS_NARROW`).

**B. Perfil**
```
1280                                          390
┌ Identidad + rol ────────────── [Editar] ┐   Identidad + rol
┌ Membresía (7/12) ────┐┌ Tu mes, neto ───┐   Membresía [Pagar cuota]
│ MP | Tier | Cuota    ││ (5/12)          │   Tu mes (neto) ›
└──────────────────────┘└─────────────────┘   Datos, Dirección, Contacto
┌ Datos ┐┌ Dirección ┐┌ Contacto ┐            (plegados)
Zona de peligro (plegada)                     Zona de peligro
```

## 10. No verificado
Nada de IA ni Administración se ejecutó (solo `git show`/`git diff`). Sin prueba en dispositivo, teclado, lector de pantalla ni backend de IA. El ancho de la barra a 1024 es estimado. Tooltips, hover, estados de carga/error y el drawer abierto de los mockups no aparecen en las capturas. El backend revisado es el clon local (`develop`), puede estar atrasado.
