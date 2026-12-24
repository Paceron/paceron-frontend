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
  hero-light: "#dcfce7"
  on-hero-light: "#14532d"
  hero-dark: "#14532d"
  on-hero-dark: "#f0fdf4"
  paper: "#e4e6e0"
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
    rounded: "{rounded.full}"
    height: "44px"
    padding: "0 16px"
  tab-active:
    backgroundColor: "{colors.primary-tint-subtle}"
    textColor: "{colors.on-primary-tint}"
    rounded: "{rounded.md}"
    padding: "10px 14px"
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

> **Estado: dirección acordada para migrar, no descripción exacta del código de hoy.** Donde la app todavía difiere está anotado en [Pendiente de migrar](#pendiente-de-migrar). Sale de la [revisión de las tres direcciones](docs/superpowers/reviews/2026-12-24-design-directions/README.md) y se ve aplicado en la dirección **Paceron** de los [mockups](docs/superpowers/mockups/2026-12-01-home-modernization/README.md). Ante una contradicción con `docs/STYLE_CONTRACT.md`, manda este documento.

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
- **Tintes de lima** (`primary-tint`, `primary-tint-subtle`): badges, y pestañas o filas seleccionadas.
- **Verde de sesión** (`hero-light`, `hero-dark`): fondo del bloque de próxima sesión y del cronómetro. Es la única superficie grande con color.

### Neutral
- **Claro:** `paper` de fondo, `surface-light` para cards, `surface-light-2` para lo anidado, `text-light` y `muted-light` para texto.
- **Oscuro:** `ink` de fondo, `surface` para cards, `surface-2` para lo anidado, `text-dark` y `muted-dark` para texto.

### Semánticos
- **Advertencia** (`warn-*`): por vencer, cruce de horario, aviso de calidad.
- **Peligro** (`danger-*`): vencido, cancelado, error, borrar.
- **Correcto** (`ok-*`): aprobado, al día, sincronizado.

### Modo administración
- **Índigo** (`admin`): franja que avisa que se está en modo administración. Su tinte marca la sección y la fila elegidas. No se usa fuera de ese modo, y adentro la acción principal sigue siendo lima.

El color nunca va solo: siempre lo acompaña un texto o un ícono.

### Named Rules
**The Lima Rellena Rule.** En claro, la lima es relleno y nunca texto ni trazo: sobre blanco da 2,05:1. El verde profundo da 6,24:1 sobre card y 5,05:1 sobre fondo.

**The Una Acción Rule.** Hay un solo botón lima por vista. Si dos compiten, uno es secundario.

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

El ancho máximo es 1280 px, con márgenes de 16 px. El corte entre shell angosto y ancho es 1024 px (`BREAKPOINTS.lg`), decidido en JS con `useIsNarrowWeb()`.

| Ancho | Distribución |
|---|---|
| **390** | Una columna. La acción principal entra en la primera pantalla. Tablas como filas de dos líneas. Filtros en una hoja. |
| **768** | Diseño propio: dos columnas para KPIs y formularios. No es el de 390 estirado. |
| **1280** | Contenido (8/12) más columna lateral (4/12). Tablas con columnas útiles. Lista y detalle a la vez. |

**Patrones por tipo de pantalla**

- **Inicio:** próxima sesión con hora y acción, el resto del día al costado, resumen debajo. La cuota sube arriba solo si vence.
- **Calendario:** el detalle del día acompaña al mes en 1280 y va debajo en angosto, sin modal. Una cancelada queda visible y tachada.
- **Registro** (asistencia): primero lo que falta, y los cambios sin guardar en una barra fija al pie con su botón.
- **Listas de gestión** (corredores, pagos, historial): búsqueda y filtros en una línea, tabla en ancho.
- **Lista y detalle** (planes, sesiones): lista con scroll propio y detalle fijo en 1280; en 390, tocar abre otra pantalla.
- **Constructor** (plan, sesión): catálogo, lista armada y vista previa. Conserva el arrastre actual ([guía](docs/DRAG_AND_DROP_GUIDE.md)).
- **Análisis:** KPIs y gráficos en una sola vista, sin subpestañas. Los filtros arrancan cerrados y muestran cuántos hay aplicados. El entrenador ve al costado a quienes tienen menor cumplimiento, con acceso al listado completo.
- **Conversación** (asistente, soporte): listado al costado en 1280 y en pantalla aparte en angosto. Texto a 720 px de ancho como máximo. Si la respuesta tarda, se muestra el tiempo y se puede cancelar; si falla, la pregunta no se pierde.
- **Módulo con muchas secciones** (administración): menú lateral agrupado en ancho y selector en angosto. Más de seis pestañas no van en una barra.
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

- **Píldora** (`full`): botones, badges, chips y avatares.
- **16 px** (`xl`): cards y modales.
- **12 px** (`lg`): inputs y selects.
- **8 px** (`md`): pestañas y controles chicos.

Sin franjas de color al costado de una card: el énfasis va en el fondo y el texto.

## Components

Usar siempre el componente existente antes de crear otro.

### Buttons
Píldoras firmes, con ícono cuando aclara la acción.
- **Primario:** lima con tinta oscura, 44 px de alto (48 px en formularios).
- **Secundario:** superficie propia y borde visible. Nunca texto suelto.
- **Destructivo:** tinte rojo, borde y texto rojos. Confirma antes de actuar, y el botón nombra la acción ("Bloquear cuenta", no "Guardar").
- **Estados:** `hover` y `active` bajan la opacidad. Cargando: spinner en el mismo botón, que queda deshabilitado.
- **Solo ícono:** `IconButton` con etiqueta accesible.
- **Área táctil:** 44 px como mínimo, sumando `hitSlop` si el botón se ve más chico.

### Cards
`SectionCard` para secciones, con sus variantes `warning` y `rose` para avisos. `StatTile` para un número con su rótulo.

### Tabs
`TabBar`: variante normal para el primer nivel, `compact` (subrayada) para el segundo. No más de dos niveles.

### Inputs
Alto de 48 px, radio de 12 px, foco con anillo. En filtros densos de web, 32 px. Selects con `ResponsiveSelectField`, o `SearchablePickerField` si la lista es larga.

### Tables
Encabezado en Label, texto a la izquierda, cifras a la derecha y tabulares. Con listas largas, encabezado fijo y virtualización.

### Navigation
Barra superior en ancho y menú lateral en angosto. Lo que existe en una tiene que ser alcanzable en la otra.

### Estados
Toda vista con datos define cuatro: cargando (`Skeleton`), vacío (con la acción que lo resuelve), error (`ErrorState`, con reintento) y con datos.

### Motion
De 200 a 350 ms, solo opacidad y transformación. Se apaga con `prefers-reduced-motion`.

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

| Tema | Hoy en la app | Destino |
|---|---|---|
| Fondo claro | `paper: #cbd5e1`; el texto secundario (`slate-500`) da 3,21:1 | `#e4e6e0` con `muted-light`: 5,42:1 |
| Neutros claros | `white` y escala `slate` | `surface-light*`, `text-light`, `muted-light` |
| Íconos lima en claro | `colors.primary` en cards, tiles y pestañas | `accent-deep` |
| Textos chicos | `text-[10px]` y `text-[9px]` en más de 70 usos | 11 px o más |
| Sombras | en contenido que no flota | solo en lo que flota |
| Cifras tabulares | casi sin uso | KPIs, montos, tiempos y tablas |
| Contrato de estilos | `docs/STYLE_CONTRACT.md` con hex viejos | reemplazado por este documento |

Orden sugerido: tokens, Inicio, corredores, rendimiento, sesión en vivo y el resto. Una pantalla por PR.
