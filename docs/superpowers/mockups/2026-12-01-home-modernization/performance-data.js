// Rendimiento — datos mock compartidos por las tres direcciones.
window.PERF = {
  period: 'Últimos 30 días',
  trainer: {
    kpis: [
      { label: 'Distancia', value: '184,2', unit: 'km', delta: '+12%', note: 'vs período anterior' },
      { label: 'Cumplimiento', value: '86', unit: '%', delta: '+4 pts', note: '24 de 28 series' },
      { label: 'Ritmo medio', value: '5:42', unit: '/km', delta: '−8 s', note: 'mejor que el mes previo' },
      { label: 'Sesiones', value: '18', unit: 'de 21', delta: '85%', note: '3 sin registrar' },
    ],
    radar: [
      { axis: 'Volumen', v: 78 },
      { axis: 'Progresión', v: 64 },
      { axis: 'Ritmo', v: 71 },
      { axis: 'Constancia', v: 86 },
      { axis: 'Intensidad', v: 58 },
    ],
    bands: [
      { name: 'Cumplió', n: 14, pct: 58 },
      { name: 'Cerca', n: 7, pct: 29 },
      { name: 'No cumplió', n: 2, pct: 8 },
      { name: 'Sin dato', n: 1, pct: 5 },
    ],
    weeks: [
      { w: '23 nov', km: 41.2, pct: 82 },
      { w: '30 nov', km: 48.6, pct: 88 },
      { w: '7 dic', km: 52.4, pct: 91 },
      { w: '14 dic', km: 42.0, pct: 79 },
    ],
    pace: [6.1, 6.0, 5.9, 6.0, 5.8, 5.7, 5.75, 5.6, 5.55, 5.42],
    ranking: [
      { name: 'Valentina Díaz', initials: 'VD', detail: '38,4 km · 6 sesiones', pct: 94 },
      { name: 'Lucía Fernández', initials: 'LF', detail: '34,2 km · 6 sesiones', pct: 92 },
      { name: 'Martín Gómez', initials: 'MG', detail: '31,8 km · 5 sesiones', pct: 88 },
      { name: 'Sofía Rodríguez', initials: 'SR', detail: '28,6 km · 5 sesiones', pct: 81 },
      { name: 'Tomás Martínez', initials: 'TM', detail: '22,4 km · 4 sesiones', pct: 76 },
    ],
    quality: [
      { title: '4 series sin objetivo', detail: 'No se pueden evaluar contra el plan.' },
      { title: '2 sesiones sin feedback', detail: 'El cumplimiento se calcula con 24 de 28.' },
    ],
  },
  runner: {
    kpis: [
      { label: 'Distancia', value: '84,2', unit: 'km', delta: '+9%', note: 'vs período anterior' },
      { label: 'Cumplimiento', value: '83', unit: '%', delta: '+6 pts', note: '12 de 14 series' },
      { label: 'Ritmo medio', value: '5:18', unit: '/km', delta: '−11 s', note: 'mejor que el mes previo' },
      { label: 'Sesiones', value: '11', unit: 'de 12', delta: '92%', note: '1 sin registrar' },
    ],
    radar: [
      { axis: 'Volumen', v: 72 },
      { axis: 'Progresión', v: 81 },
      { axis: 'Ritmo', v: 76 },
      { axis: 'Constancia', v: 88 },
      { axis: 'Intensidad', v: 64 },
    ],
    bands: [
      { name: 'Cumplió', n: 9, pct: 64 },
      { name: 'Cerca', n: 3, pct: 22 },
      { name: 'No cumplió', n: 1, pct: 7 },
      { name: 'Sin dato', n: 1, pct: 7 },
    ],
    weeks: [
      { w: '23 nov', km: 18.4, pct: 76 },
      { w: '30 nov', km: 21.2, pct: 84 },
      { w: '7 dic', km: 24.6, pct: 92 },
      { w: '14 dic', km: 20.0, pct: 81 },
    ],
    pace: [5.6, 5.5, 5.4, 5.5, 5.3, 5.25, 5.3, 5.2, 5.15, 5.18],
    ranking: [],
    quality: [
      { title: '1 serie sin objetivo', detail: 'No se puede evaluar contra el plan.' },
      { title: '1 sesión sin feedback', detail: 'El cumplimiento se calcula con 12 de 14.' },
    ],
  },
};
