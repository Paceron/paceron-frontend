window.ATT = {
  // Equipos, grupos y sesiones presenciales que alimentan el selector.
  teams: [
    {
      id: 'rm', name: 'Runners Mendoza', short: 'Runners', city: 'Mendoza', initials: 'RM',
      groups: [{ id: 'general', name: 'General', members: 11 }, { id: 'avanzado', name: 'Avanzado', members: 6 }],
    },
    {
      id: 'tn', name: 'Trail Norte', short: 'Trail', city: 'Godoy Cruz', initials: 'TN',
      groups: [{ id: 'inicial', name: 'Inicial', members: 8 }],
    },
  ],
  selected: { team: 'rm', group: 'general', session: 's1' },
  sessions: [
    { id: 's1', team: 'rm', group: 'general', name: 'Fondo suave', day: 'Hoy', dateShort: '01/12', time: '07:00', end: '08:00', attended: 4, total: 6, state: 'En curso' },
    { id: 's2', team: 'rm', group: 'avanzado', name: 'Series de velocidad', day: 'Hoy', dateShort: '01/12', time: '18:00', end: '18:50', attended: 0, total: 6, state: 'Próxima' },
    { id: 's3', team: 'rm', group: 'general', name: 'Movilidad y estiramientos', day: 'Hoy', dateShort: '01/12', time: '19:30', end: '20:00', attended: 0, total: 6, state: 'Próxima' },
    { id: 's4', team: 'rm', group: 'general', name: 'Fondo suave', day: 'Ayer', dateShort: '30/11', time: '07:00', end: '08:00', attended: 6, total: 6, state: 'Cerrada' },
    { id: 's5', team: 'rm', group: 'avanzado', name: 'Cuestas cortas', day: 'Ayer', dateShort: '30/11', time: '18:00', end: '18:45', attended: 5, total: 6, state: 'Cerrada' },
    { id: 's6', team: 'rm', group: 'general', name: 'Rodaje largo', day: '29 nov', dateShort: '29/11', time: '08:00', end: '09:20', attended: 9, total: 11, state: 'Cerrada' },
    { id: 's7', team: 'tn', group: 'inicial', name: 'Trail suave', day: '28 nov', dateShort: '28/11', time: '07:30', end: '08:30', attended: 7, total: 8, state: 'Cerrada' },
    { id: 's8', team: 'rm', group: 'avanzado', name: 'Series 400m', day: '27 nov', dateShort: '27/11', time: '18:00', end: '18:50', attended: 6, total: 6, state: 'Cerrada' },
  ],
  // Sesión abierta en la grilla.
  session: 'Fondo suave · Hoy 07:00',
  date: 'Martes 01 de diciembre',
  group: 'General',
  dirty: 2,
  summary: { total: 6, present: 4, qr: 3, manual: 1, absent: 1, pending: 1 },
  rows: [
    { name: 'Lucía Fernández', initials: 'LF', state: 'Presente', source: 'QR', at: '06:58' },
    { name: 'Martín Gómez', initials: 'MG', state: 'Presente', source: 'QR', at: '07:01' },
    { name: 'Sofía Rodríguez', initials: 'SR', state: 'Presente', source: 'Manual', at: '07:04' },
    { name: 'Nicolás López', initials: 'NL', state: 'Ausente', source: '—', at: '—', marked: true },
    { name: 'Valentina Díaz', initials: 'VD', state: 'Presente', source: 'QR', at: '07:02' },
    { name: 'Tomás Martínez', initials: 'TM', state: 'Sin registrar', source: '—', at: '—', marked: true },
  ],
  recent: [
    { date: '29 nov', title: 'Rodaje largo', present: 9, total: 11 },
    { date: '27 nov', title: 'Series 400m', present: 6, total: 6 },
    { date: '26 nov', title: 'Tempo run', present: 8, total: 11 },
  ],
};

// Helpers compartidos por las tres direcciones.
window.ATT.team = function (id) { return this.teams.find((t) => t.id === id); };
window.ATT.group = function (teamId, groupId) { return (this.team(teamId) || { groups: [] }).groups.find((g) => g.id === groupId); };
window.ATT.current = function () { return this.sessions.find((s) => s.id === this.selected.session); };
window.ATT.sessionsFor = function (teamId) { return this.sessions.filter((s) => s.team === teamId); };
