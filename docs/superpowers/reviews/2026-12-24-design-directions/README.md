# Revisión de las tres direcciones visuales (2026-12-24)

Compara Base, Pista y Pulso, los mockups de [`2026-12-01-home-modernization`](../../mockups/2026-12-01-home-modernization/README.md), sobre 864 capturas: todas las pantallas y vistas, por rol, en 390, 768 y 1280 px, en claro y en oscuro.

**Conclusión:** no conviene migrar ninguna dirección entera. Base es el esqueleto; Pista aporta composición y Pulso, orden. El resultado está en [`DESIGN.md`](../../../../DESIGN.md).

| Reporte | Pantallas |
|---|---|
| [Operación](operacion.md) | Inicio, Calendario, Asistencia, Sesión |
| [Análisis](analisis.md) | Rendimiento, Historial, Leaderboard, Competencias |
| [Gestión](gestion.md) | Corredores, Grupos, Catálogo |
| [Cuenta, IA y Administración](cuenta-ia-admin.md) | Finanzas, Perfil, navegación, y propuestas para IA y Administración |

## Cómo leerlos

- Los hicieron cuatro agentes con la misma rúbrica. Los puntajes son criterio de diseño, no medición con usuarios.
- Los nombres de capturas (`calendar-month_trainer_1280`) refieren a archivos temporales que no se versionaron.
- IA y Administración se analizaron leyendo código, sin ejecutarlas.
- Las estimaciones de escala (60 corredores, 100 ejercicios) son extrapoladas.

## Correcciones al verificar

- **Operación, P0 3:** las tres direcciones dibujan documentación como interfaz, pero "PATCH finished", "runner_session" y "Estados del pie" aparecen solo en Base.
- **Asistencia:** las tres direcciones muestran «Ausente», que no existe en la app. Los reportes no lo marcaron.
- **Paleta:** el README de los mockups dice usar la paleta real, pero el fondo claro es distinto: `#e4e6e0` en los mockups y `#cbd5e1` en la app. `DESIGN.md` adopta el de los mockups por contraste.

## Seguimiento

El 27/12 los mockups se rehicieron con estos hallazgos ([qué cambió](../../mockups/2026-12-01-home-modernization/README.md#qué-cambió-el-2712)). Los reportes describen la versión anterior y se conservan como referencia.
