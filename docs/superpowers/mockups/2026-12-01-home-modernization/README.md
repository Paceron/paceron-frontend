# Paceron · revisión de interfaz

Herramienta de revisión para decidir la dirección visual de Paceron y el alcance de una futura migración. **No contiene código de producción**: son artefactos estáticos con datos de ejemplo.

## Cómo abrirlo

Abrir `index.html` en el navegador (funciona con `file://`, todo está autocontenido en esta carpeta).

El tablero tiene:

- **Dirección**: Base / Pista / Pulso / Paceron, en un selector segmentado. La activa se lleva el lima y su tinte.
- **Pantalla**: las diez pantallas principales, agrupadas por área en una tira de chips con scroll horizontal.
- **Vista**: mes/semana/día, corredores/grupos/competencias, cobros/pagos, previo/en vivo/revisión, etc. Aparece como una fila de subrayado solo cuando la pantalla tiene vistas, y las notas cambian con la vista.
- **Rol**: entrenador / corredor. Filtra pantallas y vistas que no aplican.
- **Tema**: día / noche. Al cambiar de dirección se aplica su tema por defecto y el cromo del tablero sigue ese tema.
- **Ancho**: 390 / 768 / 1280. El tablero escala el iframe y muestra tamaño y escala en la cabecera del stage; el ancho inicial sale del viewport (390 en mobile, 768 en tablet, 1280 en desktop).
- **Modo foco**: abre el mockup 1:1, full-bleed y con scroll vertical. La barra superior permite cambiar dirección, interfaz, vista, rol, tema y viewport sin salir del foco, y suma **Ajustar / 100%** para escalar o ver tamaño real. El marco de dispositivo aparece solo con el viewport del navegador por encima de 768; en mobile y tablet va a sangre. El tablero queda sincronizado al cerrar. Se cierra con el botón o Esc.
- **Notas**: al costado en desktop, colapsadas y arriba del stage en pantallas angostas. En foco hay un botón **Notas** con la tesis de la dirección y qué mirar en la vista.
- **Abrir en pestaña**: para revisar el ancho real, sin escalado.

El hash guarda dirección, pantalla, vista, rol, tema y ancho: recargar o compartir la URL restaura el estado, y un cambio manual del hash también lo actualiza. El foco se comporta como un diálogo modal: fondo `inert`, Tab y Shift+Tab quedan atrapados, Esc cierra aunque un select tenga foco, el foco vuelve al botón que lo abrió y una salida de pantalla completa cierra el foco en un solo paso. El estado se anuncia en una sola línea, y el anillo de foco es el mismo en el tablero y en el foco.

## Las tres direcciones

| | Base | Pista | Pulso |
|---|---|---|---|
| Qué es | El diseño actual, adaptado a los tres anchos | Operación y agenda | Momentum deportivo |
| Tema | Claro primero | Oscuro | Oscuro |
| Cuándo | Si se busca continuidad y el menor riesgo de migración | Si el entrenador abre la app y necesita saber qué pasa ahora | Si se quiere una versión más energética, sobre todo para el corredor |

**Base** conserva el lenguaje que ya existe: topbar clara, cards con borde tenue, iconos con badge lima, Orbitron en los títulos y tablas para lo denso. Es la opción familiar.

**Pista** reorganiza el Home alrededor del tiempo: bloque lima con la hora, hechos de la sesión, agenda en carriles y un margen con el pulso del equipo. Menos tarjetas, más ritmo horizontal.

**Pulso** mide actividad: una línea de siete días arriba, el próximo entrenamiento dominante y métricas al costado. Es la más deportiva y la que más depende de datos reales para no quedar decorativa.

## La propuesta: Paceron

La cuarta dirección aplica [`DESIGN.md`](../../../../DESIGN.md), que salió de [comparar las otras tres](../../reviews/2026-12-24-design-directions/README.md): Base como esqueleto, la composición de Pista y el orden de Pulso. Muestra solo datos que la app ya recibe; `paceron-data.js` indica de dónde sale cada uno.

