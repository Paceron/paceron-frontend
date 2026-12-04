# Herramienta de mockups multi-pantalla — plan

> **For agentic workers:** ejecución nativa en esta sesión (el usuario pidió encadenar etapas y verificar con el navegador). Los pasos usan checkboxes.

**Goal:** Convertir el tablero de mockups en una herramienta de presentación con tres direcciones completas del producto y diez pantallas por dirección, en dos roles, dos temas y tres anchos.

**Architecture:** HTML/CSS/JS estático sin build. Una página host por dirección lee `?screen=&view=&role=&theme=`, monta la shell de la app y llama a la plantilla de la pantalla registrada en un objeto global (`window.SCREENS[dir][screen]`). El tablero embebe esa página en un iframe y expone selectores, modo foco con marco de dispositivo y notas.

**Tech Stack:** HTML, CSS, JavaScript clásico (sin módulos ES: `file://` los bloquea), SVG inline, fuente y logo locales.

**Spec:** `docs/superpowers/specs/2026-12-01-mockup-tool-design.md`

## Global Constraints

- Sin dependencias, sin build, sin red. Todo abre desde `file://`.
- Ruta base: `docs/superpowers/mockups/2026-12-01-home-modernization/`.
- Lima `#8cc63e`; tinta `#020617`; superficies `#0f172a` / `#1e293b`; tint `#dcec9e`; texto sobre tint `#3c6b12`. Máximo de contenido 1280 px.
- Orbitron solo ≥20 px. Cifras funcionales en fuente de cuerpo con `tabular-nums`.
- Texto funcional ≥11 px; cuerpo ≥12 px.
- Tema claro: lima sobre crema usa `#3c6b12`.
- Cero overflow horizontal en 390/768/1280.
- `impeccable detect` en 0 hallazgos al cerrar cada etapa.
- Datos: Runners Mendoza (grupos General y Avanzado; Lucía Fernández, Martín Gómez, Sofía Rodríguez, Nicolás López, Valentina Díaz, Tomás Martínez), sesiones "Fondo suave", "Series de velocidad", "Rodaje largo", "Tempo run", competencia "Desafío 10K", cobros de $15.000 / $22.000 / $12.000, KPIs entrenador 18/12/2/17 y $286.500,50, corredor Lucía Fernández de Atletas del Río.
- No hay navegación real, formularios operativos ni backend. Los botones no hacen nada.
- El corredor no ve Catálogo, leaderboard ni comparación de períodos. El escaneo QR no se dibuja en web.

## Review Focus

- Un ancho de 768 con la shell angosta y una grilla de dos columnas: verificar que no queden columnas de 200 px ilegibles.
- Tema claro sobre las tres direcciones: el lima y los bordes tenues pierden contraste primero ahí.
- Pantallas con tablas (Finanzas, Historial) en 390: la tabla debe reordenarse, no scrollear en horizontal.
- Roles: cada pantalla debe tener contenido propio del rol, no texto de entrenador con otro saludo.
- Modo foco: el iframe no debe quedar recortado por el marco ni por el zoom del tablero.

---

### Task 1: Estructura, tokens y shell

**Files:**
- Create: `core.css`, `data.js`, `shell.js`
- Create: `variant-base.html`, `variant-pista.html`, `variant-pulso.html`
- Delete: `mock.css`, `variant-bitacora.html`

**Interfaces:**
- `window.PACERON = { data: { trainer, runner }, icons: { [id]: svgPath } }`
- `window.SCREENS = { base: {}, pista: {}, pulso: {} }`
- `SHELL.mount(dir, screen, view, role, theme)` → escribe la shell y `SCREENS[dir][screen]({ role, theme, view, d })` en `#app`.
- Cada pantalla devuelve un string HTML; la shell pone topbar, main y footer.

