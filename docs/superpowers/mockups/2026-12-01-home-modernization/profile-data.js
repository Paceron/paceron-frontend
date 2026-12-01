// Datos de Perfil — un solo origen para las tres direcciones.
// Refleja components/profile/profile-screen.jsx: identidad y switch de rol,
// "Configuración de Membresía" solo con el rol entrenador activo (Mercado Pago,
// tier y próxima cuota), la tarjeta de Finanzas o Historial de pagos, los datos
// personales, la dirección, el contacto y la zona de peligro.
// El alias de pagos es legado: ya no se muestra ni se edita desde el perfil.
// Destinos reales del flujo: /profile/edit (datos y contraseña),
// /profile/activate-trainer (Mercado Pago + activación), /profile/tier-upgrade
// y /profile/payments (pantalla de Finanzas del mockup).
window.PROFILE = (function () {
  const captured = '01 dic 2026';

  const trainer = {
    name: 'Demo Paceron',
    initials: 'DM',
    email: 'demo@paceron.com',
    role: 'Entrenador',
    status: 'Activo',
    hasTrainerRole: true,
    tier: 'Premium',
    captured,
    personal: [
      ['Nombre', 'Demo'],
      ['Apellido', 'Paceron'],
      ['Email', 'demo@paceron.com'],
      ['DNI', '30.123.456'],
      ['Fecha de nacimiento', '12/04/1990'],
    ],
    address: [
      ['País', 'Argentina'],
      ['Provincia', 'Mendoza'],
      ['Localidad', 'Mendoza'],
      ['Calle', 'Av. San Martín'],
      ['Altura', '1140'],
    ],
    contact: [
      ['Teléfono', '+54 261 555 0101'],
      ['Teléfono de contacto', '+54 261 555 0199'],
    ],
    // GET /mercadopago/connect/status. Otras dos salidas reales del mismo
    // estado: "Vencida" (token vencido, hay que reconectar) y "No conectada".
    mp: { label: 'Conectada', detail: 'Sincronizada hasta el 25/05/2027' },
    membership: {
      tier: 'Premium',
      action: 'Cambiar tier',
      renewal: { number: 9, amount: '$ 12.000', due: '01/12/2026' },
    },
    finance: {
      collectedLabel: 'Cobrado en noviembre',
      collected: '$ 189.000',
      collectedCount: 12,
      net: '$ 179.550',
      momLabel: 'vs octubre',
      mom: '+$ 13.000',
      momPct: '+7%',
      momCounts: '12 cuotas vs 11',
      dueLabel: 'Cuotas pendientes · rechazadas',
      pendingCount: 3,
      rejectedCount: 1,
    },
  };

  const runner = {
    name: 'Lucía Fernández',
    initials: 'LF',
    email: 'corredor@paceron.com',
    role: 'Corredor',
    status: 'Activo',
    hasTrainerRole: false,
    tier: null,
    captured,
    personal: [
      ['Nombre', 'Lucía'],
      ['Apellido', 'Fernández'],
      ['Email', 'corredor@paceron.com'],
      ['DNI', '38.456.789'],
      ['Fecha de nacimiento', '22/09/1996'],
    ],
    address: [
      ['País', 'Argentina'],
      ['Provincia', 'Buenos Aires'],
      ['Localidad', 'La Plata'],
      ['Calle', 'Calle 50'],
      ['Altura', '812'],
    ],
    contact: [
      ['Teléfono', '+54 221 555 0142'],
      // El backend puede devolver el contacto vacío: el perfil muestra "—".
      ['Teléfono de contacto', '—'],
    ],
    payments: {
      approved: 3,
      last: '01/11/2026',
      membership: 'Al día',
      fee: '$ 15.000',
    },
  };

  return { trainer, runner };
})();