| Pantalla | Qué cambia |
|---|---|
| **Inicio** | La próxima sesión y su acción primero, la semana completa y lo secundario al costado. La acción depende de dónde se usa: en web, asistencia; en la app, iniciar. |
| **Calendario** | Mes con el detalle del día al lado, sin modal. Lo que no entra se cuenta y se avisa cuando dos presenciales se superponen. |
| **Asistencia** | La sesión de ahora a un toque, primero quienes faltan confirmar y el QR a la vista en desktop. Solo «Asistió» y «Sin confirmar»: la app no tiene «Ausente», aunque las otras direcciones lo muestren. |
| **Corredores** | Tabla con cuota, sesiones, distancia y cumplimiento, y vencidos arriba. El corredor ve solo nombre, antigüedad y grupo. |
| **Rendimiento** | KPIs y gráficos en una sola vista, con los filtros cerrados. Por eso no tiene la vista «Gráficos». |
| **Sesión en vivo** | Mirar en 390. Reloj, distancia y controles sin scroll; para el entrenador, primero quien necesita atención. En 768 y 1280 se ve un aviso: la app no tiene sesión en vivo en web. |

**Módulos nuevos**, solo para el entrenador:

| Módulo | Estado |
|---|---|
| **Asistente IA** | Sobre la rama `feature/ai-assistant-chat`. Suma tiempo de espera, cancelar y reintentar, que la rama no tiene. |
| **Administración** | Al 27/12, Panel, Usuarios, Accesos, Planes, Supervisión y Finanzas ya están en la app; Términos tiene solo backend y Soporte todavía nada ([plan](../../plans/2026-12-19-system-admin-module.md)). La propuesta reordena lo existente: menú agrupado en lugar de 8 pestañas, y selector en pantallas angostas. |

El resto se hereda de Base y todavía no sigue `DESIGN.md`; las notas del tablero lo avisan en cada pantalla.

**Decidido (2026-12-24):** se unen KPIs y Gráficos en una vista, y entra la tarjeta «Menor cumplimiento», que no existe hoy en la app. Usa el endpoint de leaderboard ya disponible; el ranking completo sigue en Equipo.

## Cobertura

Diez pantallas, cada una en las tres direcciones originales:

1. **Inicio** — entrenador y corredor.
2. **Calendario** — mes, semana, día y detalle del día; filtros equipo/grupo, cruces y cancelaciones.
3. **Equipo** — identidad, roster con búsqueda, leaderboard, grupos (solo entrenador) y competencias.
4. **Rendimiento** — métricas (KPIs, radar, gráficos), filtros y calidad, comparación A/B y exportación, con lo que cambia por rol.
5. **Catálogo** — planes, sesiones y ejercicios (solo entrenador): detalle del plan con días, uso directo de sesiones en planes y de ejercicios en sesiones, búsqueda y selección múltiple, borrado con aviso y altas separadas del contenido (pantalla propia para plan y sesión, modal para ejercicio).
6. **Historial** — pestaña de Entrenamientos para los dos roles: filtros por equipo, grupo, fecha, ejercicio y corredor, filas por sesión + corredor con series, menú, selección múltiple y estados; comparación con promedio (la sesión de hoy no suma), gráfico y detalle por serie.
7. **Asistencia** — elegir sesión y registrar; QR, PDF y compartir.
8. **Finanzas** — cobros y pagos: pestañas, ventana de 6 meses, deuda y vencimientos, comprobantes.
9. **Perfil** — identidad y rol activo, membresía del entrenador (Mercado Pago, tier, cuota), historial de pagos, datos personales, dirección, contacto, accesos y bajas.
10. **Sesión** — previo (sala de espera, Play, cerrada o Registro), en vivo (mapa, serie, cronómetro, GPS, saltear, cierre y sincronización) y revisión (series planificadas vs. registradas, edición, validaciones y resumen del entrenador).

Los datos son de ejemplo: Runners Mendoza (entrenador) y Atletas del Río (corredor), diciembre 2026.

## Iteración de flujos

La primera entrega comparó direcciones visuales. La segunda alineó cada pantalla con su flujo real, sin perder información. La tercera auditó las diez pantallas en las tres direcciones, ambos roles y 390/768/1280: superficies, jerarquía, controles, estados y tipografía, con capturas y el detector de craft en cero. La cuarta pasó el tema claro a un gris neutro con sesgo verde y generalizó los límites de sección: bandas y paneles de Pista y Pulso —Inicio, Sesión y Perfil— pasan a superficie propia, y las grillas se densifican para no dejar celdas vacías. La quinta separó los trazos finos de la lima de marca con `--chart-line` para que gráficos, mapas y anillos se lean sobre claro, y alineó la selección de Planes y Sesiones con la vista previa que muestran.

