---
name: Paceron
description: Gestión de equipos de running para entrenadores, y actividad deportiva para corredores
colors:
  primary: "#8cc63e"
  on-primary: "#111518"
  accent-deep: "#3c6b12"
  primary-tint: "#dcec9e"
  primary-tint-subtle: "#eef3dc"
  on-primary-tint: "#3c6b12"
  tonal-light: "#d3e5bb"
  on-tonal-light: "#28480b"
  tonal-dark: "#2b4420"
  on-tonal-dark: "#d3eeae"
  hero: "#12402b"
  on-hero: "#f3faf5"
  paper: "#eaece6"
  surface-light: "#fdfdfb"
  surface-light-2: "#f0f2ed"
  surface-light-3: "#dde1d8"
  text-light: "#1d211b"
  muted-light: "#565d50"
  ink: "#020617"
  surface: "#0f172a"
  surface-2: "#1e293b"
  surface-3: "#334155"
  text-dark: "#f8fafc"
  muted-dark: "#94a3b8"
  warn-light: "#b45309"
  warn-dark: "#fbbf24"
  danger-light: "#be123c"
  danger-dark: "#fb7185"
  ok-light: "#047857"
  ok-dark: "#34d399"
  warn-solid-light: "#92400e"
  warn-solid-dark: "#fbbf24"
  danger-solid-light: "#dc2626"
  danger-solid-dark: "#e11d48"
  group-1: "#2563eb"
  group-2: "#7c3aed"
  group-3: "#0e7490"
  group-4: "#a21caf"
  admin: "#4f46e5"
  admin-tint-light: "#e0e7ff"
  admin-tint-dark: "#272463"
typography:
  display:
    fontFamily: "Orbitron_700Bold"
    fontSize: "24px"
    fontWeight: 700
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 700
  title:
    fontFamily: "system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 700
  body:
    fontFamily: "system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
  label:
    fontFamily: "system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 600
  caption:
    fontFamily: "system-ui, sans-serif"
    fontSize: "11px"
    fontWeight: 400
  figure:
    fontFamily: "system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 700
    fontFeature: "tnum"
rounded:
  md: "8px"
  lg: "12px"
  xl: "16px"
  full: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "20px"
  2xl: "24px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.lg}"
    height: "44px"
    padding: "0 16px"
  button-tonal:
    backgroundColor: "{colors.tonal-light}"
    textColor: "{colors.on-tonal-light}"
    rounded: "{rounded.lg}"
    height: "44px"
    padding: "0 16px"
  tab-active:
    textColor: "{colors.text-light}"
    height: "44px"
    padding: "0 14px"
  card:
    backgroundColor: "{colors.surface-light}"
    textColor: "{colors.text-light}"
    rounded: "{rounded.xl}"
    padding: "16px"
  input:
    rounded: "{rounded.lg}"
    height: "48px"
    padding: "0 16px"
---

# Design System: Paceron

