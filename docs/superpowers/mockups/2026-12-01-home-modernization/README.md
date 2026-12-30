# Paceron · revisión de interfaz

Herramienta de revisión para decidir la dirección visual de Paceron y el alcance de una futura migración. **No contiene código de producción**: son artefactos estáticos con datos de ejemplo.

## Cómo abrirlo

Abrir `index.html` en el navegador (funciona con `file://`, todo está autocontenido en esta carpeta).

El tablero tiene:

- **Dirección**: Base / Pista / Pulso / Paceron, en un selector segmentado. La activa se lleva el lima y su tinte.
- **Pantalla**: las diez pantallas principales, agrupadas por área en una tira de chips; en angosto tiene scroll horizontal.
- **Vista**: mes/semana/día, corredores/grupos/competencias, cobros/pagos, previo/en vivo/revisión, etc. Aparece como una fila de subrayado solo cuando la pantalla tiene vistas, y las notas cambian con la vista.
- **Rol**: entrenador / corredor. Filtra pantallas y vistas que no aplican.
- **Tema**: día / noche. Al cambiar de dirección se aplica su tema por defecto y el cromo del tablero sigue ese tema.
- **Ancho**: 390 / 768 / 1280. El tablero escala el iframe y muestra tamaño y escala en la cabecera del stage; el ancho inicial sale del viewport (390 en mobile, 768 en tablet, 1280 en desktop).
- **Modo foco**: abre el mockup 1:1, full-bleed y con scroll vertical. La barra superior permite cambiar dirección, interfaz, vista, rol, tema y viewport sin salir del foco, y suma **Ajustar / 100%** para escalar o ver tamaño real. El marco de dispositivo aparece solo con el viewport del navegador por encima de 768; en mobile y tablet va a sangre. El tablero queda sincronizado al cerrar. Se cierra con el botón o Esc.
- **Notas**: al costado en desktop, colapsadas y arriba del stage en pantallas angostas. En foco hay un botón **Notas** con la tesis de la dirección y qué mirar en la vista.
- **Anotaciones**: muestra sobre la pantalla los estados y reglas que documentan el diseño (vacío, error, selección múltiple). Está apagado por defecto: lo que se ve sin anotaciones es la pantalla propuesta.
- **Abrir en pestaña**: para revisar el ancho real, sin escalado.

El hash guarda dirección, pantalla, vista, rol, tema y ancho: recargar o compartir la URL restaura el estado, y un cambio manual del hash también lo actualiza. El foco se comporta como un diálogo modal: fondo `inert`, Tab y Shift+Tab quedan atrapados, Esc cierra aunque un select tenga foco, el foco vuelve al botón que lo abrió y una salida de pantalla completa cierra el foco en un solo paso. El estado se anuncia en una sola línea, y el anillo de foco es el mismo en el tablero y en el foco.

## Las tres direcciones

| | Base | Pista | Pulso |
|---|---|---|---|
| Qué es | El diseño actual, adaptado a los tres anchos | Operación y agenda | Momentum deportivo |
| Tema | Claro primero | Oscuro | Oscuro |
| Cuándo | Si se busca continuidad y el menor riesgo de migración | Si el entrenador abre la app y necesita saber qué pasa ahora | Si se quiere una versión más energética, sobre todo para el corredor |

**Base** conserva el lenguaje que ya existe: topbar clara, cards con borde tenue, Orbitron en los títulos y tablas para lo denso. Lista y detalle van lado a lado. Es la opción familiar.

**Pista** ordena por tiempo y en carriles: la hora de la próxima sesión, un casillero por día en cada plan, una fila ancha por corredor o ejercicio. Menos tarjetas, más ritmo horizontal.

**Pulso** abre cada pantalla con un panel de tinta que contesta una pregunta (qué se corre ahora, cuánto se cobró, cuántos vinieron) y ordena el resto por ese número. Es la más deportiva y la que más depende de datos reales para no quedar decorativa.

## La propuesta: Paceron

La cuarta dirección aplica [`DESIGN.md`](../../../../DESIGN.md), que salió de [comparar las otras tres](../../reviews/2026-12-24-design-directions/README.md): Base como esqueleto, la composición de Pista y el orden de Pulso. Muestra solo datos que la app ya recibe; `paceron-data.js` indica de dónde sale cada uno.

