# Operación diaria: home, calendario, asistencia, sesión

## 1. Puntajes (Espacio/Jerarquía/Fidelidad/Costo, 5 = mejor o más barato)
| Pantalla | Base | Pista | Pulso |
|---|---|---|---|
| Home entrenador | 2/3/5/5 | 4/4/2/3 | 3/3/3/3 |
| Home corredor | 2/3/5/5 | 4/4/2/3 | 3/3/2/3 |
| Calendario mes | 3/4/3/3 | 4/3/2/3 | 3/2/2/3 |
| Semana | 3/4/4/4 | 3/4/3/4 | 3/3/3/4 |
| Día | 4/4/4/4 | 3/3/2/2 | 2/2/3/3 |
| Detalle del día | 4/3/3/4 | 4/3/3/4 | 4/3/3/4 |
| Asistencia: elegir | 2/2/5/5 | 3/3/2/3 | 3/4/3/4 |
| Asistencia: registrar | 3/3/5/5 | 3/3/3/3 | 4/4/4/4 |
| Sesión: previo | 3/3/3/5 | 2/2/2/3 | 2/3/2/3 |
| Sesión en vivo | 3/4/3/4 | 2/1/2/3 | 3/4/3/3 |
| Revisión | 1/2/3/4 | 2/2/3/3 | 3/3/3/3 |

## 2. Ganadoras
- **Home entrenador: Pista.** Hora, sesión y CTA en el primer viewport, con agenda de hoy (hay que sacar datos inventados).
- **Home corredor: Pista.** Sí necesita jerarquía propia: próxima sesión + CTA, 3 números, semana; la cuota sube arriba solo si vence.
- **Mes: Base.** Es la única que avisa lo oculto ("+1 más").
- **Semana: Base o Pista**, casi iguales.
- **Día: Base.** Lista compacta, sin horas vacías.
- **Detalle: empate.**
- **Asistencia (ambas vistas): Pulso.** Próxima sesión primero y roster más arriba en 390.
- **Previo: Base** (la menos larga).
- **En vivo: corredor Base** (controles en el primer viewport); **entrenador Pulso** (estado del grupo primero).
- **Revisión: Pulso** (más corta, editor al lado en 1280).

Global del área: Pista para Home; Base/Pulso para operar. No migraría una dirección entera.

## 3. Hallazgos

### P0
1. **El mes en web ancha oculta asignaciones sin avisar.** Pulso muestra 1 por celda (`screens-pulso-calendar.js:61`) y Pista 2 (`screens-pista-calendar.js:70`), ambas sin "+N". El 1/12 tiene 3 y Pulso muestra solo "Fondo suave" (`calendar-month_trainer_1280`). Base sí pone "+N más" (`screens-base-calendar.js:76`).
2. **En vivo corredor, Pista 390: Pausar/Finalizar quedan en la segunda o tercera pantalla** (página de 2502 px, viewport 844). Antes hay cabecera, tabs, hero, mapa y series; la propia card dice "Controles de la serie, abajo a la derecha". Inusable corriendo (`session-live_runner_390`).
3. **Documentación interna dibujada como UI:** "Estados del pie", "Carriles de estado", "Estados del previo", "Validaciones", "PATCH finished", "runner_session", "Cada sesión trae su contexto". Infla previo, en vivo y revisión (previo Pista entrenador 390: 3,6 pantallas). No se puede juzgar el largo real ni debe migrarse.

### P1
4. **Filtro "Grupo: General" con eventos de "Avanzado"** en mes, semana y detalle, en las tres. El encabezado del modal dice "3 asignaciones · Runners Mendoza · General".
5. **En vivo: la distancia se achica.** En los mockups es una píldora chica; la app real la muestra en `text-4xl` con icono de 24 px (`training-session-live-screen.jsx`, `gps-label`). Base además apila controles angostos centrados (~148 px de 390); la app los pone lado a lado a todo el ancho. Los textos grises de ~11 px no se leen al sol (opinión). Las tres suben el cronómetro respecto del actual: conservar eso.
6. **Asistencia a más pasos de lo necesario.** Ningún Home tiene botón de asistencia: Pista solo dice "Asistencia abierta" como texto. Base exige menú y 3 selects.
7. **Asistencia Pulso no deja cambiar de grupo:** "General · 4 sesiones" es texto (`attendance-seleccion_trainer`).
8. **Revisión muy larga:** 390 entrenador Base 4188 px, Pista 3944, Pulso 3572. El detalle de la serie queda debajo de la lista y del formulario masivo; tocar una serie no muestra su editor cerca.
9. **Guardar lejos de la marca en Pista 390/768:** el botón está arriba y el roster empieza bajo el pliegue.

### P2
10. Día en Pista/Pulso: 10 horas vacías entre 08 y 18, y 19:30 se dibuja en la fila de las 19 sin expresar el solape con 18:00–19:40. El `DayGrid` real reparte columnas (`utils/day-grid-layout.js`).
11. "Vaciar día" (afecta las 3) está bajo el detalle de *una* asignación, junto a "Editar" y "Cancelar sesión". Existe en la app; conviene llevarlo al encabezado o a un menú (opinión).
12. 768: Home Base es mobile estirado; calendario Pista usa puntos en celdas de ~105 px, donde entraría la hora; asistencia Pista es mobile con carrusel.
13. 1280: Home Base usa 0,64 del ancho (540 px); previo Base 0,77.
14. Chips de equipo/grupo de Pista no escalan con muchos equipos (opinión); la app usa selects.

