// Calendario de diciembre 2026 — datos de ejemplo compartidos por las tres direcciones.
(function () {
  const trainerEvents = {
    1: [
      { t: '07:00', e: '08:00', title: 'Fondo suave', group: 'General', kind: 'Presencial', n: 6, state: 'next' },
      { t: '18:00', e: '19:00', title: 'Series de velocidad', group: 'Avanzado', kind: 'Presencial', n: 8 },
      { t: '19:30', e: '20:15', title: 'Movilidad', group: 'General', kind: 'Asíncrona', n: 4 },
    ],
    2: [{ t: '07:00', e: '08:00', title: 'Series 400m', group: 'General', kind: 'Presencial', n: 6 }],
    3: [{ t: '08:00', e: '09:30', title: 'Rodaje largo', group: 'General', kind: 'Presencial', n: 9 }],
    4: [{ t: '07:00', e: '08:00', title: 'Tempo run', group: 'Avanzado', kind: 'Presencial', n: 5 }],
    7: [
      { t: '07:00', e: '08:00', title: 'Fondo suave', group: 'General', kind: 'Presencial', n: 6 },
      { t: '18:00', e: '19:00', title: 'Series de velocidad', group: 'Avanzado', kind: 'Presencial', n: 8 },
    ],
    8: [{ t: '07:00', e: '08:00', title: 'Series cortas', group: 'General', kind: 'Presencial', n: 7 }],
    9: [{ t: '07:00', e: '08:00', title: 'Fuerza de cuestas', group: 'Avanzado', kind: 'Presencial', n: 5 }],
    10: [{ t: '08:00', e: '09:30', title: 'Rodaje largo', group: 'General', kind: 'Presencial', n: 9 }],
    11: [{ t: '07:00', e: '08:00', title: 'Tempo run', group: 'Avanzado', kind: 'Presencial', n: 5 }],
    14: [
      { t: '07:00', e: '08:00', title: 'Fondo suave', group: 'General', kind: 'Presencial', n: 6 },
      { t: '18:00', e: '19:00', title: 'Series de velocidad', group: 'Avanzado', kind: 'Presencial', n: 8 },
    ],
    15: [{ t: '07:00', e: '08:00', title: 'Series 400m', group: 'General', kind: 'Presencial', n: 6 }],
    16: [{ t: '07:00', e: '08:00', title: 'Movilidad', group: 'General', kind: 'Asíncrona', n: 4 }],
    17: [{ t: '08:00', e: '09:30', title: 'Rodaje largo', group: 'General', kind: 'Presencial', n: 9 }],
    18: [{ t: '07:00', e: '08:00', title: 'Tempo run', group: 'Avanzado', kind: 'Presencial', n: 5 }],
    21: [{ t: '07:00', e: '08:00', title: 'Fondo suave', group: 'General', kind: 'Presencial', n: 6 }],
    22: [{ t: '07:00', e: '08:00', title: 'Series cortas', group: 'General', kind: 'Presencial', n: 7 }],
    23: [{ t: '19:30', e: '20:15', title: 'Movilidad', group: 'General', kind: 'Asíncrona', n: 4 }],
    26: [{ t: '18:00', e: '19:00', title: 'Fondo suave', group: 'General', kind: 'Presencial', n: 5 }],
    28: [{ t: '07:00', e: '08:00', title: 'Series 400m', group: 'General', kind: 'Presencial', n: 6 }],
    29: [{ t: '07:00', e: '08:00', title: 'Fondo suave', group: 'General', kind: 'Presencial', n: 6 }],
    30: [{ t: '07:00', e: '08:00', title: 'Tempo run', group: 'Avanzado', kind: 'Presencial', n: 5 }],
    31: [{ t: '08:00', e: '09:30', title: 'Rodaje largo', group: 'General', kind: 'Presencial', n: 9 }],
  };

  const runnerEvents = {
    1: [{ t: '07:00', e: '07:45', title: 'Fondo suave', group: 'Atletas del Río', kind: 'Asíncrona', n: 45, unit: 'min', state: 'next' }],
    2: [{ rest: true }],
    3: [{ t: '07:00', e: '07:50', title: 'Series 400m', group: 'Atletas del Río', kind: 'Presencial', n: 8, unit: 'series' }],
    4: [{ rest: true }],
    5: [{ t: '07:00', e: '08:00', title: 'Rodaje 8K', group: 'Atletas del Río', kind: 'Asíncrona', n: 8, unit: 'km' }],
    7: [{ t: '07:00', e: '07:45', title: 'Fondo suave', group: 'Atletas del Río', kind: 'Asíncrona', n: 45, unit: 'min' }],
    8: [{ rest: true }],
    9: [{ t: '07:00', e: '07:45', title: 'Series cortas', group: 'Atletas del Río', kind: 'Presencial', n: 10, unit: 'series' }],
    10: [{ t: '10:00', e: '11:00', title: 'Desafío 10K', group: 'Competencia', kind: 'Carrera', n: 10, unit: 'km', state: 'race' }],
    12: [{ t: '07:00', e: '07:40', title: 'Rodaje suave', group: 'Atletas del Río', kind: 'Asíncrona', n: 6, unit: 'km' }],
    14: [{ t: '07:00', e: '07:45', title: 'Fondo suave', group: 'Atletas del Río', kind: 'Asíncrona', n: 45, unit: 'min' }],
    16: [{ t: '07:00', e: '07:50', title: 'Series 400m', group: 'Atletas del Río', kind: 'Presencial', n: 8, unit: 'series' }],
    19: [{ t: '07:00', e: '08:00', title: 'Rodaje 8K', group: 'Atletas del Río', kind: 'Asíncrona', n: 8, unit: 'km' }],
    21: [{ t: '07:00', e: '07:45', title: 'Fondo suave', group: 'Atletas del Río', kind: 'Asíncrona', n: 45, unit: 'min' }],
    23: [{ t: '07:00', e: '07:45', title: 'Series cortas', group: 'Atletas del Río', kind: 'Presencial', n: 10, unit: 'series' }],
    26: [{ t: '07:00', e: '07:40', title: 'Rodaje suave', group: 'Atletas del Río', kind: 'Asíncrona', n: 6, unit: 'km' }],
    28: [{ t: '07:00', e: '07:45', title: 'Fondo suave', group: 'Atletas del Río', kind: 'Asíncrona', n: 45, unit: 'min' }],
    30: [{ t: '07:00', e: '07:50', title: 'Tempo 5K', group: 'Atletas del Río', kind: 'Presencial', n: 5, unit: 'km' }],
  };

  const DOW = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
  const DOW_LONG = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

  function buildCells(events) {
    const cells = [];
    for (let i = 0; i < 1; i += 1) cells.push(null);
    for (let day = 1; day <= 31; day += 1) {
      const list = events[day] || [];
      cells.push({ day, dow: day % 7, events: list, rest: !!(list[0] && list[0].rest) });
    }
    while (cells.length % 7 !== 0) cells.push(null);
    return cells;
  }

  function weekOf(events, days) {
    return days.map((day) => ({ day, dow: day % 7, events: events[day] || [] }));
  }

  const base = { monthLabel: 'Diciembre 2026', year: '2026', dow: DOW, dowLong: DOW_LONG, today: 1 };

  window.CAL = {
    ...base,
    trainer: {
      cells: buildCells(trainerEvents),
      week: weekOf(trainerEvents, [1, 2, 3, 4, 5, 6, 7]),
      day: trainerEvents[1],
      totals: { sessions: 21, runners: 17, conflicts: 0 },
    },
    runner: {
      cells: buildCells(runnerEvents),
      week: weekOf(runnerEvents, [1, 2, 3, 4, 5, 6, 7]),
      day: runnerEvents[1],
      totals: { sessions: 14, done: 0, conflicts: 0 },
    },
  };
})();