- [x] **Step 1:** Crear `core.css` con reset, tokens de ambos temas, topbar de 60 px, shell ancha (tabs) y angosta (hamburguesa + drawer estático abierto en la maqueta), clases de layout (`stack`, `grid-2`, `grid-3`, `card`, `btn`, `pill`, `stat`, `table`).
- [x] **Step 2:** Crear `data.js` con el dataset de ambos roles y `shell.js` con el montaje, la lectura de query params y el registro.
- [x] **Step 3:** Crear las tres páginas host mínimas con una pantalla `home` de prueba que solo muestre el título.
- [x] **Step 4:** Verificar en el navegador: `variant-base.html?screen=home&role=trainer&theme=dark` y `?role=runner&theme=light`, en 390/768/1280, sin overflow.
- [x] **Step 5:** Commit `feat(mockups): add multi-screen shell and mock data`.

### Task 2: Tablero v2

**Files:**
- Modify: `index.html`, `board.css`

**Interfaces:**
- Consume: `SCREENS` keys y `SCREENS_META` (`{ id, label, group, views? }`) desde `screen-meta.js` (nuevo).
- Produce: query state `{ variant, screen, view, role, theme, width }` reflejado en el iframe y en la URL del tablero.

- [x] **Step 1:** Crear `screen-meta.js` con las diez pantallas, etiqueta, grupo de navegación y vistas internas (`calendar`: mes/semana/día; `team`: corredores/grupos/competencias; `catalog`: planes/sesiones/ejercicios; `finances`: cobros/pagos; `session`: pre-start/en vivo/revisión; `history`: historial/comparación).
- [x] **Step 2:** Reescribir `index.html` con selector de pantalla (chips agrupados), sub-selector de vista, rol, tema, ancho, y notas por dirección + pantalla.
- [x] **Step 3:** Botón **Modo foco**: overlay fijo, iframe 1:1 con marco de dispositivo (radio 44 px en 390, 24 en 768, 12 en 1280), Esc y click fuera para salir, `requestFullscreen` cuando exista.
- [x] **Step 4:** Verificar: tablero a 390 y 1280; cambiar pantalla, rol, tema y ancho; entrar y salir de foco con teclado.
- [x] **Step 5:** Commit `feat(mockups): board with screen picker and focus mode`.

### Task 3: Dirección Base (familiar)

**Files:**
- Create: `base.css`, `screens-base.js`
- Reference: `components/forms/section-card.jsx`, `components/shared/stat-tile.jsx`, `components/shell/app-web-shell.jsx`, `components/home/authenticated-home-screen.jsx`

- [x] **Step 1:** `base.css`: piel clara por defecto (blanco, borde slate tenue, card 16 px, sombra suave), oscura espejo del tema `dark:`, topbar blanca de 60 px, tabs con subrayado lima y pills de rol.
- [x] **Step 2:** `screens-base.js#home`: saludo, cuotas por vencer, próximo entrenamiento, y por rol — entrenador "Resumen de tus equipos"; corredor racha, logro, KPIs, competencias y recientes.
- [x] **Step 3:** Verificar Base Home en ambos roles, ambos temas y tres anchos; corregir jerarquía y overflow.
- [x] **Step 4:** Commit `feat(mockups): base direction home`.

### Task 4: Pista y Pulso Home

**Files:**
- Create: `pista.css`, `pulso.css`, `screens-pista.js`, `screens-pulso.js`
- Port: estilos útiles de `mock.css` y markup de las variantes actuales

- [x] **Step 1:** Portar Pista con shell propia y sumar al Home dos componentes de dashboard hechos con datos existentes: anillo de cumplimiento semanal y mini serie de actividad.
- [x] **Step 2:** Portar Pulso igual: línea de siete días, tiles de carga y ritmo, sin duplicar la hora.
- [x] **Step 3:** Verificar los tres Homes en 390/768/1280, ambos roles y ambos temas.
- [x] **Step 4:** Commit `feat(mockups): pista and pulso directions home`.

### Task 5: Calendario

**Files:**
- Modify: `screens-base.js`, `screens-pista.js`, `screens-pulso.js`
- Create: `calendar.css`

- [x] **Step 1:** Vistas mes (grilla con puntos), semana (7 columnas en ancho, lista en angosto) y día (agenda), con resumen del entrenador y filtros.
- [x] **Step 2:** Implementar en las tres direcciones con la misma información y composición propia.
- [x] **Step 3:** Verificar las 9 combinaciones de vista × ancho en rol entrenador y las 3 de corredor.
- [x] **Step 4:** Commit `feat(mockups): calendar screens`.

