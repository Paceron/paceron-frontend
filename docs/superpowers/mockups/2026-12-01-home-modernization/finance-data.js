// Datos de Finanzas — un solo origen para las tres direcciones.
// Refleja el flujo real de components/profile/payments-screen.jsx:
// - Entrenador: pestañas Cobros / Pagos. Corredor: solo historial de pagos.
// - El panel muestra montos NETOS (bruto − comisión de Paceron). El bruto, la
//   comisión y el neto de cada mes viven en el detalle del gráfico.
// - "Adeudado" y "Monto rechazado" comparten un selector de período que NO
//   cambia las demás cifras.
// - La ventana del gráfico son 6 meses con flechas; los tiles siempre muestran
//   el mes en curso.
// Corte de los datos: 28 de noviembre de 2026 (el mes en curso del panel).
window.FIN = (function () {
  const group = (n) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const ars = (n) => (n === null || n === undefined ? '—' : `$ ${group(n)}`);
  const compact = (n) => {
    const abs = Math.abs(n);
    const sign = n < 0 ? '−' : '';
    if (abs >= 1e6) return `${sign}$${(abs / 1e6).toFixed(1).replace('.', ',').replace(/,0$/, '')} M`;
    if (abs >= 1e3) return `${sign}$${(abs / 1e3).toFixed(1).replace('.', ',').replace(/,0$/, '')} mil`;
    return `${sign}$${Math.round(abs)}`;
  };

  const months = [
    { key: '2026-06', label: 'Jun', net: 91200, pendingNet: 0, count: 7 },
    { key: '2026-07', label: 'Jul', net: 106400, pendingNet: 0, count: 8 },
    { key: '2026-08', label: 'Ago', net: 98800, pendingNet: 0, count: 7 },
    { key: '2026-09', label: 'Sep', net: 140600, pendingNet: 0, count: 10 },
    { key: '2026-10', label: 'Oct', net: 167200, pendingNet: 0, count: 11 },
    { key: '2026-11', label: 'Nov', net: 179550, pendingNet: 46550, count: 12, current: true },
  ];

  const data = {
    snapshot: 'Corte 28 nov 2026',
    month: 'noviembre 2026',
    range: 'jun – nov 2026',
    prevWindow: true,
    nextWindow: false,

    // Montos del mes en curso y variación contra el anterior (netos).
    kpi: {
      month: { label: 'Cobrado en noviembre', value: 179550, count: 12, hint: '12 cuotas' },
      mom: { label: 'vs octubre', delta: 12350, pct: 7, prevCount: 11, hint: '+7% · 12 cuotas vs 11', direction: 'up' },
      periods: [
        { id: 'all', name: 'Todas' },
        { id: 'current', name: 'Mes en curso' },
        { id: 'last', name: 'Mes pasado' },
        { id: 'quarter', name: 'Último trimestre' },
      ],
      period: 'all',
      pending: { value: 46550, count: 3, hint: '3 cuotas' },
      rejected: { value: 14250, count: 1, hint: '1 cuota' },
    },

    months,
    // Suma de los seis meses de la ventana.
    teams: [
      { name: 'Runners Mendoza', net: 612300, approved: 43, pending: 2, rejected: 1 },
      { name: 'Trail Norte', net: 171450, approved: 12, pending: 1, rejected: 0 },
    ],

    // "Por cobrar este mes": obligaciones sin pagar (no intentos de pago).
    due: {
      overdue: {
        count: 1, total: 14250,
        items: [
          { payer: 'Sofía Rodríguez', team: 'Runners Mendoza', installment: 5, amount: 14250, due: '26/11/2026' },
        ],
      },
      soon: {
        count: 2, total: 32300,
        items: [
          { payer: 'Valentina Díaz', team: 'Runners Mendoza', installment: 5, amount: 14250, due: '29/11/2026' },
          { payer: 'Nicolás López', team: 'Trail Norte', installment: 4, amount: 18050, due: '30/11/2026' },
        ],
      },
    },

    // Cobros: la columna "Monto" es el neto que calcula el backend. Los cobros
    // no llevan comprobante (solo Pagos).
    received: [
      { date: '28/11/2026', payer: 'Lucía Fernández', team: 'Runners Mendoza', concept: 'Membresía de Runners Mendoza, cuota #5', status: 'Aprobado', tone: 'ok', net: 14250, gross: 15000 },
      { date: '27/11/2026', payer: 'Martín Gómez', team: 'Trail Norte', concept: 'Membresía de Trail Norte, cuota #4', status: 'Aprobado', tone: 'ok', net: 20900, gross: 22000 },
      { date: '26/11/2026', payer: 'Valentina Díaz', team: 'Runners Mendoza', concept: 'Membresía de Runners Mendoza, cuota #5', status: 'En proceso', tone: 'wait', net: 14250, gross: 15000 },
      { date: '25/11/2026', payer: 'Sofía Rodríguez', team: 'Runners Mendoza', concept: 'Membresía de Runners Mendoza, cuota #5', status: 'Rechazado', tone: 'bad', net: 14250, gross: 15000 },
      { date: '24/11/2026', payer: 'Tomás Martínez', team: 'Runners Mendoza', concept: 'Membresía de Runners Mendoza, cuota #4', status: 'Aprobado', tone: 'ok', net: 14250, gross: 15000 },
    ],
    receivedTotal: 12,
    receivedShown: 5,

    filters: {
      teams: ['Todos', 'Runners Mendoza', 'Trail Norte'],
      payers: ['Todos', 'Lucía Fernández', 'Martín Gómez', 'Nicolás López', 'Sofía Rodríguez', 'Tomás Martínez', 'Valentina Díaz'],
      statuses: ['Todos', 'Aprobados', 'Pendientes', 'Rechazados', 'Reembolsados'],
      from: '',
      to: '',
    },

    // Próximos vencimientos (pestaña Pagos): la próxima cuota sin pagar de cada
    // equipo propio y de cada tier. El tono sale del vencimiento.
    upcoming: {
      trainer: [
        { type: 'subscription', title: 'Premium', subtitle: 'Suscripción de entrenador', installment: 9, amount: 12000, due: '05/12/2026', tone: 'soon', toneText: 'vence' },
      ],
      runner: [
        { type: 'team', title: 'Atletas del Río', subtitle: 'Membresía mensual', installment: 6, amount: 15000, due: '05/12/2026', tone: 'soon', toneText: 'vence' },
      ],
    },

    payments: {
      trainer: [
        { date: '01/11/2026', type: 'Suscripción', concept: 'Plan Premium, cuota #8', method: 'Visa', status: 'Aprobado', tone: 'ok', amount: 12000, receipt: true },
        { date: '01/10/2026', type: 'Suscripción', concept: 'Plan Premium, cuota #7', method: 'Visa', status: 'Aprobado', tone: 'ok', amount: 12000, receipt: true },
        { date: '12/09/2026', type: 'Pago a entrenador', concept: 'Membresía de Trail Norte (entrenador: Diego Sosa), cuota #3', method: 'Mastercard', status: 'Aprobado', tone: 'ok', amount: 18000, receipt: true },
        { date: '05/08/2026', type: 'Suscripción', concept: 'Plan Premium, cuota #5', method: 'Visa', status: 'Rechazado', tone: 'bad', amount: 12000, receipt: false },
      ],
      runner: [
        { date: '01/11/2026', type: 'Pago a entrenador', concept: 'Membresía de Atletas del Río (entrenador: Diego Sosa), cuota #5', method: 'Mercado Pago', status: 'Aprobado', tone: 'ok', amount: 15000, receipt: true },
        { date: '01/10/2026', type: 'Pago a entrenador', concept: 'Membresía de Atletas del Río (entrenador: Diego Sosa), cuota #4', method: 'Mercado Pago', status: 'Aprobado', tone: 'ok', amount: 15000, receipt: true },
        { date: '05/09/2026', type: 'Pago a entrenador', concept: 'Membresía de Atletas del Río (entrenador: Diego Sosa), cuota #3', method: 'Mercado Pago', status: 'Rechazado', tone: 'bad', amount: 15000, receipt: false },
        { date: '01/08/2026', type: 'Pago a entrenador', concept: 'Membresía de Atletas del Río (entrenador: Diego Sosa), cuota #2', method: 'Mercado Pago', status: 'Aprobado', tone: 'ok', amount: 15000, receipt: true },
      ],
    },
    paymentsTotal: { trainer: 14, runner: 9 },

    intro: {
      trainer: 'Tus pagos de suscripción y lo que les pagaste a tus entrenadores. De los pagos aprobados podés descargar el comprobante en PDF.',
      runner: 'Los pagos que les hiciste a tus entrenadores. De los pagos aprobados podés descargar el comprobante en PDF.',
    },

    states: {
      loading: 'Cargando · esqueleto de 4 filas',
      emptyReceived: 'No hay cobros para mostrar con estos filtros.',
      emptyHistory: 'Todavía no hay pagos para mostrar.',
      error: 'No pudimos cargar la lista.',
      retry: 'Reintentar',
      rejectedNote: 'Se listan todos los intentos de pago. El KPI cuenta cuotas rechazadas: una cuota que se rechazó y después se pagó no figura como rechazada.',
    },

    // Detalle de noviembre para el tooltip del gráfico: es el único mes con
    // comisión y neto conocidos en este corte.
    tooltip: {
      month: 'Noviembre 2026',
      rows: [
        { label: 'Cobrado', value: 189000, detail: '12 cuotas' },
        { label: 'Comisión', value: 9450, detail: '5%' },
        { label: 'Neto', value: 179550 },
        { label: 'Adeudado (neto)', value: 46550, detail: '3 cuotas' },
      ],
    },
  };

  data.ars = ars;
  data.compact = compact;

  // Columnas del gráfico mensual: cobrado y adeudado lado a lado, con la misma
  // escala, y la etiqueta del valor arriba de cada barra (mismo criterio que
  // payments-monthly-chart.jsx). El mes en curso va resaltado.
  data.chartBody = function () {
    const max = Math.max(...months.map((m) => Math.max(m.net, m.pendingNet)));
    const h = (v) => (max && v > 0 ? Math.max((v / max) * 100, 4) : 0);
    const cols = months.map((m) => `<div class="fi-col${m.current ? ' is-current' : ''}">
        <div class="fi-plot">
          <div class="fi-pair">
            <div class="fi-stack" style="height:${h(m.net).toFixed(1)}%">
              ${m.net > 0 ? `<span class="fi-val is-coll">${compact(m.net)}</span>` : ''}
              <i class="fi-b is-coll"></i>
            </div>
            <div class="fi-stack" style="height:${h(m.pendingNet).toFixed(1)}%">
              <i class="fi-b is-pend"></i>
            </div>
          </div>
        </div>
        <span class="fi-m">${m.label}</span>
      </div>`).join('');
    return `<div class="fi-chart" role="group" aria-label="Ingresos netos por mes, junio a noviembre de 2026">${cols}</div>`;
  };

  data.tooltipHtml = function () {
    const t = data.tooltip;
    return `<div class="fi-detail" role="note" aria-label="Detalle de ${t.month}">
      <span class="fi-detail-title">${t.month}</span>
      ${t.rows.map((r) => `<div class="fi-detail-row${r.label === 'Neto' ? ' is-total' : ''}"><span>${r.label}${r.detail ? `<small>${r.detail}</small>` : ''}</span><b>${ars(r.value)}</b></div>`).join('')}
    </div>`;
  };

  data.windowNav = function () {
    return `<div class="fi-window">
      <button class="fi-window-arrow" data-noop aria-label="Ver los 6 meses anteriores"${data.prevWindow ? '' : ' disabled'}>${window.PACERON ? window.PACERON.icon('chevron-left', 'icon-sm') : '‹'}</button>
      <span class="fi-window-label">${data.range}</span>
      <button class="fi-window-arrow" data-noop aria-label="Ver los 6 meses siguientes"${data.nextWindow ? '' : ' disabled'}>${window.PACERON ? window.PACERON.icon('chevron', 'icon-sm') : '›'}</button>
    </div>`;
  };

  return data;
})();
