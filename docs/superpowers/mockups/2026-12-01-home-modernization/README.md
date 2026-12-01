# Home modernization — mockup round

Artefactos de revisión para decidir una posible modernización del Home. **No es código de producción.**

## Cómo abrirlo

Servir la raíz del repo o abrir directo:

```text
docs/superpowers/mockups/2026-12-01-home-modernization/index.html
```

El tablero permite cambiar:

- variante: Pista / Bitácora / Pulso;
- rol: Entrenador / Corredor;
- tema: Noche / Día;
- ancho: 390 / 768 / 1280.

El iframe se escala para entrar en el tablero. Para revisar el ancho real, usar “Abrir en pestaña”.

## Las tres direcciones

### Pista

Operación en primer plano. El próximo entrenamiento se parte en un bloque de tiempo lima + contenido, y la agenda se lee como carriles con horas. El resumen del equipo queda en un margen, sin cards.

- Favorece: entrenador, uso frecuente, lectura “qué pasa ahora”.
- Riesgo: densidad en mobile; el corredor necesita una variante de contenido más propia.
- Señal de marca: hora en Orbitron y campo lima.

### Bitácora

El Home como registro. La fecha ocupa el primer plano, la agenda usa renglones y el margen derecho concentra la señal personal: racha, logro, solicitudes o asistencia.

- Favorece: lectura cotidiana, claridad, una marca menos “dashboard”.
- Riesgo: puede quedar demasiado sobria para operación; la fecha grande cuesta altura en mobile.
- Señal de marca: fecha editorial + líneas finas + lima solo en acciones.

### Pulso

Momentum deportivo. Una línea de siete días cruza la parte superior, el próximo entrenamiento domina y las métricas laterales cuentan la historia de la semana sin glow.

- Favorece: corredor, energía, lectura de progreso.
- Riesgo: la línea de pulso debe representar datos reales; si no, es decoración.
- Señal de marca: línea lima animada + números Orbitron.

## Decisiones de diseño

- Se mantienen los activos y tokens reconocibles: lima `#8cc63e`, tinta `#020617`, Orbitron para display, sistema para lectura.
- No se agregaron capacidades inventadas: los datos de los mockups son de ejemplo y reflejan flujos existentes.
- Se evitaron cards idénticas como estructura principal. Cada dirección usa una composición distinta: carriles, renglones o señal.
- Todas las variantes respetan `prefers-reduced-motion`.
- Los mockups son estáticos y no incluyen navegación real; los controles del tablero son la única interacción.

## Qué decidir en la revisión

1. ¿Qué dirección representa mejor al entrenador como usuario principal?
2. ¿La dirección elegida puede adaptarse al corredor sin parecer una vista recortada?
3. ¿Qué parte del Home actual se conserva: carrusel de siguiente entrenamiento, cards de racha/logro, KPIs, competencias o recientes?
4. ¿La migración se hace completa o en una primera fase limitada a la primera pantalla?

## Archivos

- `index.html` — tablero de revisión.
- `variant-pista.html`, `variant-bitacora.html`, `variant-pulso.html` — variantes.
- `mock.css` — sistema visual compartido y responsive.
- `board.css` — estilos del tablero.
- `icons.js` — sprite de iconos y lectura de rol/tema.
- `assets/` — copia local de `Orbitron_700Bold.ttf` y `paceron-symbol-transparent.png`. Son copias a propósito: abrir el tablero con `file://` bloquea assets de directorios padre, así que la carpeta se mantiene autocontenida para revisar sin servidor.
