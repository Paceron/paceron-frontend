# Rediseño Paceron en la app — diseño

**Fecha:** 2026-12-30 · **Rama:** `feature/paceron-redesign` · **Backend:** `feature/competition-name`

## Objetivo

Llevar toda la app al estilo de [`DESIGN.md`](../../../DESIGN.md), con la dirección Paceron
de los [mockups](../mockups/2026-12-01-home-modernization/README.md) como referencia. Incluye
lo que no está maquetado (formularios, modales, avisos, autenticación, notificaciones,
ajustes, logros), resuelto con las mismas reglas. Todo en una sola rama.

## Qué no cambia

- Datos, permisos, rutas y textos legales. La única función nueva es el nombre de las competencias.
- Los `nativeID`/`testID` existentes, salvo en lo que se elimina.
- La mecánica de arrastre ([guía](../../DRAG_AND_DROP_GUIDE.md)), GPS, sesión en vivo, pagos y
  Mercado Pago: se les cambia el aspecto, no el comportamiento.

## Decisiones

1. **Se mantiene NativeWind con clases por componente.** No hay variables CSS ni un segundo
   sistema. Los valores nuevos entran como tokens en `tailwind.config.js`, y su espejo para
   íconos y SVG en `theme/colors.js`.
2. **Primero lo mecánico, después pantalla por pantalla.** Unas 30 clases repetidas explican
   casi todo el aspecto actual. Un script las reemplaza una vez y queda descartado; lo que
   necesita criterio se hace a mano.
3. **`colors.primary` deja de usarse en trazos.** Entra `colors.accent`: verde profundo en
   claro, lima en oscuro. `primary` queda para rellenos.
4. **Un `Button` compartido** con los siete niveles. Hoy cada pantalla arma el suyo.
5. **Una barra lateral para toda la web desde 700 px.** `AppWebShell` la monta ancha o
   compacta; `AppWebShellNarrow` queda para menos de 700 px. En la app nativa,
   `AppMobileShell` conserva barra superior y menú, con el aspecto nuevo.
6. **El corte de contenido sigue en 1024 px de ventana** (`useIsNarrowWeb`). Con la barra
   compacta (76 px) quedan 948 px de contenido, y con la ancha, desde 1200, al menos 972.
7. **Sale la tarjeta que envuelve cada pantalla.** El fondo es la página y las secciones son
   las tarjetas. El contenido usa hasta 1280 px; los formularios se limitan a lo que se lee bien.
8. **El nombre de una competencia es opcional en la API y obligatorio en el formulario**, para
   no romper versiones instaladas. Sin nombre, se muestra la métrica o el trazado, como hoy.

## Riesgos

| Riesgo | Cómo se cubre |
|---|---|
| Conflictos con el resto del equipo | Traer `develop` antes de cada etapa |
| Romper algo que no se ve en web | `*.jsx` nativos probados en dispositivo antes de mergear |
| NativeWind remonta si cambian pseudo-estados o sombras entre renders | Se cambian valores, no la condición; ver "Quirks conocidos" en `CLAUDE.md` |
| Clases nuevas ausentes en web | Reiniciar Metro con `--clear` |
| Contraste | Los pares de color salen de `DESIGN.md`, ya medidos |

## Cómo se verifica

Capturas de cada pantalla con datos de prueba, antes y después, en 390, 768 y 1280, claro y
oscuro, con los dos roles; sin errores de página ni desborde. `npm test` y `npm run lint` en
verde en cada etapa. En dispositivo: menú, sesión en vivo, arrastre, mapas y teclado.