### Task 6: Equipo

**Files:** `screens-*.js`, `team.css`

- [x] **Step 1:** Header de equipo, tabs Corredores / Grupos / Competencias, roster con rol y grupo, grupos con miembros, competencias con estado y progreso.
- [x] **Step 2:** Tres direcciones; corredor sin Grupos ni leaderboard.
- [x] **Step 3:** Verificar tabs y anchos.
- [x] **Step 4:** Commit `feat(mockups): team screens`.

### Task 7: Rendimiento

**Files:** `screens-*.js`, `performance.css`

- [x] **Step 1:** Filtros, KPIs, calidad de datos, grilla de gráficos colapsada con preview, perfil de cinco ejes, ranking (entrenador).
- [x] **Step 2:** Tres direcciones; en Pista y Pulso los gráficos son el centro; en Base replican el producto actual.
- [x] **Step 3:** Verificar en tres anchos y dos temas; el corredor no ve ranking.
- [x] **Step 4:** Commit `feat(mockups): performance screens`.

### Task 8: Catálogo

**Files:** `screens-*.js`, `catalog.css`

- [x] **Step 1:** Tabs Planes / Sesiones / Ejercicios con listas, metadatos y acciones.
- [x] **Step 2:** Tres direcciones, solo entrenador.
- [x] **Step 3:** Verificar y commit `feat(mockups): catalog screens`.

### Task 9: Historial y comparación

**Files:** `screens-*.js`, `history.css`

- [x] **Step 1:** Historial con filtros, filas agrupadas y acciones; comparación con KPIs, barras por sesión y detalle por ejercicio.
- [x] **Step 2:** Tres direcciones; comparación solo corredor.
- [x] **Step 3:** Verificar y commit `feat(mockups): history and comparison screens`.

### Task 10: Asistencia

**Files:** `screens-*.js`, `attendance.css`

- [x] **Step 1:** Entrenador: selectores equipo/grupo/sesión, grilla de asistencia, QR. Corredor: aviso de función nativa, sin cámara falsa.
- [x] **Step 2:** Tres direcciones.
- [x] **Step 3:** Verificar y commit `feat(mockups): attendance screens`.

### Task 11: Finanzas

**Files:** `screens-*.js`, `finances.css`

- [x] **Step 1:** Entrenador: tabs Cobros / Pagos, tiles, gráfico mensual, tablas. Corredor: historial y próximos vencimientos.
- [x] **Step 2:** Tres direcciones; tablas que se reordenan en 390.
- [x] **Step 3:** Verificar y commit `feat(mockups): finances screens`.

### Task 12: Perfil

**Files:** `screens-*.js`, `profile.css`

- [x] **Step 1:** Datos personales, contacto, datos de entrenador o membresía, tarjeta de finanzas, acciones.
- [x] **Step 2:** Tres direcciones y dos roles.
- [x] **Step 3:** Verificar y commit `feat(mockups): profile screens`.

### Task 13: Sesión

**Files:** `screens-*.js`, `session.css`

- [x] **Step 1:** Pre-start con ejercicios y series; en vivo con cronómetro, serie actual y mapa; revisión con series editables.
- [x] **Step 2:** Tres direcciones; en vivo marcado como nativo.
- [x] **Step 3:** Verificar y commit `feat(mockups): session screens`.

### Task 14: Cierre

**Files:** Modify `README.md`, `index.html`; delete `mock.css`

- [x] **Step 1:** Recorrido completo: 10 pantallas × 3 direcciones × 2 roles × 2 temas × 3 anchos por muestreo; capturas de los casos clave.
- [x] **Step 2:** `impeccable detect` en 0 sobre toda la carpeta.
- [x] **Step 3:** README de presentación: qué es, cómo abrirlo, guion de recorrido, criterios de decisión y estado de cada pantalla.
- [x] **Step 4:** Commit `docs(mockups): presentation guide and final polish`, push y actualización de la PR #218.