- **Asistencia**: los dos estados reales (elegir sesión y registrar) y una alternativa a la cascada de tres selects en cada dirección.
- **Calendario**: filtros de equipo y grupo, detalle del día con todas las asignaciones, acciones por rol, cruces de horario y sesiones canceladas.
- **Catálogo**: las tres pestañas reales —Planes, Sesiones y Ejercicios— sin filtros ni importación, que no existen en el producto. Los planes muestran días y sesiones, y su detalle suma chips, resumen, sesiones incluidas y días en lista o calendario; el alta arma cada día con su sesión, presencial, horario y ubicación (un día sin actividades es descanso). Las sesiones traen sus ejercicios por rol, el uso directo en planes y el borrado que lista esos planes y pide confirmar. Los ejercicios se buscan por nombre, muestran tipo y uso en sesiones, y suman selección múltiple para clonar, adjuntar a una sesión o eliminar en bloque con aviso. Las altas ya no viven como bloques permanentes dentro de la biblioteca: plan y sesión tienen una pantalla propia con formulario, resumen y cancelar/crear; el ejercicio se abre en un modal sobre la grilla. Asignar un plan o una sesión se hace desde el calendario del grupo («Estampar plan»), no desde el catálogo.
- **Equipo**: encabezado con estado y acciones, búsqueda y filtro de roster, solicitudes de ingreso, leaderboard y acciones de grupos y competencias.
- **Finanzas**: pestañas Cobros/Pagos según rol, ventana de 6 meses con sus flechas, deuda por período, vencimientos con pago, neto por cobro y comprobante solo de los pagos aprobados; estados de carga, vacío y error.
- **Historial**: los filtros y el orden reales, filas por sesión + corredor (no por serie), menú con comparar/seleccionar/eliminar, modo selección y borrado en lote, carga paginada y estados. La comparación suma sus propios filtros de rango/tipo/equipo, promedio que excluye la sesión de hoy sin terminar, exportación CSV/PDF y el detalle por ejercicio y serie (objetivo, desviación, series extra, "Sin objetivo").
- **Sesión**: el flujo completo en tres vistas. El previo es un embudo de estados (sala de espera solo presencial, Play nativo, cerrada por el entrenador, o Registro de Sesión cuando ya hay `runner_session`), con participantes y entrenador para el entrenador y GPS/QR/asistencia para el corredor; el registro en vivo es exclusivo de la app nativa y suma mapa, series bloqueadas por orden, cronómetro, GPS, pausa/saltear/finalizar por deslizamiento, mantener para cancelar, persistencia local y sincronización con reintento; el entrenador ve participantes con estado, registros, mensajes y el cierre que afecta a todos. La revisión es una sola pantalla para dueño y entrenador: filas por serie con estado, edición por serie y por lote, tiempos/fechas/distancias con sus validaciones, trayectoria, metadatos, salida sin guardar y el resumen de la sesión con acceso a cada registro.
- **Rendimiento**: el flujo real del dashboard. Pestañas Métricas (KPIs y Gráficos) y Comparación; filtros en borrador —nada consulta hasta «Filtrar»— con panel de Calidad en pestañas y minimizado por defecto; seis KPIs de la paleta con objetivo (ritmo, esperado, delta, cumplimiento, consistencia, mejor tiempo cumplido); radar de cinco ejes con sus barritas; grilla de gráficos con previews, maximizar todos y granularidad en la evolución; comparación A/B con fechas propias, delta y velocidad por serie; exportación CSV (con ejercicio elegido) y PDF con captura. El ranking no vive acá: está en Equipo › Leaderboard. El corredor no elige corredor, no ve ranking y la comparación por período está apagada para miembros.
- **Perfil**: identidad con foto y switch de rol (corredor / entrenador con tier, o CTA de activación que pide conectar Mercado Pago), panel de membresía solo con el entrenador activo (estado de MP, tier y próxima cuota), tarjeta de Finanzas o Historial de pagos, datos personales, dirección y contacto completos, accesos a contraseña (en Editar datos), Ajustes y cierre de sesión, y bajas de entrenador y cuenta. El alias de pagos, que es legado, ya no se muestra; el perfil solo informa el estado de MP, sin acción de reconexión.

## Qué decidir

1. Qué dirección tomamos como base para la migración.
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
- `core.css` — tokens, shell, topbar, drawer y primitivas compartidas.
- `shell.js` — navegación, roles, temas y registro de pantallas.
- `screen-meta.js` — qué pantallas y vistas existen y para qué rol; `hideIn` oculta una vista en una dirección y `onlyIn` limita una pantalla a las que la tienen.
- `<área>.css` / `<área>-data.js` / `screens-<dirección>-<área>.js` — calendario, equipo, rendimiento, catálogo, historial, asistencia, finanzas, perfil y sesión.
- `assets/` — logo y tipografía, copiados porque `file://` bloquea archivos de carpetas superiores.

## Tokens y superficies