| Pantalla | Qué cambia |
|---|---|
| **Navegación** | Barra lateral. Desde 1200 px, ancha o compacta con el botón de arriba, y se recuerda; entre 700 y 1199, compacta; en el teléfono, menú desplegable. |
| **Inicio** | La próxima sesión y su acción primero. Debajo, los pendientes: lo adeudado, la cuota, solicitudes y cruces de horario. Racha y resumen, al final. La acción depende de dónde se usa: en web, asistencia; en la app, iniciar. |
| **Calendario** | Mes con el detalle del día al lado, sin modal. Lo que no entra se cuenta y se avisa cuando dos presenciales se superponen. |
| **Asistencia** | La sesión de ahora a un toque, primero quienes faltan confirmar y el QR a la vista en desktop. Solo «Asistió» y «Sin confirmar», como en la app. |
| **Corredores** | Tabla con cuota, sesiones, distancia y cumplimiento, y vencidos arriba. El corredor ve solo nombre, antigüedad y grupo. |
| **Grupos y Leaderboard** | Cada grupo a lo ancho, con sus corredores del que menos cumple al que más. En el ranking, cuánto falta para alcanzar al de arriba. |
| **Competencias** | Lista y, al lado, la elegida: avance del plazo o mapa del trazado, y el ranking con los intentos de cada corredor. Reemplaza tres modales. El alta es una pantalla. |
| **Rendimiento** | KPIs y gráficos en una sola vista, con los filtros cerrados. El perfil suma radar y barras. |
| **Catálogo** | Las tres pestañas con la misma estructura: lista y, al lado, lo elegido con sus acciones. El plan por semanas, la sesión por partes y el ejercicio con sus valores. |
| **Finanzas** | Cobrado, adeudado y rechazado en un bloque; tabla de cobros y, al costado, lo que falta cobrar. |
| **Historial** | Tabla con la fecha una vez por día y las series como barra. |
| **Perfil** | Pagos y plan en una franja, datos en tres columnas y las bajas al final. |
| **Sesión en vivo** | Mirar en 390. Reloj, distancia y controles sin scroll; para el entrenador, primero quien necesita atención. En 768 y 1280 se ve un aviso: la app no tiene sesión en vivo en web. |

**Módulos nuevos**, solo para el entrenador:

| Módulo | Estado |
|---|---|
| **Asistente IA** | Sobre la rama `feature/ai-assistant-chat`. Suma tiempo de espera, cancelar y reintentar, que la rama no tiene. |
| **Administración** | Al 27/12, Panel, Usuarios, Accesos, Planes, Supervisión y Finanzas ya están en la app; Términos tiene solo backend y Soporte todavía nada ([plan](../../plans/2026-12-19-system-admin-module.md)). La propuesta reordena lo existente: menú agrupado en lugar de 8 pestañas, y selector en pantallas angostas. |

Sesión también tiene composición propia. La comparación A/B de Rendimiento parte de Base, con los botones y colores de la propuesta. Las notas del tablero lo indican en cada pantalla.

**Decidido (2026-12-24):** se unen KPIs y Gráficos en una vista, y entra la tarjeta «Menor cumplimiento», que no existe hoy en la app. Usa el endpoint de leaderboard ya disponible; el ranking completo sigue en Equipo.

## Qué cambió el 27/12

Se revisaron todas las pantallas en las cuatro direcciones con los hallazgos de la [comparación](../../reviews/2026-12-24-design-directions/README.md):

- **Sin documentación dibujada.** Los estados, las reglas y las notas pasaron a Anotaciones.
- **Una acción principal por vista** y controles de 44 px en el teléfono.
- **Solo datos que la app tiene.** Salieron el estado «Ausente», los KPIs inventados y los montos brutos.
- **Filtros plegados**, con el conteo de los que están aplicados.

| Pantalla | Base | Pista | Pulso |
|---|---|---|---|
| **Inicio** | Próxima sesión, resumen de equipos y cuotas | La hora en grande y la agenda del día | Ahora y después en un panel, la semana y lo pendiente |
| **Calendario** | Mes con resumen y próximos entrenamientos | Mes con el día elegido al lado | El día de hoy en una banda y el mes debajo |
| **Equipo** | Tabla | Agrupado por estado de la cuota | Para mirar y vienen bien, lado a lado |
| **Rendimiento** | Seis KPIs y grilla de gráficos | Cumplimiento primero y semanas en carriles | KPIs en una fila, evolución y menor cumplimiento lado a lado |
| **Historial** | Tabla | Agrupado por sesión (entrenador) o semana (corredor) | Un bloque por día, con barra de series por registro |
| **Asistencia** | Tabla y QR al costado | Sesiones a la izquierda y dos columnas de corredores | Conteo grande y una ficha por persona |
| **Finanzas** | Listado, vencimientos y gráfico al final | El mes en una banda, después vencimientos | Lo cobrado en grande, gráfico y cobros a la izquierda, lo que falta a la derecha |
| **Catálogo** | Lista y plan lado a lado | Un casillero por día; ejercicios por tipo | Ordenado por uso, con lo que no se usa aparte |
| **Perfil** | Pagos a la izquierda, datos a la derecha | Bandas, la membresía primero | Datos a la izquierda, membresía y mes a la derecha |
| **Sesión en vivo** | Todo en una card | El reloj ocupa la pantalla | Anillo de progreso |