> **Estado: aplicado en la app.** Lo que falta está en [Pendiente de migrar](#pendiente-de-migrar). Sale de la [revisión de las tres direcciones](docs/superpowers/reviews/2026-12-24-design-directions/README.md) y se ve aplicado en la dirección **Paceron** de los [mockups](docs/superpowers/mockups/2026-12-01-home-modernization/README.md). Ante una contradicción con `docs/STYLE_CONTRACT.md`, manda este documento.

## Overview

**Creative North Star: "La planilla del entrenador"**

Paceron se usa parado al costado de una pista, entre dos series, o de noche en una computadora armando la semana. Como una buena planilla, muestra primero qué pasa ahora, deja registrar sin buscar y ordena mucha información sin adornarla. La energía deportiva la ponen la marca y los datos, no la decoración.

La base es **el lenguaje actual de la app** (Base): superficies claras, cards con borde tenue y tablas para lo denso. Sobre esa base se suman dos cosas ya probadas en los mockups:

- **De Pista, la composición:** la próxima sesión manda en Inicio, y en desktop una columna lateral lleva lo secundario.
- **De Pulso, el orden:** en asistencia, la próxima sesión primero; en rendimiento, los datos antes que los filtros.

El entrenador es el usuario principal. El corredor comparte el sistema visual, pero su Inicio tiene jerarquía propia: próxima sesión, sus números y su semana.

**Key Characteristics:**
- Lo que pasa ahora arriba, con su acción al lado.
- Lima escasa: señala la acción principal.
- Datos densos y legibles, alineados en columnas.
- Superficies planas separadas por borde o tono.
- Cada ancho tiene su propia distribución.

## Colors

Neutros con sesgo verde en claro, azul tinta en oscuro, y una sola lima de marca que marca dónde actuar.

### Primary
- **Lima Paceron** (`primary`): relleno de la acción principal, chips y bloques chicos, siempre con tinta `on-primary`. Sobre superficie oscura también sirve como texto y trazo.
- **Verde profundo** (`accent-deep`): reemplaza a la lima en claro para texto, íconos, bordes de selección, foco y líneas de gráficos.
- **Tintes de lima** (`primary-tint`, `primary-tint-subtle`): badges y filas seleccionadas.
- **Tonal** (`tonal-*`): botones importantes que no son el principal.
- **Verde de sesión** (`hero`, `on-hero`): fondo del bloque que identifica la sesión o el dato principal de la pantalla. Es la única superficie grande con color, igual en claro y en oscuro, y hay una sola por pantalla.

### Neutral
- **Claro:** `paper` de fondo, `surface-light` para cards, `surface-light-2` para lo anidado, `text-light` y `muted-light` para texto.
- **Oscuro:** `ink` de fondo, `surface` para cards, `surface-2` para lo anidado, `text-dark` y `muted-dark` para texto.

### Semánticos
- **Advertencia** (`warn-*`): algo espera una decisión o un pago (cuota vencida o por vencer, solicitud, cruce de horario) y cumplimiento bajo.
- **Peligro** (`danger-*`): cancelado, rechazado, error, borrar. No se usa para juzgar el rendimiento de una persona.
- **Correcto** (`ok-*`): aprobado, al día, sincronizado.

### Grupos
Cada grupo tiene un color fijo (`group-1` a `group-4`) en todas las pantallas: un cuadradito delante del nombre, o su tinte en el avatar y el calendario. Ninguno es verde, ámbar ni rojo, para que un grupo no parezca un estado.

### Etapas de una sesión
Entrada en calor en naranja, ejercicio principal en el verde de la marca y vuelta a la calma en azul (`SESSION_ROLE_META`), en el catálogo, los planes y lo que ve el corredor. El ícono sigue diciendo el tipo de ejercicio. El naranja nunca va en una etiqueta de estado, para que no se lea como advertencia.

### Medallas
Bronce, plata y oro son la única excepción a la paleta: van solo dentro de una medalla o una copa (`achievements/medal.jsx`), siempre sobre el verde o en gris si falta ganarla. Un día de racha sin completar es ámbar, nunca rojo.

### Modo administración
- **Índigo** (`admin`): franja que avisa que se está en modo administración. Su tinte marca la sección y la fila elegidas. No se usa fuera de ese modo, y adentro la acción principal sigue siendo lima.

El color nunca va solo: siempre lo acompaña un texto o un ícono.

### Named Rules
**The Lima Rellena Rule.** En claro, la lima es relleno y nunca texto ni trazo: sobre blanco da 2,05:1. El verde profundo da 6,24:1 sobre card y 5,34:1 sobre fondo.

**The Una Acción Rule.** Hay un solo botón lima por vista. Si dos compiten, uno es tonal.

**The Lo Normal Calla Rule.** El estado esperado ("Al día", "Asistió") va con punto y texto, sin fondo. El fondo de color queda para la excepción: así, en una lista de veinte filas se ven primero las dos que necesitan algo.

## Typography

**Display Font:** Orbitron Bold. **Body Font:** la del sistema.

Orbitron es la voz de la marca y aparece poco. Todo lo que se lee o se compara va en la fuente del sistema.

### Hierarchy
- **Display** (700, 20 a 24 px): título de pantalla, uno por pantalla.
- **Headline** (700, 20 px): nombre de la sesión o del equipo dentro de una pantalla.
- **Title** (700, 16 px): título de card o sección.
- **Body** (400, 14 px): texto general y filas.
- **Label** (600, 12 px): rótulos, encabezados de tabla y badges.
- **Caption** (400, 11 px): metadatos. Es el tamaño mínimo.
- **Figure** (700, 20 px o más, cifras tabulares): KPIs, montos y tiempos.

En la sesión en vivo la escala cambia: cronómetro cerca de 72 px y distancia cerca de 48 px. Se lee corriendo y al sol.

### Named Rules
**The Orbitron Escaso Rule.** Orbitron solo en títulos de 20 px o más. Nunca en horas, cifras, botones ni rótulos.

**The Piso de 11 Rule.** Ningún texto baja de 11 px, tampoco las iniciales de un avatar.

## Layout

El ancho máximo del contenido es 1280 px, con márgenes de 16 px. El corte entre shell angosto y ancho es 1024 px (`BREAKPOINTS.lg`), decidido en JS con `useIsNarrowWeb()`.

| Ancho | Distribución |
|---|---|
| **390** | Una columna. La acción principal entra en la primera pantalla. Tablas como filas de dos líneas. Filtros en una hoja. |
| **768** | Diseño propio: dos columnas para KPIs y formularios. No es el de 390 estirado. |
| **1280** | Contenido (8/12) más columna lateral (4/12). Tablas con columnas útiles. Lista y detalle a la vez. |

**Patrones por tipo de pantalla**

- **Inicio:** próxima sesión con hora y acción, el resto del día al costado, resumen debajo. Entre ambos, un solo bloque ámbar con lo que espera un pago o una respuesta (lo adeudado, la cuota, solicitudes, cruces); sin pendientes, no aparece. Racha, logros y competencias van al final.
- **Calendario:** el detalle del día acompaña al mes en 1280 y va debajo en angosto, sin modal. Una cancelada queda visible y tachada.
- **Registro** (asistencia): primero lo que falta, y los cambios sin guardar en una barra fija al pie con su botón.
- **Listas de gestión** (corredores, pagos, historial): búsqueda y filtros en una línea, tabla en ancho. Si varias filas comparten fecha, se escribe una sola vez.
- **Finanzas:** cobrado, adeudado y rechazado en el bloque de color; tabla de cobros a la izquierda y lo que falta cobrar a la derecha. Lo vencido en ámbar, lo rechazado en rojo. En Suscripciones, el corredor ve primero lo que tiene que pagar y el entrenador su plan al costado de sus equipos.
- **Mi progreso:** la racha con sus tres meses en el bloque verde, después volumen por semana, marcas y la medalla más cercana. Una medalla que falta dice cuánto falta, no solo que está bloqueada.
- **Notificaciones:** arriba lo que espera una respuesta, con su acción; abajo los avisos por cercanía (Hoy, Ayer, Esta semana, Antes). Se puede mirar lo del otro rol sin cambiar de rol.
- **Grupos:** una card a lo ancho por grupo, con cuatro datos y sus corredores ordenados del que menos cumple al que más.
- **Competencias:** la estructura de lista y detalle. El corredor ve primero su puesto y cuánto le falta para el de arriba; el entrenador, el avance del plazo o el trazado. Participantes, ranking e intentos van en una sola lista.
- **Perfil:** pagos y plan en una franja, datos por tema y las bajas al final, en renglones.
- **Lista y detalle** (planes, sesiones, ejercicios): lista con scroll propio y detalle fijo en 1280; en 390, tocar abre otra pantalla. Lo elegido abre con el bloque verde, su nombre y sus acciones. Un plan se ve por semanas y una sesión, por un bloque de color por etapa.
- **Constructor** (plan, sesión): catálogo, lista armada y vista previa. Conserva el arrastre actual ([guía](docs/DRAG_AND_DROP_GUIDE.md)).
- **Análisis:** KPIs y gráficos en una sola vista, sin subpestañas. Los filtros arrancan cerrados y muestran cuántos hay aplicados. El entrenador ve al costado a quienes tienen menor cumplimiento, con acceso al listado completo. Los cinco ejes del perfil van en un radar, para ver la forma, y en barras con su dato crudo.
- **Conversación** (asistente, soporte): listado al costado en 1280 y en pantalla aparte en angosto. Texto a 720 px de ancho como máximo. Si la respuesta tarda, se muestra el tiempo y se puede cancelar; si falla, la pregunta no se pierde.
- **Módulo con muchas secciones** (administración): menú lateral agrupado en ancho y selector en angosto. Más de seis pestañas no van en una barra.
- **Portada e ingreso:** la excepción a la escasez de color. La firma es una pista vista de arriba con tres corredores a distinto ritmo (`TrackField`) sobre el verde de la dirección; la portada suma una franja lima entera para quien corre. Cada tramo entra al asomar y se va al salir de la vista (`components/home/landing/stage.jsx`), con muestras de la app en lugar de íconos con texto. Ingreso, registro y recuperación comparten `AuthShell`: la pista al costado en ancho y como franja en el teléfono. El registro va en tres pasos.
- **Sesión en vivo** (solo app nativa): una pantalla sin scroll, controles de 72 px al alcance del pulgar, mapa y series en hojas.

Separación: 8 a 12 px dentro de un grupo, 16 px dentro de una card, 20 a 24 px entre secciones.

### Named Rules
**The Hueco Cero Rule.** Si en 1280 una fila tiene un dato a cada extremo y vacío en el medio, falta información útil o sobra ancho. Agregar columnas o limitar el ancho.

**The Nada Oculto Rule.** Si algo no entra, se avisa cuánto falta ("+2 más"). Un día con tres asignaciones nunca parece tener una.

## Elevation & Depth

Plano por defecto. La profundidad sale del tono (fondo, card, anidado) y de un borde fino, no de sombras.

- **Card:** borde de 1 px, sin sombra.
- **Anidado:** cambia a la superficie siguiente, sin otra card con borde adentro.
- **Lo que flota** (menús, modales, toasts): sombra.

### Named Rules
**The Solo Flota Rule.** Si no se superpone a otro contenido, no lleva sombra.

## Shapes

- **Píldora** (`full`): badges, modalidad y avatares. Informa, no se toca.
- **16 px** (`xl`): cards y modales.
- **12 px** (`lg`): botones, inputs y selects.
- **8 px** (`md`): controles chicos dentro de otro.

La forma separa lo que se toca de lo que informa: un botón nunca es píldora y un badge siempre lo es.

Sin franjas de color al costado de una card: el énfasis va en el fondo y el texto.

## Components

Usar siempre el componente existente antes de crear otro.

### Buttons
Siete niveles, para que la importancia se vea antes de leer:

| Nivel | Aspecto | Cuándo |
|---|---|---|
| **Primario** | Lima con tinta oscura | La acción de la pantalla. Uno solo. |
| **Tonal** | Verde suave | Acción importante que no es la principal: agregar, crear dentro de una sección. |
| **Contorno** | Superficie con borde | Alternativa junto a otra acción. |
| **Quieto** | Gris suave, sin borde | Salir, limpiar, exportar. |
| **De aviso** | Ámbar lleno | Solo dentro de un aviso de pago o decisión. |
| **Pide borrar** | Quieto con texto rojo | Abre la confirmación. |
| **Confirma borrar** | Rojo lleno | Solo en la confirmación. Nombra la acción: "Bloquear cuenta", no "Guardar". |

- **Estados:** `hover` y `active` cambian el tono del fondo, no la opacidad. Foco con anillo de 2 px separado. Cargando: spinner en el mismo botón, que conserva su color y no responde. Deshabilitado: gris en todos los niveles, también en los rojos.
- **Alto:** 44 px, 48 px en formularios. Chico (filas y encabezados): 36 px en web y 44 px en el teléfono.
- **Solo ícono:** `IconButton` con etiqueta accesible y 44 px de área táctil, sumando `hitSlop` si se ve más chico.

La pantalla **Sistema visual** de los mockups los muestra todos, con cada estado.

### Etiquetas
- **Modalidad:** presencial con relleno, asíncrona con borde punteado. Se distinguen sin color, y el calendario y el plan usan el mismo código.
- **Grupo:** su color y su nombre, siempre juntos.
- **Estado:** punto y texto si es normal, con fondo si pide atención.

### Cards
`SectionCard` para secciones, con sus variantes `warning` y `rose` para avisos. `FigureStrip` para una o varias cifras con su rótulo.

### Tabs
`TabBar`: texto con subrayado de 3 px en la activa, sin caja, para que no parezcan botones. Para elegir entre dos o tres opciones del mismo dato (Bruto/Neto, Presencial/Asíncrona), control segmentado. No más de dos niveles.

### Inputs
Alto de 48 px, radio de 12 px, foco con anillo. En filtros densos de web, 32 px. Selects con `ResponsiveSelectField`, o `SearchablePickerField` si la lista es larga.

### Tables
Encabezado en Label, texto a la izquierda, cifras a la derecha y tabulares. Con listas largas, encabezado fijo y virtualización.

### Navigation
Barra lateral oscura en los dos temas: en claro, el verde de la dirección un tono más bajo (`#0f3524`; el bloque de cada pantalla es `#12402b`); en oscuro, la superficie de las tarjetas (`#0f172a`) con un borde fino, sin verde. La sección activa lleva tinte lima, con su ícono y texto en lima claro:

- **1200 px o más:** ancha (228 px) o compacta (76 px), a elección. La elección se recuerda.
- **700 a 1199 px:** compacta. El botón de arriba abre el menú completo por encima.
- **Hasta 699 px:** barra superior y menú desplegable.

Compacta, cada ícono muestra su nombre con el mouse o el teclado. Notificaciones, tema, perfil y cambio de rol van abajo. Lo que existe en una versión tiene que ser alcanzable en la otra. Las pantallas se adaptan al ancho del contenido, no al de la ventana, porque la barra lo cambia.

### Estados
Toda vista con datos define cuatro: cargando (`Skeleton`), vacío (con la acción que lo resuelve), error (`ErrorState`, con reintento) y con datos.

**Esperas.** La silueta de carga tiene la forma de lo que viene (`skeleton.jsx`). Si ya había algo en pantalla, se deja atenuado con una línea que avanza (`updating-region.jsx`), nunca un velo encima. No se dice "no tenés nada" hasta saberlo. Una foto aparece sobre las iniciales, sin hueco (`photo-layer.jsx`).

### Motion
De 200 a 350 ms, solo opacidad y transformación. Se apaga con `prefers-reduced-motion`. La portada puede llegar a 800 ms en sus escenas y tiene una animación continua, la pista; ninguna otra pantalla.

Cambiar de rol es cambiar de andarivel: el color del rol nuevo entra desde su lado, dice quién sos ahora y sigue de largo (`role-switch-overlay.jsx`, cerca de un segundo).

## Do's and Don'ts

### Do:
- **Do** poner la próxima sesión y su acción en la primera pantalla.
- **Do** mostrar solo datos que la API entrega. Si un diseño necesita uno nuevo, anotarlo en `docs/BACKEND_API_GAPS.md`.
- **Do** usar un solo criterio para cada monto: neto, salvo que el rótulo diga "bruto".
- **Do** probar en 390, 768 y 1280, en claro y en oscuro.
- **Do** respetar lo que ve cada rol: el corredor no ve estado ni actividad de sus compañeros.

### Don't:
- **Don't** usar lima como texto, ícono o línea sobre claro.
- **Don't** esconder asignaciones, filas o filtros sin decir cuántos son.
- **Don't** migrar las notas explicativas de los mockups ("Estados del pie", "Validaciones"): son documentación, no interfaz.
- **Don't** inventar estados: "Lesionado" e "Inactivo" no existen. Los de cuota son Activo, Vencido y En prueba; los de asistencia, Asistió y Sin confirmar.
- **Don't** abrir una pantalla de análisis con el formulario de filtros desplegado.
- **Don't** agregar un gráfico que no responda una pregunta concreta de quien lo mira.

## Pendiente de migrar

La app ya usa esta dirección en todas las pantallas. Queda abierto:

| Tema | Estado |
|---|---|
| Prueba en dispositivo | sesión en vivo, arrastre de ejercicios, mapas y pago |
| Administración | Soporte y Términos muestran un aviso hasta que existan sus pantallas |
| Contrato de estilos | `docs/STYLE_CONTRACT.md` quedó reemplazado por este documento |

Estado por etapa: [plan](docs/superpowers/plans/2026-12-30-paceron-redesign.md).
