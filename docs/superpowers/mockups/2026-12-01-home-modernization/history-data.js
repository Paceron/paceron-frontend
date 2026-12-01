window.HIST = {
  period: 'Últimos 30 días',
  trainer: {
    summary: { sessions: 21, done: 12, compliance: 86, attendance: 82 },
    rows: [
      { date: '01 dic', title: 'Fondo suave', group: 'General', type: 'Presencial', n: 6, attendance: '5 de 6', compliance: 86 },
      { date: '01 dic', title: 'Series de velocidad', group: 'Avanzado', type: 'Presencial', n: 8, attendance: '8 de 8', compliance: 94 },
      { date: '29 nov', title: 'Rodaje largo', group: 'General', type: 'Asíncrona', n: 11, attendance: '9 de 11', compliance: 88 },
      { date: '27 nov', title: 'Series 400m', group: 'Avanzado', type: 'Presencial', n: 6, attendance: '6 de 6', compliance: 91 },
      { date: '26 nov', title: 'Tempo run', group: 'General', type: 'Asíncrona', n: 11, attendance: '8 de 11', compliance: 79 },
      { date: '24 nov', title: 'Fondo suave', group: 'General', type: 'Asíncrona', n: 11, attendance: '7 de 11', compliance: 82 },
      { date: '22 nov', title: 'Cuestas cortas', group: 'Avanzado', type: 'Presencial', n: 6, attendance: '5 de 6', compliance: 84 },
      { date: '20 nov', title: 'Movilidad y estiramientos', group: 'General', type: 'Asíncrona', n: 11, attendance: '6 de 11', compliance: 74 },
    ],
  },
  runner: {
    summary: { sessions: 12, km: '84,2 km', time: '8:42 h', avg: 83 },
    rows: [
      { date: '01 dic', title: 'Fondo suave', distance: '8,4 km', time: '52:10', state: 'Completada', pct: 100 },
      { date: '29 nov', title: 'Rodaje largo', distance: '12 km', time: '1:08:22', state: 'Completada', pct: 88 },
      { date: '27 nov', title: 'Series 400m', distance: '6,2 km', time: '41:05', state: 'Completada', pct: 100 },
      { date: '26 nov', title: 'Tempo run', distance: '5,1 km', time: '31:40', state: 'Completada', pct: 50 },
      { date: '24 nov', title: 'Fondo suave', distance: '7,8 km', time: '48:30', state: 'Completada', pct: 100 },
      { date: '22 nov', title: 'Cuestas cortas', distance: '5,6 km', time: '34:12', state: 'Completada', pct: 75 },
      { date: '20 nov', title: 'Movilidad y estiramientos', distance: '—', time: '28:00', state: 'Completada', pct: 100 },
      { date: '18 nov', title: 'Tempo run', distance: '6,0 km', time: '36:45', state: 'Sin registro', pct: 0 },
    ],
    comparison: {
      period: '24 nov – 01 dic',
      sessions: 3,
      series: '13 de 17',
      avg: 83,
      rows: [
        { date: '27 nov', title: 'Series 400m', pct: 100, detail: '8 de 8 series', state: 'Cumplió' },
        { date: '26 nov', title: 'Tempo run', pct: 50, detail: '4 de 8 series', state: 'Parcial' },
        { date: '24 nov', title: 'Fondo suave', pct: 100, detail: '1 de 1 series', state: 'Cumplió' },
      ],
      exercises: [
        { name: 'Series 400m fuertes', planned: '8 series · 400 m', done: '8 series · 400 m', pct: 100 },
        { name: 'Trote suave', planned: '20 min · Z2', done: '22 min · Z2', pct: 100 },
        { name: 'Series 400m fuertes', planned: '8 series · 400 m', done: '4 series · 400 m', pct: 50 },
        { name: 'Caminata regenerativa', planned: '15 min · Z1', done: '15 min · Z1', pct: 100 },
      ],
    },
  },
};