**Segunda pasada: botones, color y distinciones.** Vale para las cuatro direcciones y se compara en la pantalla **Sistema visual** (grupo Referencia):

- **Siete niveles de botón** con todos sus estados. La forma cambia por dirección: píldora en Base, esquina firme de 7 px en Pista, 13 px en Pulso y 12 px en Paceron.
- **Un color fijo por grupo**, siempre con su nombre.
- **Presencial con relleno, asíncrona punteada**, también en el calendario y en los días de un plan.
- **Lo normal sin fondo.** El color queda para lo que pide atención: ámbar para pagos, decisiones y cumplimiento bajo; rojo para cancelar, rechazar y borrar.
- **Pestañas subrayadas**, para no confundirlas con botones.
- **Sesión, comparación y detalle rehechos**, con filas planas en lugar de cards dentro de cards.

**Tercera pasada: Pulso y Paceron.** Las dos direcciones que siguen en carrera se rehicieron casi por completo:

- **Una pregunta por pantalla**, contestada en el bloque de color de arriba. Es el único de la vista.
- **Lo que espera respuesta, junto.** En Inicio de Pulso, la cuota, la solicitud y el cruce de horario van en un solo bloque.
- **Sin cajas dentro de cajas** ni íconos que repiten el título.
- **Filtros siempre cerrados**, con el conteo y lo aplicado en un renglón.
- **Lo vencido en ámbar** en las cuatro direcciones; el rojo queda para lo rechazado o cancelado.
- **Teléfono con orden propio:** primero lo que se cobra o se paga, después las listas.

## Cobertura

Diez pantallas en las cuatro direcciones, con sus vistas, más Sistema visual como referencia, y Asistente IA y Administración solo en Paceron. El tablero muestra únicamente las que corresponden a cada rol.

Los datos son de ejemplo: Runners Mendoza (entrenador) y Atletas del Río (corredor). «Hoy» es el 1 de diciembre de 2026; Finanzas tiene el corte al 28 de noviembre.

## Qué decidir

1. Si la migración sigue Paceron tal como está o cambia alguna pantalla por la versión de otra dirección.
2. Si el corredor mantiene la misma estructura o necesita una jerarquía propia.
3. Qué se conserva del Home actual: carrusel de próximo entrenamiento, KPIs, racha, competencias, recientes.
4. Si la migración es completa o por etapas (una pantalla por vez).
5. Más adelante: si conviene **combinar varias pantallas mínimas en una sola** (por ejemplo, sesión y asistencia en el mismo flujo).

## Archivos

- `index.html` — tablero de revisión.
- `board.css` — estilos del tablero.
- `variant-base.html`, `variant-pista.html`, `variant-pulso.html`, `variant-paceron.html` — hosts de cada dirección.
- `paceron-data.js`, `screens-paceron.js`, `paceron.css` — la propuesta; carga Base y reemplaza lo que rediseña.
- `screens-paceron-daily.js`, `paceron-daily.css` — Calendario y Asistencia de la propuesta.
- `screens-paceron-assistant.js`, `screens-paceron-admin.js`, `paceron-modules.css` — Asistente IA y Administración.
- `screens-paceron-catalog.js`, `paceron-catalog.css` — Catálogo de la propuesta. La selección viaja en la dirección (`item`, `day`).
- `screens-paceron-competitions.js`, `paceron-competitions.css` — Competencias y su alta.
- `paceron-side.css` — barra lateral de la propuesta. `side=mini` en la dirección la fuerza compacta.
- `system.js`, `system.css` — Sistema visual: botones con sus estados, etiquetas y colores.
- `core.css` — tokens, shell, topbar, drawer y primitivas compartidas.
- `shell.js` — navegación, roles, temas y registro de pantallas.
- `session-live.js`, `session-live.css` — Sesión en vivo de las cuatro direcciones, y las piezas para anotaciones y filtros plegados.
- `catalog-create.js` — piezas y altas del catálogo que comparten las direcciones.
- `screen-meta.js` — qué pantallas y vistas existen y para qué rol; `hideIn` oculta una vista en una dirección y `onlyIn` limita una pantalla a las que la tienen.
- `<área>.css` / `<área>-data.js` / `screens-<dirección>-<área>.js` — calendario, equipo, rendimiento, catálogo, historial, asistencia, finanzas, perfil y sesión.
- `assets/` — logo y tipografía, copiados porque `file://` bloquea archivos de carpetas superiores.

