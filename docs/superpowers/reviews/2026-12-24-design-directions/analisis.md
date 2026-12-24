# Análisis y progreso

## 1. Puntajes (Espacio / Jerarquía / Fidelidad / Costo RN; 5 = mejor)
Los dos roles puntúan igual salvo nota.

| Pantalla / vista | Base | Pista | Pulso |
|---|---|---|---|
| performance-metrics | 3/2/4/5 | 2/3/3/3 | 4/4/4/4 |
| performance-charts | 2/2/3/4 | 3/3/3/4 | 4/4/2/4 |
| performance-comparison | 3/3/2/4 | 3/3/2/4 | 3/3/2/4 |
| history-list | 4/4/4/5 | 2/3/2/3 | 2/3/3/3 |
| history-comparison | 3/3/4/4 | 3/3/4/4 | 3/4/3/3 |
| history-detail | 3/4/4/5 | 3/4/4/4 | 3/4/4/4 |
| team-leaderboard | 3/3/3/5 | 4/4/1/2 | 3/3/1/3 |
| team-competitions | 3/3/3/4 | 3/4/2/2 | 3/3/1/3 |

## 2. Ganadoras
- **Métricas: Pulso.** KPIs antes que filtros (y≈230 px en 1280, ≈335 en 390).
- **Gráficos: Pulso, con filtros repuestos.** El primer gráfico queda arriba, pero porque la pestaña perdió Filtros y Calidad.
- **Comparación A/B: empate**, son prácticamente iguales; tomar Base.
- **Historial lista: Base.** Tabla en 1280, cards compactas en 390.
- **Historial comparación: Base.** La de Pulso se rompe en 390.
- **Detalle: Base.** Más compacta en 390.
- **Leaderboard: Base**, por fidelidad. De Pista vale la columna lateral.
- **Competencias: Base.** Menos acciones inventadas, aunque le faltan las pestañas reales.

## 3. Hallazgos
**P0:** ninguno.

**P1**
1. **Pulso se rompe en 390.** En `history-list` (ambos roles) la columna de datos queda en ~45 px, con una o dos palabras por línea. En `history-comparison`, el chevron se monta sobre «COMPLETADA» (planchas 390).
2. **Rendimiento entierra el dato.** Filtros abiertos por defecto en las tres. En Base 390 el primer KPI está a ≈1150 px (1,4 pantallas); en Base 1280×800 recién a ≈600 px, y en Gráficos solo asoman cabeceras. El real arranca cerrado (`dashboard-utility-panel.jsx:32`) y en angosto abre los filtros en una sheet (`dashboard-screen.jsx`, `DashboardFiltersSheet`).
3. **Comparación muestra algo oculto y omite algo visible.** «Frente al período anterior» encabeza la vista de entrenador, pero la pestaña Períodos está apagada (`session-exercise-comparison.jsx:211`, `...(false ? …)`). Falta el selector «Mismo corredor / Dos corredores» (:245-246).
4. **Leaderboard Pulso es incoherente.** Métrica «Duración» = «tiempo acumulado», pero ordena de menor a mayor y llama «récord/mejor marca» a 48:12. Muestra «Récord · Histórico» con «Último mes» elegido; el real solo lo hace con período `all` (`leaderboard-tab.jsx`).
5. **Competencias omite Aprobar/Rechazar** en las tres, aunque es la acción pendiente del entrenador (`competitions-tab.jsx:340-349`). Pulso y Pista ofrecen acciones imposibles (ver §4).

**P2**
- **Pista historial 390:** tres KPIs apilados más filtros dejan la primera sesión a ≈950 px, fuera de la primera pantalla (Base ≈600).
- **Pista métricas repite datos:** cumplimiento y ritmo arriba y otra vez en «Las seis cifras»; dos paneles Filtros/Calidad, uno abierto en cada pestaña. Es la más larga (3805 px en 390, contra 2721 de Pulso).
- **Contradicciones con lo decidido (CLAUDE.md y código):** la grilla arranca colapsada y los mockups la muestran entera (`chart-grid.jsx:25`); el panel arranca minimizado; Pulso Gráficos no tiene panel; Pista aplana «Métricas/Comparación → KPIs/Gráficos» en tres pestañas.
- **CLAUDE.md está desactualizado** (no culpar a los mockups): ranking y comparación ya no comparten panel con el radar (`dashboard-metrics-panel.jsx`), y Volumen se mide contra el objetivo de distancia, no contra 100 km (`utils/dashboard-chart.js:572`). Los mockups siguen el código.
- **Texto <11 px** en `performance-comparison` de entrenador: son 5 `<small class="muted">` a 9,58 px, en las tres direcciones: «· antes 21 series», «· antes 43,1 km», «· antes 10,4 km/h», «· antes 79,1 %», «· antes 43:30».
- **1280 desaprovechado:** el período anterior separa etiqueta y delta ~1200 px; el leaderboard Base separa nombre y tiempo igual; los gráficos de línea ocupan ~60-75 % de su card.
- **Historial con pestañas «Comparación/Detalle»:** en la app son pantallas aparte (`/training-comparison`, `/session`); «Detalle» sin sesión elegida no es un destino.
- **Pista historial duplica** «Comparar entrenamientos» y «Ver comparación».
- **Targets <44 px** en historial: Pista 24-27 y Pulso 23-26, contra 15-18 de Base (metrics.json).

