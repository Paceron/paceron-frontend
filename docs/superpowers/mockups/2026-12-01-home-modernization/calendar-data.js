// Calendario de diciembre 2026 — un solo origen para las cuatro direcciones.
// Refleja useAdministeredCalendar / useMemberCalendar: la asignación no trae
// cuántos corredores van, un día sin asignaciones es ausencia (no «Descanso»)
// y solo dos presenciales pueden superponerse.
// Clave de los eventos: día de diciembre; 0 es el lunes 30 de noviembre.
(function () {
  const A = (time, end, title, group, place, extra) => ({ time, end, title, group, place, inPerson: Boolean(place), ...extra });
  const park = 'Parque General San Martín';
  const track = 'Pista Mendoza';
  const G = 'General';
  const V = 'Avanzado';
  const trainer = {
    0: [A('07:00', '08:00', 'Rodaje suave', G, park)],
    1: [A('07:00', '08:00', 'Fondo suave', G, park), A('18:00', '19:40', 'Series de velocidad', V, track), A('', '', 'Movilidad y estiramientos', G)],
    2: [A('07:00', '08:00', 'Series 400 m', G, track)],
    3: [A('08:00', '09:30', 'Rodaje largo', G, park), A('08:30', '09:20', 'Series cortas', V, track)],
    4: [A('07:00', '08:00', 'Tempo run', V, track, { cancelled: 'Lluvia' })],
    5: [A('08:00', '09:30', 'Fondo largo', G, park)],
    7: [A('07:00', '08:00', 'Fondo suave', G, park), A('18:00', '19:00', 'Series de velocidad', V, track)],
    8: [A('07:00', '08:00', 'Series cortas', G, track)], 9: [A('07:00', '08:00', 'Cuestas', V, park)],
    10: [A('08:00', '09:30', 'Rodaje largo', G, park)], 11: [A('07:00', '08:00', 'Tempo run', V, track)],
    14: [A('07:00', '08:00', 'Fondo suave', G, park), A('18:00', '19:00', 'Series de velocidad', V, track), A('', '', 'Movilidad', G), A('', '', 'Movilidad', V)],
    15: [A('07:00', '08:00', 'Series 400 m', G, track)], 16: [A('', '', 'Movilidad', G)], 17: [A('08:00', '09:30', 'Rodaje largo', G, park)],
    18: [A('07:00', '08:00', 'Tempo run', V, track)], 21: [A('07:00', '08:00', 'Fondo suave', G, park)], 22: [A('07:00', '08:00', 'Series cortas', G, track)],
    23: [A('', '', 'Movilidad', G)], 26: [A('18:00', '19:00', 'Fondo suave', G, park)], 28: [A('07:00', '08:00', 'Series 400 m', G, track)],
    29: [A('07:00', '08:00', 'Fondo suave', G, park)], 30: [A('07:00', '08:00', 'Tempo run', V, track)], 31: [A('08:00', '09:30', 'Rodaje largo', G, park)],
  };
  const runner = {};
  [1, 8, 15, 22, 29].forEach((d) => { runner[d] = [A('07:00', '08:00', 'Fondo suave', G, park)]; });
  [3, 10, 17].forEach((d) => { runner[d] = [A('18:00', '19:00', 'Series de velocidad', G, track)]; });
  [5, 12, 19].forEach((d) => { runner[d] = [A('08:00', '09:20', 'Rodaje largo', G, park), A('', '', 'Movilidad', G)]; });
  // Solo dos presenciales pueden superponerse: es lo que marca el backend.
  const clash = (list) => list.some((a, i) => list.some((b, k) => k > i && [a, b].every((x) => x.inPerson && x.time && !x.cancelled) && a.time < b.end && b.time < a.end));
  const DOW = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
  const LONG = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
  const build = (events) => Array.from({ length: 35 }, (_, d) => {
    const inMonth = d >= 1 && d <= 31;
    const items = events[d] || [];
    return { key: d, n: d === 0 ? 30 : inMonth ? d : d - 31, dow: DOW[d % 7], long: LONG[d % 7], inMonth, today: d === 1, items, clash: clash(items) };
  });

  const days = { trainer: build(trainer), runner: build(runner) };
  const TEAM = { trainer: 'Runners Mendoza', runner: 'Atletas del Río' };

  // Forma que leen Base, Pista y Pulso.
  const event = (role, day) => (a, i, list) => ({
    t: a.time, e: a.end, title: a.title, group: a.group, team: TEAM[role],
    kind: a.inPerson ? 'Presencial' : 'Asíncrona', location: a.place || null,
    cancelled: Boolean(a.cancelled), reason: a.cancelled,
    state: day.today && i === 0 ? 'next' : undefined,
    collision: day.clash && a.inPerson && !a.cancelled && list.some((b, k) => k !== i && clash([a, b])),
  });
  const shape = (role) => (day) => ({ day: day.n, dow: day.key % 7, today: day.today, events: day.items.map(event(role, day)) });

  const forRole = (role) => {
    const inMonth = days[role].filter((d) => d.inMonth);
    const cells = [null, ...inMonth.map(shape(role)), null, null, null];
    const upcoming = days[role].slice(1, 7).flatMap((d) => d.items.filter((a) => !a.cancelled).map((a) => ({
      when: d.today ? 'Hoy' : `${d.dow} ${d.n}`, time: a.time || 'sin hora', title: a.title, group: a.group, kind: a.inPerson ? 'Presencial' : 'Asíncrona',
    })));
    const live = (list) => list.reduce((n, d) => n + d.items.filter((a) => !a.cancelled).length, 0);
    return {
      cells, week: days[role].slice(0, 7).map(shape(role)), day: cells[1].events, upcoming: upcoming.slice(0, 5),
      totals: { sessions: live(inMonth), today: live(inMonth.slice(0, 1)), week: live(inMonth.slice(0, 7)), conflicts: inMonth.filter((d) => d.clash).length },
    };
  };

  // Color de grupo según su orden en el equipo. El corredor ve un solo grupo:
  // para esa vista no hay nada que distinguir y queda el verde de marca.
  const GROUPS = ['General', 'Avanzado'];
  const runnerView = () => document.documentElement.dataset.role === 'runner';
  const groupAttr = (name) => (runnerView() || !GROUPS.includes(name) ? '' : ` data-g="${GROUPS.indexOf(name) + 1}"`);
  const pres = (a) => a.inPerson ?? (a.kind === 'Presencial' || a.mode === 'Presencial');

  window.CAL = {
    groupAttr,
    grp: (name) => (groupAttr(name) ? `<span class="grp"${groupAttr(name)}>${name}</span>` : name),
    mode: (kind) => `<span class="mode" data-mode="${kind === 'Presencial' ? 'pres' : 'async'}">${window.PACERON.icon(kind === 'Presencial' ? 'pin' : 'run')}${kind}</span>`,
    tag: (a) => `${groupAttr(a.group)} data-mode="${pres(a) ? 'pres' : 'async'}"`,
    key: () => `<p class="key">${runnerView() ? '' : GROUPS.map((g) => `<span class="grp"${groupAttr(g)}>${g}</span>`).join('')}<span class="is-pres">Presencial</span><span class="is-async">Asíncrona</span></p>`,
    monthLabel: 'Diciembre 2026', weekLabel: '30 nov al 6 dic', dow: DOW, dowLong: LONG, today: 1, days,
    trainer: { ...forRole('trainer'), filters: { team: 'Todos los equipos', group: 'Todos los grupos', groups: ['Todos', 'General', 'Avanzado'], teams: [['Todos los equipos', 'Todos'], ['Runners Mendoza', 'Runners'], ['Trail Norte', 'Trail']] } },
    runner: { ...forRole('runner'), filters: { team: 'Atletas del Río', group: 'General' } },
    // Textos compartidos.
    when: (ev) => ev.t || 'Sin hora',
    range: (ev) => (ev.t ? `${ev.t} a ${ev.e}` : 'Sin horario'),
    meta: (ev, role) => (ev.cancelled ? `Cancelada: ${ev.reason.toLowerCase()}` : role === 'trainer' ? `${ev.group} · ${ev.kind}` : ev.kind),
    clashes: () => days.trainer.filter((d) => d.clash).map((d) => ({ day: `${d.long} ${d.n}`, names: d.items.filter((a) => a.inPerson && !a.cancelled).map((a) => `${a.title} (${a.time})`).join(' y ') })),
    plural: (n, one, many) => `${n} ${n === 1 ? one : many}`,
  };
})();