## Tokens y superficies

Los mockups usan la paleta de la app, salvo el fondo claro: `#e4e6e0` en Base, `#eaece6` en Paceron y `#cbd5e1` en la app.

- **Lima `#8cc63e` = relleno de marca.** Va en CTAs, chips y bloques pequeños con tinta `#111518`; nunca como fondo de un bloque grande. **Acento sobre claro:** texto, íconos, subrayado de navegación, bordes de selección y anillo de foco usan `--accent-line` (`--accent-deep #3c6b12` en claro, lima en oscuro), porque la lima pura sobre blanco no llega a 3:1. **Trazos de datos:** líneas, rutas, anillos, barras y puntos usan `--chart-line` (mismo criterio).
- **Verde `green-*` = superficie.** El hero de próximo entrenamiento, la hora del hero y el cronómetro usan `green-100/200` con texto `green-900` en claro, y `green-900/950` con texto `green-50/100` en oscuro. La lima vuelve a aparecer como acento encima de esa superficie.
- **Fondo claro = `paper #e4e6e0`, un gris neutro con sesgo verde; oscuro = `ink #020617`.** Paceron lo aclara a `#eaece6`. El claro no usa la familia slate: superficies `#fdfdfb` / `#f0f2ed` / `#dde1d8`, texto `#1d211b` / `#565d50` y líneas `rgba(40,48,36,.16)` / `.30`. En oscuro se mantienen `#0f172a` / `#1e293b` / `#334155`, `#f8fafc` / `#94a3b8` y las líneas slate.
- **Tintes de marca:** `--primary-tint #dcec9e` para chips y badges fuertes, `--primary-tint-subtle #eef3dc` para tabs, filas y estados seleccionados, con tinta `--on-primary-tint #3c6b12`.
- **Semánticos:** un ámbar (`amber-50/900` claro, `amber-400` con tinte al 14 % oscuro), un rosa/rojo para cancelado y error, y un esmeralda para aprobado. Sin ámbares inventados por pantalla.
- **Tarjetas:** nivel 1 con superficie y hairline, sin sombra; anidado con `surface-2` y hairline. La sombra queda para Home, dropdowns y modales.
- **Tipografía:** system sans para todo; Orbitron solo en títulos, entre 20 y 24 px y con tracking cercano a `-.02em`. Horas, cifras y etiquetas no llevan Orbitron. Piso de 11 px para texto funcional.
- **Estados:** un único anillo de foco de 2 px con offset (`--accent-line`: verde profundo en claro, lima en oscuro); hover, active y disabled consistentes en botones y controles.

## Criterios de craft

Reglas que valen para las cuatro direcciones y para cualquier pantalla nueva.

**Superficies.** Ningún bloque de contenido queda solo por el margen: o tiene borde (`--line` / `--line-strong`) o cambia de superficie contra su padre. El margen se reserva para separar secciones, no para definir contenedores. Los asides, paneles laterales y bloques dentro de cards siguen la misma regla (`--surface` propio, tinte de marca o `.card`), sin sombras pesadas ni bordes decorativos.

**Acciones.** `btn-primary` es la única acción principal por vista. Le siguen `btn-tonal` (importante), `btn-ghost` (alternativa, con borde) y `btn-quiet` (salir, limpiar, exportar). Dentro de un aviso de pago va `btn-on-warn`, ámbar lleno. Para borrar, `btn-quiet is-danger` pide y `btn is-danger` confirma.

**Advertencia.** Un solo juego de tokens: `--warn` (tinta), `--warn-line` (borde) y `--warn-tint` (superficie). Los bloques de cuota, cruce de horario, calidad y borrado comparten esa receta; no se inventan ámbares nuevos por pantalla.

**Contraste.** Lima `#8cc63e` solo como relleno; el acento textual y los trazos finos usan `--accent-line`/`--chart-line` para superar 3:1 sobre las superficies claras. Orbitron solo en títulos de 20 px o más (en horas y cifras chicas se vuelve ilegible). Textos funcionales de 11 px o más. `--muted` da 5.15:1 sobre `surface-3` y 5.42:1 sobre `paper`; `--control-line` dibuja el borde de cualquier control secundario y `--line-strong` el de contenedores; si algo se lee como "flotando" en oscuro, se sube el borde antes de agregar relleno.

**Movimiento y ancho.** Sin bordes de acento laterales: el énfasis va por tinte de fondo y color de texto. `prefers-reduced-motion` respetado. Responsive real: 390, 768 y 1280 verificados en las cuatro direcciones, sin scroll horizontal.
