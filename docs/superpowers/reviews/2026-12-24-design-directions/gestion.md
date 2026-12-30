# Gestión de equipo y catálogo: Base / Pista / Pulso

## 1. Puntajes (Espacio / Jerarquía / Fidelidad / Costo RN)

| Pantalla | Base | Pista | Pulso |
|---|---|---|---|
| team-roster (entrenador) | 2/4/3/5 | 4/3/1/3 | 2/3/2/4 |
| team-roster (corredor) | 2/4/2/5 | 3/2/1/3 | 2/3/1/4 |
| team-groups | 2/3/3/5 | 3/3/1/3 | 4/4/3/4 |
| catalog-plans | 2/2/3/4 | 3/3/3/3 | 4/4/3/3 |
| catalog-sessions | 4/4/4/4 | 2/2/4/3 | 2/2/4/3 |
| catalog-exercises | 3/3/3/5 | 2/3/3/3 | 4/4/3/5 |
| new-plan | 2/2/2/4 | 3/2/2/3 | 3/2/2/3 |
| new-session | 2/2/1/3 | 3/2/1/2 | 3/2/1/2 |
| new-exercise | 4/4/3/5 | 4/4/3/5 | 4/4/3/5 |

## 2. Ganadoras
- **Roster:** Base (solicitudes primero, menos datos falsos), aunque desperdicia 1280.
- **Grupos:** Pulso (dos columnas, miembros a la vista, sin plan inventado).
- **Planes:** Pulso con 4-12 planes (detalle visible sin bajar); con 60, la lista de Base.
- **Sesiones:** Base (columnas por rol: la composición se lee de un vistazo a 1280).
- **Ejercicios:** Pulso (grilla densa, 1 pantalla a 1280).
- **Altas plan/sesión:** Pista ≈ Pulso, por el resumen lateral; ninguna alcanza.
- **Alta ejercicio:** empate, mismo modal.

## 3. Hallazgos

**P0**
1. **El corredor ve datos de sus compañeros que la app oculta.** Las tres muestran estado; Pista además última actividad ("Hoy 06:40", "hace 4 días"), y Pista y Pulso "Lesionado" (`team-roster_runner_*`). La vista real restringida muestra solo nombre, antigüedad y grupo si el toggle está activo (`team-detail-screen.jsx`, `RunnerRow`, rama `restricted`). Base además le pone "⋯" en cada fila.
2. **Falta "Vencido", el estado que el entrenador necesita para actuar.** La app tiene Activo / Vencido / En prueba de la cuota (`team-detail-screen.jsx:69-99`). Los mockups usan Activo / Inactivo / Lesionado, que no existen. En Base, Nicolás y Bruno quedan sin badge.
3. **El alta de sesión pierde el panel de catálogo y las asas de arrastre** en las tres (`catalog-new-session_*`). La app web tiene dos columnas, catálogo a la izquierda y lista a la derecha (`create-session-modal.jsx:50-60`); nativo, tira horizontal (`session-form-body.jsx:243`). "3 · Orden" es solo un párrafo que dice "arrastrando".

**P1**
- **Pista no tiene la pestaña Rendimiento** (ambos roles); es real (`TABS`).
- **Roster a 1280, confirmado:** nombre a la izquierda, estado a la derecha, vacío en el medio en Base y Pulso; Pista reduce el hueco con un aside, pero la tabla sigue igual. Su aside (82 % activos) es inventado.
- **Sesiones Pista/Pulso:** la vista previa va debajo de 10 filas; al elegir la segunda no cambia nada visible (1,8-2,6 pantallas de alto a 1280). No es maestro-detalle. Base no tiene detalle. Planes apila lista y detalle en Base y Pista.
- **Plan:** solo se ve "Día 1" con contador en 6/8/10; no hay forma de ir a los otros días ni de ver el plan armado. El resumen cuenta, no previsualiza.
- **Resumen en 390/768:** cae debajo de "Crear" (`catalog-new-session_trainer_pista_768_light`), así que no informa la decisión. Base no lo tiene y usa 0,69 del ancho a 1280.
- **Base 390, ejercicios:** el título "Tus ejercicios" se parte y el badge "12" lo pisa.
- **Base 390/768, sesiones:** desaparecen las columnas por rol; queda "3 ejercicios".
- **390, roster:** en ninguna aparece un corredor completo en la primera pantalla.

**P2**
- Textos <11 px en `team-groups` Base: son los **3 avatares "LF", "SR", "VD"** del grupo General, a 9 px (`base.css:365`, `.avatar.sm`).
- Pulso: el pin de ubicación queda solo en una línea en el header del equipo; a 390 el tacho de "Avanzado" salta de fila.
- A 390, "Rendimiento" cae a una segunda fila (Base, Pulso).
- Casi todos los controles de `main` miden <44 px de alto (`metrics.json`, p. ej. roster Base 21/21).
- "Estados", "Menú" y "Borrado" son documentación del mockup que rellena el riel de Pista/Pulso: en producción quedaría vacío.

**P3:** las franjas de KPIs del catálogo no ayudan a decidir.

### Relación ejercicio > sesión > plan
Se entiende a un salto en las tres ("Usado en N", "Sesiones incluidas"; real: `UsageListModal`). No se ve el recorrido completo (opinión).

### Escala (extrapolación, no capturada)
- **60 corredores:** filas de ~62-68 px, unos 4.000 px a 1280 en las tres. Se necesita encabezado fijo, orden por columna y virtualización. Los chips por grupo de Pista no aguantan muchos grupos; el select de Base/Pulso sí.
- **100 ejercicios:** Pulso/Base en grilla ≈ 2.000-2.500 px a 1280; Pista en lista ≈ 6.500 px. A 390, ≈ 18.000 px en las tres. Hace falta filtro por tipo (hoy solo búsqueda).
- **60 sesiones a 390:** Base ≈ 9.000 px; Pista/Pulso ≈ 20.000 px (hoy 3.834 y 3.471 px con 10).
- **60 planes:** las tarjetas de Pulso entierran el detalle.

