// Paceron — datos propios de la cuarta dirección. Solo campos que la app ya
// recibe; el comentario de cada bloque dice de dónde sale.
window.PACERON_DATA = {
  after: {
    trainer: [
      { when: '18:00', title: 'Series de velocidad', group: 'Avanzado', sub: 'Presencial' },
      { when: 'Hoy', title: 'Movilidad y estiramientos', group: 'General', sub: 'Asíncrona, sin horario' },
      { when: 'Mié 2', title: 'Series 400 m', group: 'General', sub: '07:00, presencial' },
    ],
    runner: [
      { when: 'Jue 3', title: 'Series de velocidad', sub: '18:00 · Presencial' },
      { when: 'Sáb 5', title: 'Rodaje largo', sub: '08:00 · Presencial' },
    ],
  },
  // GET /payments/upcoming (useUpcomingPayments).
  due: {
    trainer: { title: 'Suscripción Premium', sub: 'Cuota 9 · vence el 05/12', amount: '$ 12.000' },
    runner: { title: 'Atletas del Río', sub: 'Cuota mensual · vence el 05/12', amount: '$ 15.000' },
  },
  // useTrainerHomeKpis: período y estructura.
  trainerKpis: [
    { label: 'Sesiones realizadas', value: '12', unit: 'de 18', part: [12, 18] },
    { label: 'Presenciales realizadas', value: '9', unit: 'de 14', part: [9, 14] },
    { label: 'Cobrado, neto', value: '$ 179.550', unit: '' },
    { label: 'Adeudado', value: '$ 46.550', unit: '3 cuotas', owed: true },
  ],
};

// El calendario sale de los mismos datos que usan las otras tres direcciones.
window.PACERON_DATA.calendar = window.CAL.days;