### P3
15. "1 asignaciones" (detalle corredor, Pista y Pulso).
16. Asistencia corredor: Pista/Pulso explican el QR pero no ofrecen "Escanear"; Base solo ofrece cambiar de perfil.

## 4. Datos inventados o no soportados
- **Anotados/corredores por sesión** (Home, agenda, día, detalle): la asignación no trae ese campo (`services/normalizers.js:1003-1043`) y no encontré inscripción. Además se contradice (Series: 4 en Home, 8 en calendario, grupo de 6).
- **"X/6 presentes" por sesión en la lista de asistencia:** el listado trae `attended_count`, sin total (`attendance-mock.js:160-165`).
- **Movilidad asíncrona en asistencia** (Pista, Pulso): la asistencia es solo presencial (`attendance-screen.jsx:275`, comentario 422).
- **Cruce presencial vs. asíncrona:** la app solo tiene `presencialCollision`. Pista Home dice "0 conflictos" y su calendario 2.
- **"82 % activo, 14 de 17"** (Pista): `activeRunners` es estructura, no actividad.
- **"32,4 km planificado, +8 %"** (calendario corredor Pista): no encontré agregado semanal; la distancia planificada solo aparece en comparación.
- **Gráficos de 7 días** (Home Pista/Pulso): muestran actividad todos los días y "recientes" solo 3. Pista corredor además marca "Fondo suave" de hoy como completada mientras el hero dice "empieza en 2 h".
- **"Descanso"** en celdas: `kind='rest'` se eliminó; es ausencia (y solo aparece en algunos días).
- **Tabs Previo/En vivo/Revisión:** en la app son rutas separadas. **En vivo del corredor en 1280** no existe: es solo nativo.
- "Solicitudes" en Home: el dato existe (`use-join-requests`), pero no en Home; es alcance nuevo.

## 5. Qué combinar
- **Base:** "+N más", lista compacta del día, controles en primer viewport, componentes actuales (cuotas, KPIs, roster).
- **Pista:** hero de hora + CTA, agenda de hoy, rail lateral del calendario en 1280, Presentes/Ausentes/Sin registrar.
- **Pulso:** próxima sesión primero en asistencia con "Guardar 2 marcas", participantes primero en vivo entrenador, revisión a dos columnas.

## 6. Rediseños

### A. En vivo corredor (ninguna alcanza)
390, una sola pantalla, sin tabs ni breadcrumb ni scroll:
```
│ Series 400 m · 3/4      [Saltear]│
│                                  │
│             01:12        ~72px   │
│             412 m        ~48px   │
│ ● GPS   ● sincronizado           │
│ [ ⏸ PAUSAR   ][ ⚑ FINALIZAR  ]  │ 72px, zona pulgar
│ ( mantener para cancelar )       │
│ Mapa ⌃ · Series ⌃  (hojas)       │
```
1280: no aplica; web muestra previo/revisión y "se registra desde la app".

### B. Home entrenador "Ahora / Sigue"
```
1280
┌ AHORA 07:00 Fondo suave · General ──────┬ Sigue hoy ───────┐
│ [Reanudar] [Asistencia] [QR]            │ 18:00 Series     │
├ Resumen del mes (KPIs reales) ──────────┤ 19:30 Movilidad  │
│ Cobrado · Adeudado · Sesiones           │ Cuota por vencer │
└─────────────────────────────────────────┴──────────────────┘
390
[07:00 Fondo suave      ]
[Reanudar ][Asistencia  ]
 18:00 Series  ›
 19:30 Movilidad ›
 Cuota (si vence) · Resumen
```
"Asistencia" abre directo con `team_id`+`session_instance_id` (el deep link ya existe).

### C. Revisión de sesión
```
1280
┌ Participantes ┬ Series (plan vs real) ┬ Editor serie ┐
│ LF 3/5 ●      │ 1 1:38 408m ✓         │ campos       │
│ MG 4/5 ✓      │ 3 salteada            │ [Guardar]    │
└───────────────┴───────────────────────┴──────────────┘
390
Corredor [Lucía ▾]   3/5
 1  1:38 · 408 m ✓ ⌄
 2  1:41 · 405 m   ⌃
    [dist][dur] [Guardar]     ← editor en la fila
 3  salteada ⌄
[Completar pendientes]        ← hoja aparte
```

## 7. No verificado
- Interacciones (modales, carrusel, deslizar): solo capturas estáticas y código.
- Contraste medido, sol real y tamaños exactos en px (son estimaciones visuales).
- No abrí cada original 768 ni cada tema; miré las 36 planchas y algunos originales.
- "12 de 17" en competencia y el gráfico de 7 días podrían derivarse de datos existentes; no confirmé endpoint.
- Puntajes de Fidelidad: verifiqué por grep y lectura parcial, no contra el backend.
