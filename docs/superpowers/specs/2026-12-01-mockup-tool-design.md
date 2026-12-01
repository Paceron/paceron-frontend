# Herramienta de mockups multi-pantalla — diseño

## Intención

Convertir el tablero de comparación del Home en una herramienta de presentación: tres direcciones visuales completas del producto (no tres experimentos del Home), con selector de pantalla, rol, tema y ancho, para revisarlas con el equipo antes de decidir una migración.

Usuario de la herramienta: el equipo de producto/frontend. Usuario del producto que representan los mockups: el entrenador como principal, el corredor como secundario.

## Direcciones

| Nombre | Tesis | Relación con el diseño actual |
|---|---|---|
| **Base** | La evolución del producto tal como es: mismos colores, fondos, cards, iconos y tipografía, con jerarquía y densidad corregidas para 390/768/1280 | Es el diseño actual, reordenado. Reemplaza a Bitácora |
| **Pista** | Operación: el tiempo manda, la sesión próxima es el ancla y la agenda se lee en carriles | Misma marca, composición nueva |
| **Pulso** | Deporte: momentum semanal, métricas y progreso personal | Misma marca, composición nueva |

Las tres usan los activos reales (lima `#8cc63e`, tinta `#020617`, Orbitron en display, símbolo de marca) y los dos temas. Ninguna inventa capacidades.

## Pantallas

Taxonomía real de la app, no una lista plana:

1. Inicio
2. Calendario — mes / semana / día
3. Historial — incluye comparación planificado/realizado para corredor
4. Equipo — corredores, grupos, competencias
5. Rendimiento
6. Catálogo — planes, sesiones, ejercicios (solo entrenador)
7. Asistencia
8. Finanzas
9. Perfil
10. Sesión — pre-start, en vivo, revisión

Cada pantalla se define una vez por dirección y se renderiza para entrenador o corredor según lo que el producto realmente permite: el corredor no ve Catálogo, leaderboard ni comparación de períodos; el escaneo QR solo existe en nativo y en web se muestra el aviso, no una cámara falsa.

## Herramienta

- Selector de dirección, pantalla, rol, tema y ancho (390 / 768 / 1280).
- Iframe con escalado para entrar en el tablero y **modo foco**: overlay a pantalla completa con marco de dispositivo, 1:1, salida con Esc y botón.
- "Abrir en pestaña" con los mismos parámetros por query string.
- Panel de notas por dirección y por pantalla: qué mirar, qué cambia, qué riesgo tiene.

## Construcción

HTML/CSS/JS estático, sin build ni dependencias.

- Una página host por dirección (`variant-base.html`, `variant-pista.html`, `variant-pulso.html`) que lee `?screen=&role=&theme=`, monta la shell de la app y renderiza la pantalla.
- Plantillas por pantalla en archivos `screens-<direccion>.js` que registran funciones en un objeto global. Scripts clásicos, no módulos ES: `file://` bloquea módulos y `fetch`, así que todo se carga con `<script src>`.
- CSS compartido (`core.css`) + una hoja por dirección. Tokens de tema en `:root` y `[data-theme='light']`.
- Datos mock en `data.js`, tomados de `services/__mocks__/`: Runners Mendoza, Lucía Fernández, "Fondo suave", "Desafío 10K", cobros de $15.000.
- Carpeta autocontenida: fuente y logo copiados a `assets/` porque `file://` bloquea archivos de directorios padre.

## Reglas de craft

- Orbitron solo en display (≥20 px); cifras funcionales en fuente de cuerpo con `tabular-nums`.
- Texto funcional nunca por debajo de 11 px, cuerpo a 12 px o más.
- En tema claro, lima sobre crema usa `--accent-deep` (#3c6b12), nunca el lima puro.
- Sin overflow horizontal en ninguno de los 30 casos por etapa.
- El detector de Impeccable debe quedar en 0 hallazgos.

## Etapas

1. **Infraestructura + Inicio.** Shell por dirección, registro de pantallas, tablero nuevo con modo foco, y las tres Homes pulidas con componentes de dashboard hechos de datos existentes.
2. **Núcleo operativo.** Calendario (mes/semana/día), Equipo (corredores/grupos/competencias), Rendimiento, Catálogo.
3. **Resto.** Historial y comparación, Asistencia, Finanzas, Perfil, Sesión (pre-start/en vivo/revisión).
4. **Cierre.** Recorrido completo en los tres anchos y dos temas, capturas, README de presentación y actualización de la PR.

## No objetivos

- Navegación funcional entre pantallas, formularios operativos, datos reales o backend.
- Código de producción o migración de React Native en esta rama.
- Pantallas de autenticación y landing pública.
- Combinar varias pantallas en una sola vista: queda anotado como idea para una etapa futura, no se implementa ahora.