Los mockups usan la paleta de la app, salvo el fondo claro: `#e4e6e0` acá y `#cbd5e1` en la app.

- **Lima `#8cc63e` = relleno de marca.** Va en CTAs, chips y bloques pequeños con tinta `#111518`; nunca como fondo de un bloque grande. **Acento sobre claro:** texto, íconos, subrayado de navegación, bordes de selección y anillo de foco usan `--accent-line` (`--accent-deep #3c6b12` en claro, lima en oscuro), porque la lima pura sobre blanco no llega a 3:1. **Trazos de datos:** líneas, rutas, anillos, barras y puntos usan `--chart-line` (mismo criterio).
- **Verde `green-*` = superficie.** El hero de próximo entrenamiento, la hora del hero y el cronómetro usan `green-100/200` con texto `green-900` en claro, y `green-900/950` con texto `green-50/100` en oscuro. La lima vuelve a aparecer como acento encima de esa superficie.
- **Fondo claro = `paper #e4e6e0`, un gris neutro con sesgo verde; oscuro = `ink #020617`.** El claro no usa la familia slate: superficies `#fdfdfb` / `#f0f2ed` / `#dde1d8`, texto `#1d211b` / `#565d50` y líneas `rgba(40,48,36,.16)` / `.30`. En oscuro se mantienen `#0f172a` / `#1e293b` / `#334155`, `#f8fafc` / `#94a3b8` y las líneas slate.
- **Tintes de marca:** `--primary-tint #dcec9e` para chips y badges fuertes, `--primary-tint-subtle #eef3dc` para tabs, filas y estados seleccionados, con tinta `--on-primary-tint #3c6b12`.
- **Semánticos:** un ámbar (`amber-50/900` claro, `amber-400` con tinte al 14 % oscuro), un rosa/rojo para cancelado y error, y un esmeralda para aprobado. Sin ámbares inventados por pantalla.
- **Tarjetas:** nivel 1 con superficie y hairline, sin sombra; anidado con `surface-2` y hairline. La sombra queda para Home, dropdowns y modales.
- **Tipografía:** system sans para todo; Orbitron solo en títulos, entre 20 y 24 px y con tracking cercano a `-.02em`. Horas, cifras y etiquetas no llevan Orbitron. Piso de 11 px para texto funcional.
- **Estados:** un único anillo de foco de 2 px con offset (`--accent-line`: verde profundo en claro, lima en oscuro); hover, active y disabled consistentes en botones y controles.

## Criterios de craft

Reglas que valen para las tres direcciones y para cualquier pantalla nueva.

**Superficies.** Ningún bloque de contenido queda solo por el margen: o tiene borde (`--line` / `--line-strong`) o cambia de superficie contra su padre. El margen se reserva para separar secciones, no para definir contenedores. Los asides, paneles laterales y bloques dentro de cards siguen la misma regla (`--surface` propio, tinte de marca o `.card`), sin sombras pesadas ni bordes decorativos.

**Acciones.** `btn-primary` es la única acción principal por vista; `btn-ghost` es el secundario estándar y siempre lleva superficie propia (`--surface`) con borde `--control-line`, para no fundirse con el bloque que lo contiene. Sobre un fondo de advertencia el secundario es `btn-on-warn`: fondo sólido, borde y texto ámbar — nunca un ghost gris sobre ámbar. Las acciones destructivas dentro de un panel usan `is-danger` (rosa en borde, texto y tinte), también cuando son secundarias (`ss-btn-ghost.is-danger`).

**Advertencia.** Un solo juego de tokens: `--warn` (tinta), `--warn-line` (borde) y `--warn-tint` (superficie). Los bloques de cuota, cruce de horario, calidad y borrado comparten esa receta; no se inventan ámbares nuevos por pantalla.

**Contraste.** Lima `#8cc63e` solo como relleno; el acento textual y los trazos finos usan `--accent-line`/`--chart-line` para superar 3:1 sobre las superficies claras. Orbitron solo en títulos de 20 px o más (en horas y cifras chicas se vuelve ilegible). Textos funcionales de 11 px o más. `--muted` da 5.15:1 sobre `surface-3` y 5.42:1 sobre `paper`; `--control-line` dibuja el borde de cualquier control secundario y `--line-strong` el de contenedores; si algo se lee como "flotando" en oscuro, se sube el borde antes de agregar relleno.

**Movimiento y ancho.** Sin bordes de acento laterales: el énfasis va por tinte de fondo y color de texto. `prefers-reduced-motion` respetado. Responsive real: 390, 768 y 1280 verificados en las tres direcciones, sin scroll horizontal.