**P3**
- La comparación dice «Ritmo medio», «RPE medio»; el real dice «Velocidad media», «RPE medio · n=» (:573-575).
- El radar en 768 pisa «Volumen» con el vértice.
- La línea de 100 % del gráfico de cumplimiento no tiene rótulo.

**Lectura de gráficos (opinión).** Unidades y leyendas se leen en 390 y 1280; km/h solo figura en el subtítulo. Evolución y cumplimiento responden «¿mejoro?». Para el entrenador ninguna responde «¿quién necesita atención?». El box plot aporta poco.

## 4. Inventado o no soportado
- **Pista leaderboard:** grupo y número de intentos por fila, variación «+1/Nuevo», vínculo con «Desafío 10K», «Anotados 12 de 17 / 34 intentos», «Activos este mes», «Cómo se mide». El real muestra puesto, avatar, nombre y valor, top 5 más la fila propia.
- **Métricas de leaderboard:** «Mejor tiempo» (Base, Pista) y «Duración» no existen así; las reales son Distancia, Tiempo de entrenamiento, Mejor ritmo, Velocidad pico, Entrenamientos y Asistencias (`gamification-metric-options.js`).
- **KPIs de historial (Pista):** «41/58 series», «6/12», «71 %», «47,8 km» con solo 8 sesiones cargadas. El hook entrega ítems paginados y `total`, sin agregados (`use-trainings-history.js`).
- **Competencias:** «Correr» sobre una competencia métrica (Pista; solo rutas, y en web nunca hay botón, `competitions-tab.jsx:197,382,417`). «Cerrar» en una pendiente y en una métrica sin vencer (Pulso; `utils/competition-close.js:13`). «Ranking» en pendientes (Base, Pulso; :233). No encontré «Unirme» (Base corredor) en components/hooks/services.
- **Competencias, lo que falta:** filtros Tipo/Desde/Hasta, tipo ruta/métrica con mapa desplegable, creador y ganador; Base y Pista omiten Activas/Pendientes/Finalizadas. Pulso muestra una pendiente dentro de «Activas».
- **Lápiz por fila en historial** (Pista, Pulso): redundante; el real abre el registro al tocar la fila.

## 5. Qué combinar
- **Base:** tabla de historial, cards de 390, detalle y comparación, dos niveles de pestañas.
- **Pista:** columna lateral en 1280 (solo con datos reales: «Tu posición»); «Semanas del período» (sale del timeseries, hoy lazy: suma un request).
- **Pulso:** KPIs antes de filtros, gráfico de evolución primero, 81,3 % grande en comparación.

## 6. Rediseños

### A. Rendimiento (filtros en una línea, gráficos desde la primera pantalla)
```
1280
Rendimiento · rango                         [CSV][PDF]
[Métricas|Comparación]   [▸ Filtros·3] [▸ Calidad·2]
| Cumpl. | Ritmo | Esperado | Delta | Variac. | Mejor |
| Evolución del ritmo (8/12) | Perfil 5 ejes (4/12)   |
| Cumplimiento por período   | (barritas)             |

390
[Métricas|Comparación]
[Filtros·3 → sheet][Calidad·2]
[Cumpl][Ritmo]
[Delta][Mejor]   [ver las 6]
[Evolución]
```
Requiere decidir si la evolución arranca abierta (hoy, colapsada).

### B. Leaderboard
```
1280 (max ~960 + lateral)
Métrica [▾]  Período [▾]
| #  Corredor            valor  barra vs 1º | Tu puesto / |
| 1  ●  Valentina        48,2 km ██████████  | récord (solo|
| 2  ●  Martín           41,0 km ████████    | Histórico)  |

390
[Métrica▾][Período▾]
1 ● Valentina     48,2 km
⋯
3 ● Vos (resaltado)
```
Encabezado de equipo y banner de cuota compactos: hoy el ranking empieza en ≈780 de 844 px (corredor).

### C. Competencias
```
1280
[Activas|Pendientes•1|Finalizadas] [Filtros]        [+]
Nombre | tipo | ventana | anotados | estado | acciones
▸ Ruta del Parque (mapa al desplegar) [Aprobar][Rechazar]

390
[Activas|Pend.•1|Final.]
Nombre · estado
ventana · 12/17
[👥][🏆][⋯]
```

## 7. No verifiqué
- Nada en app corriendo ni en dispositivo; hover, foco y sticky sin probar.
- No abrí todas las capturas de 768 ni el par de tema opuesto.
- No contrasté contratos de backend (p. ej. orden real por métrica) ni el flujo de inscripción a competencias más allá de la búsqueda de texto.
- No revisé el CSS de los mockups para explicar el colapso de Pulso.
- Las alturas incluyen las notas de estados al pie de cada mockup.
- Las coordenadas en px son estimadas sobre las planchas.
