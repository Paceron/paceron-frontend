// Rendimiento — un solo origen para las tres direcciones.
// Refleja el flujo real de components/dashboard/:
// - Dos pestañas principales: Métricas deportivas y Comparación. Métricas se
//   divide en KPIs y Gráficos; la grilla de gráficos arranca con previews y se
//   maximiza por tarjeta o todas a la vez.
// - Filtros y Calidad de datos comparten un panel minimizado, con una pestaña
//   por pregunta. El form es un BORRADOR: las queries salen al presionar
//   «Filtrar», no en cada tecla.
// - Tres paletas según (has_target, eje, target_speed_kph != null): A completa,
//   A reducida y B sin objetivo. Acá se modela A completa; las otras dos se
//   describen en los estados porque cambian los KPIs, no la pantalla.
// - El ranking del equipo NO vive en Rendimiento: está en Equipo › Leaderboard.
//   La única copia acá es la página del PDF.
window.PERF = (function () {
  const quality = {
    invalid: 3,
    degraded: 1,
    unknown: 0,
    open: 1,
    legacy: 2,
  };

  return {
    period: '14/11/2026 → 13/12/2026',
    periodShort: 'Últimos 30 días',
    granularity: 'Por semana',
    granularities: ['Por sesión', 'Por semana', 'Por mes', 'Por trimestre'],
    tolerance: '5 %',
    kinds: ['Ritmo continuo', 'Velocidad en distancia', 'Liviano'],
    exercises: ['Rodaje suave 8K', 'Series 400m fuertes', 'Trote suave 20 min'],
    groups: ['Todos los grupos', 'General', 'Avanzado'],
    athletes: ['Todos los corredores', 'Lucía Fernández', 'Martín Gómez', 'Sofía Rodríguez'],

    // Estado aplicado: es lo que describen el header, el meta del panel y el
    // PDF. Los campos coinciden con los siete controles del form.
    applied: {
      group: 'Avanzado',
      athlete: 'Todos los corredores',
      kind: 'Ritmo continuo',
      exercise: 'Rodaje suave 8K',
      distanceFrom: '5',
      distanceTo: '8',
      timeFrom: '',
      timeTo: '',
      from: '14/11/2026',
      to: '13/12/2026',
      count: 7,
      scope: 'Ritmo continuo · Rodaje suave 8K',
    },

    trainer: {
      scope: 'Avanzado · Rodaje suave 8K',
      meta: '28 series · 24 con objetivo · 18 sesiones · tolerancia 5 %',
      volume: { done: 48, target: 60 },
      kpis: [
        { label: 'Ritmo promedio', value: '11,2', unit: 'km/h', note: 'Ponderado por distancia, 28 series' },
        { label: 'Velocidad esperada', value: '11,5', unit: 'km/h', note: 'Objetivo del plan, congelado al asignarse' },
        { label: 'Delta contra objetivo', value: '−2,6', unit: '%', note: 'Positivo es mejora', big: true },
        { label: 'Cumplimiento de Series', value: '83,3', unit: '%', note: '20 de 24 series con objetivo' },
        { label: 'Variación de Velocidad', value: '8,4', unit: '%', note: '(Consistencia) · menos es mejor' },
        { label: 'Mejor tiempo cumplido', value: '41:52', unit: '', note: 'Rodaje suave 8K · 28/11/2026' },
      ],
      radar: [
        { axis: 'Ritmo', v: 97, raw: '11,2 / 11,5 km/h' },
        { axis: 'Volumen', v: 80, raw: '48 / 60 km' },
        { axis: 'Variación', v: 92, raw: '8,4 % de dispersión' },
        { axis: 'Cumplimiento', v: 83, raw: '83,3 %' },
        { axis: 'Progresión', v: 66, raw: '+3,2 % vs período anterior' },
      ],
      buckets: [
        { label: '15/11', achieved: 10.4, target: 11.5, compliance: 60, counts: { met: 3, near: 1, missed: 1, unknown: 0 } },
        { label: '22/11', achieved: 11.0, target: 11.5, compliance: 100, counts: { met: 5, near: 0, missed: 0, unknown: 0 } },
        { label: '29/11', achieved: 10.6, target: 11.5, compliance: 80, counts: { met: 4, near: 1, missed: 0, unknown: 0 } },
        { label: '06/12', achieved: 11.1, target: 11.5, compliance: 100, counts: { met: 5, near: 0, missed: 0, unknown: 0 } },
        { label: '13/12', achieved: 10.9, target: 11.5, compliance: 75, counts: { met: 3, near: 0, missed: 0, unknown: 1 } },
      ],
      bands: { met: 20, near: 2, missed: 1, unknown: 1 },
      series: [
        { time: 2652, speed: 10.9 }, { time: 2718, speed: 10.6 }, { time: 2596, speed: 11.1 },
        { time: 2805, speed: 10.3 }, { time: 2512, speed: 11.5 }, { time: 2744, speed: 10.5 },
        { time: 2688, speed: 10.7 }, { time: 2598, speed: 11.1 }, { time: 2905, speed: 9.9 },
        { time: 2632, speed: 10.9 }, { time: 2497, speed: 11.5 }, { time: 2776, speed: 10.4 },
        { time: 2705, speed: 10.7 }, { time: 2551, speed: 11.3 },
      ],
      quality,
      comparison: {
        range: '14/11/2026 → 13/12/2026 contra el período anterior de la misma longitud',
        verdict: 'Mejoró',
        rows: [
          { label: 'Series', previous: '21 series', value: '+3' },
          { label: 'Distancia', previous: '43,1 km', value: '+11,8 %' },
          { label: 'Ritmo', previous: '10,4 km/h', value: '+3,8 %' },
          { label: 'Cumplimiento', previous: '79,1 %', value: '+4,2 pp' },
          { label: 'Mejor tiempo', previous: '43:30', value: '−3,8 %' },
        ],
        current: 'Período actual: 24 series',
      },
      ab: {
        a: {
          group: 'Avanzado', athlete: 'Lucía Fernández', date: '28/11/2026', exercise: 'Rodaje suave 8K',
          registered: 4, valid: 4, best: '41:52', worst: '44:10', speed: '11,5 km/h', distance: '8,1 km',
          rpe: '7,0 / 10', sets: [11.2, 11.8, 11.4, 11.6],
        },
        b: {
          group: 'Avanzado', athlete: 'Lucía Fernández', date: '05/12/2026', exercise: 'Rodaje suave 8K',
          registered: 4, valid: 3, best: '40:12', worst: '42:38', speed: '11,9 km/h', distance: '8,2 km',
          rpe: '6,5 / 10', sets: [11.9, 12.0, 11.7, 12.1],
        },
        delta: { speed: '+0,4 km/h', pct: '+3,5 %', tone: 'up' },
      },
    },

    runner: {
      scope: 'Tu historial · Rodaje suave 8K',
      meta: '16 series · 12 con objetivo · 11 sesiones · tolerancia 5 %',
      volume: { done: 54, target: 60 },
      kpis: [
        { label: 'Ritmo promedio', value: '11,6', unit: 'km/h', note: 'Ponderado por distancia, 16 series' },
        { label: 'Velocidad esperada', value: '11,5', unit: 'km/h', note: 'Objetivo del plan, congelado al asignarse' },
        { label: 'Delta contra objetivo', value: '+0,9', unit: '%', note: 'Positivo es mejora', big: true },
        { label: 'Cumplimiento de Series', value: '75,0', unit: '%', note: '9 de 12 series con objetivo' },
        { label: 'Variación de Velocidad', value: '6,9', unit: '%', note: '(Consistencia) · menos es mejor' },
        { label: 'Mejor tiempo cumplido', value: '39:48', unit: '', note: 'Rodaje suave 8K · 05/12/2026' },
      ],
      radar: [
        { axis: 'Ritmo', v: 101, raw: '11,6 / 11,5 km/h' },
        { axis: 'Volumen', v: 90, raw: '54 / 60 km' },
        { axis: 'Variación', v: 93, raw: '6,9 % de dispersión' },
        { axis: 'Cumplimiento', v: 75, raw: '75,0 %' },
        { axis: 'Progresión', v: 75, raw: '+4,9 % vs período anterior' },
      ],
      buckets: [
        { label: '22/11', achieved: 11.0, target: 11.8, compliance: 100, counts: { met: 3, near: 0, missed: 0, unknown: 0 } },
        { label: '29/11', achieved: 11.6, target: 11.8, compliance: 67, counts: { met: 2, near: 1, missed: 0, unknown: 0 } },
        { label: '06/12', achieved: 11.9, target: 11.8, compliance: 100, counts: { met: 3, near: 0, missed: 0, unknown: 0 } },
        { label: '13/12', achieved: 11.2, target: 11.8, compliance: 33, counts: { met: 1, near: 0, missed: 1, unknown: 1 } },
      ],
      bands: { met: 9, near: 1, missed: 1, unknown: 1 },
      series: [
        { time: 2588, speed: 11.1 }, { time: 2516, speed: 11.4 }, { time: 2462, speed: 11.7 },
        { time: 2688, speed: 10.7 }, { time: 2431, speed: 11.8 }, { time: 2612, speed: 11.0 },
        { time: 2508, speed: 11.5 }, { time: 2474, speed: 11.6 }, { time: 2720, speed: 10.6 },
        { time: 2455, speed: 11.7 }, { time: 2418, speed: 11.9 }, { time: 2566, speed: 11.2 },
      ],
      quality,
      comparison: null,
      ab: {
        a: {
          group: 'General', athlete: 'Sofía Rodríguez', date: '21/11/2026', exercise: 'Rodaje suave 8K',
          registered: 4, valid: 3, best: '42:36', worst: '45:02', speed: '11,2 km/h', distance: '8,0 km',
          rpe: '7,5 / 10', sets: [10.9, 11.5, 11.2, null],
        },
        b: {
          group: 'General', athlete: 'Sofía Rodríguez', date: '05/12/2026', exercise: 'Rodaje suave 8K',
          registered: 4, valid: 4, best: '41:08', worst: '43:20', speed: '11,6 km/h', distance: '8,1 km',
          rpe: '6,0 / 10', sets: [11.4, 11.8, 11.5, 11.7],
        },
        delta: { speed: '+0,4 km/h', pct: '+3,6 %', tone: 'up' },
      },
    },

    pdf: {
      pages: ['KPIs', 'Perfil en cinco ejes', 'Gráficos', 'Ranking (solo entrenador)'],
      note: 'El PDF no dibuja los SVG: captura las secciones tal como están en pantalla. Logo y captura son best-effort.',
    },

    states: {
      loading: 'Esqueleto con la forma del contenido —KPIs, gráfico y tabla—, nunca un spinner centrado.',
      onboarding: 'El scope no tiene ninguna sesión registrada: `date_range` vuelve null y la pantalla muestra los dos pasos que desbloquean el dato, sin inventar un rango.',
      onboardingRunner: 'Para un corredor el «todavía no hay nada» es sobre SUS sesiones: el equipo puede tener historial y a él no tocarle ninguna serie.',
      empty: 'El filtro es válido pero el período no tiene series válidas. CTA «Ampliar el rango de fechas».',
      error: 'Error transitorio (red o 5xx) con «Reintentar». Un 400, 403 o 404 no lo ofrece: reintentar sin cambiar nada devuelve lo mismo.',
      invalid: '400 con código estable: «Revisá el filtro del período». La acción la decide el código —elegir fechas, acortar rango, volver a la tolerancia—, no un texto fijo.',
      applying: 'Al presionar «Filtrar» aparece un velo con el logo animado; el contenido anterior queda visible mientras llega el nuevo (keepPreviousData) y la capa se queda un mínimo de 450 ms.',
      charts: 'Gráficos es lazy: se pide el timeseries recién al abrir la pestaña, con su propio esqueleto y su propio error con reintentar.',
      range: 'Distancia en km y tiempo en minutos. Un rango invertido o ilegible no se aplica: el error queda en el campo y «Filtrar» se deshabilita en vez de llegar a un 400.',
      export: 'CSV: solo con un ejercicio elegido y con las series ya cargadas (la descarga sale en el mismo click). PDF: captura KPIs, perfil y gráficos, y suma la página de ranking cuando el rol lo permite.',
      role: 'El corredor no elige corredor ni ve ranking: el backend ya recorta el scope a sus series. La comparación por período es dato propio pero el endpoint sigue siendo owner-only, así que para un miembro está apagada.',
      palettes: 'Tres paletas por la tupla (has_target, eje, target_speed_kph): A completa, A reducida —objetivo sin velocidad esperada— y B sin objetivo, que cambia los seis KPIs y los gráficos.',
    },
  };
})();