### Drag and drop
- Pista y Pulso lo complican más: el riel "Resumen" ocupa el lugar de la tercera columna y las tarjetas de ejercicio altas (rótulos + 2 selects + chips) alargan la zona de drop.
- Las tres ponen la lista en el scroll de la página. La app usa una lista de alto fijo con scroll propio y autoscroll (`session-form-body.jsx:250-283`); cambiarlo obliga a revalidar gestos en dispositivo.
- Mantener la estructura actual (un `GestureDetector` ancestro, pantalla dedicada en nativo; `docs/DRAG_AND_DROP_GUIDE.md`) y aplicar solo el estilo.

## 4. Inventado o no soportado
- Estados "Inactivo" y "Lesionado"; "última actividad"; "14 activos este mes", 82 %/83 %.
- Nivel del grupo "Inicial/Intermedio" (las tres): `toGroupModel` no lo tiene.
- Pista grupos: "Plan", "7/semana". El grupo no tiene plan real (`setGroupTrainingPlan` es local). "Próxima" sí es derivable del calendario.
- Plan: "Estado inicial: Borrador". La ubicación es real, pero es un `LocationPicker` con mapa, no texto (`calendar-day-fields.jsx:6`).
- "Catálogo **del equipo**" / "RUNNERS MENDOZA": el catálogo es del entrenador (`useExercises(ownerId)`).
- Omitidos: email y antigüedad en el roster; "Descripción" en el alta de ejercicio; editores de repeticiones/descanso (son chips estáticos).

### Qué columnas de roster se pueden llenar
| Dato | Hoy | Costo |
|---|---|---|
| Grupo, email, antigüedad | sí (`use-team-roster`) | 0 |
| Cuota: estado, deuda, cuotas pagas, valor | sí, ya se pide (`use-team-subscriptions`) | 0; ningún mockup muestra deuda |
| Sesiones, km, cumplimiento del período | `/dashboard/leaderboard` | 1 request por página, solo dueño, solo quien tiene datos |
| Última actividad | no directo (historial paginado por serie) | backend |
| Asistencia | `attendance-sessions` da total por sesión; el ranking de equipo solo top 5 | backend, o 1 request por sesión |
| Lesionado/Inactivo | no existe | backend |

## 5. Qué combinar
- **Base:** solicitudes arriba, select de grupo, sesiones por rol, lista de planes.
- **Pista:** "Pagar cuota" en el banner (como la app), encabezado "Corredor/Estado".
- **Pulso:** grupos en dos columnas, grilla de ejercicios, detalle de plan a la vista, resumen en las altas.

## 6. Rediseños

### A. Roster (solo entrenador)
1280:
```
[Equipo · acciones]  [Corredores|Grupos|...]                    [Invitar]
[Solicitudes (1): JA Julián ········ Rechazar Aceptar]
[Buscar......] [Grupo v] [Cuota: Todas|Vencida 2] [Período 30d v]
Corredor ▲      Grupo     Cuota        Sesiones  Km    Cumpl.  Desde    ⋯
LF Lucía  mail  General   ● Al día     12        84    92%     8 meses  ⋯
NL Nico   mail  Avanzado  ▲ Vencida     2        11    34%     1 año    ⋯
```
390:
```
[Equipo compacto][tabs deslizables en 1 fila]
[Solicitud · ✓ ✕]
[Buscar][Filtros]
LF Lucía Fernández        ● Al día  ⋯
   General · 12 ses · 92%
```
El corredor recibe otra variante: nombre, antigüedad, grupo.

### B. Catálogo maestro-detalle
1280:
```
[Planes|Sesiones|Ejercicios]                        [+ Crear]
┌ lista 420px (scroll propio) ┐┌ detalle fijo ─────────────────┐
│[Buscar]                     ││ Series de velocidad  Editar ⋯ │
│▌Series vel.  E·P·V  3 planes││ Entrada  Activación  6'       │
│ Fondo suave  E·P·V  4 planes││ Principal 8×400  desc 1:45    │
│ ...                         ││ Usada en: Base 5K › · Media › │
└─────────────────────────────┘└───────────────────────────────┘
```
390: lista de filas de 2 líneas; tocar abre pantalla de detalle (no apilar).

### C. Constructor de plan/sesión
1280 (sesión):
```
┌ Catálogo 300 ┐┌ Sesión: nombre, descripción ──┐┌ Vista previa ┐
│[Buscar][tipo]││ ⠿ Entrada  Activación      🗑 ││ E ▓ 6'       │
│ ⠿ Trote      ││ ⠿ Principal 400m 8× 1:45   🗑 ││ P ▓▓▓▓ 8×400 │
│ ⠿ Tempo      ││   (scroll propio)             ││ V ▓ 8'       │
└──────────────┘└───────────────────────────────┘└ [Crear] ─────┘
```
Plan: igual, con grilla de días (1-30) a la izquierda y editor del día elegido.
390:
```
[Nombre]
[catálogo: tira horizontal]
⠿ Activación   Entrada  🗑
⠿ 400m 8×1:45  Princ.   🗑
[barra fija: 3 ejerc · 10 series   Crear]
```

## 7. No verificado
- Interacciones: no ejecuté los mockups.
- Escala: extrapolada, sin capturas con 60/100.
- 768: solo una muestra visual; el resto, `metrics.json`.
- Leaderboard del dashboard contra backend real (leí service y mock) y detalle de deuda por pagador.
- El overlay del modal cortado en la captura lo tomé como artefacto.
