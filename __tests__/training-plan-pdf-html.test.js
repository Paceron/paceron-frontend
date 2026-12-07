import { buildTrainingPlanPdfHtml, escapeHtml, trainingPlanPdfFileName } from '../utils/training-plan-pdf-html.js';

// El documento es lo único del PDF que se puede testear sin navegador ni device:
// `expo-print`/`expo-sharing` y el iframe de impresión son código de plataforma.
// Se verifica lo que un cambio silencioso rompería —el resumen que dice lo mismo
// que la pantalla, la forma de la grilla y el escapado—, no el diseño visual.

const SESSIONS = [
  { id: '1', name: 'Fondo suave' },
  { id: '2', name: 'Series de velocidad' },
  { id: '3', name: 'Rodaje largo' },
];

const PLAN = {
  id: '1',
  name: 'Base 5K — nivel inicial',
  description: 'Progresión de 7 días para arrancar a correr 5K sin lesionarse.',
  dayCount: 7,
  days: [
    {
      sequenceNo: 1,
      activities: [
        {
          position: 1, kind: 'training', otherName: null, sessionId: '1',
          isPresencial: false, presencialTimeFrom: null, presencialTimeTo: null, presencialLocation: null,
        },
        {
          position: 2, kind: 'training', otherName: null, sessionId: '2',
          isPresencial: true, presencialTimeFrom: '18:00', presencialTimeTo: '19:00',
          presencialLocation: { lat: -31.4, lng: -64.2, label: 'Pista municipal' },
        },
      ],
    },
    {
      sequenceNo: 3,
      activities: [
        {
          position: 1, kind: 'other', otherName: 'Elongación y movilidad', sessionId: null,
          isPresencial: false, presencialTimeFrom: null, presencialTimeTo: null, presencialLocation: null,
        },
      ],
    },
    {
      sequenceNo: 4,
      activities: [
        {
          position: 1, kind: 'training', otherName: null, sessionId: '3',
          isPresencial: false, presencialTimeFrom: null, presencialTimeTo: null, presencialLocation: null,
        },
      ],
    },
  ],
};

const build = (overrides = {}) => buildTrainingPlanPdfHtml({
  plan: PLAN,
  sessions: SESSIONS,
  ownerName: 'Ana Entrenadora',
  updatedAt: '01-12-2026',
  generatedAt: '07/12/2026, 10:00:00',
  ...overrides,
});

describe('buildTrainingPlanPdfHtml', () => {
  test('es un documento HTML en español con charset explícito y el plan como título', () => {
    const html = build();

    expect(html.startsWith('<!DOCTYPE html>')).toBe(true);
    expect(html).toContain('<html lang="es">');
    expect(html).toContain('<meta charset="utf-8" />');
    expect(html).toContain('<title>Base 5K — nivel inicial</title>');
    expect(html).toContain('</html>');
  });

  test('incluye nombre, descripción, autor y última actualización', () => {
    const html = build();

    expect(html).toContain('Base 5K — nivel inicial');
    expect(html).toContain('Progresión de 7 días para arrancar a correr 5K sin lesionarse.');
    expect(html).toContain('Creado por Ana Entrenadora');
    expect(html).toContain('Actualizado 01-12-2026');
  });

  test('el resumen cuenta lo mismo que la pantalla (días, sesiones, modalidades y descansos)', () => {
    const html = build();

    expect(html).toContain('<h2>Resumen</h2>');
    expect(html).toContain('7 días');
    expect(html).toContain('3 sesiones');
    // Singular/plural: un solo presencial, dos asíncronas.
    expect(html).toContain('1 presencial<');
    expect(html).toContain('2 asíncronas');
    expect(html).toContain('1 otra actividad');
    // Días 2, 5, 6 y 7 no tienen actividades.
    expect(html).toContain('4 descansos');
  });

  test('la grilla usa el nombre de la sesión resuelto por el catálogo del plan', () => {
    const html = build();

    expect(html).toContain('<table class="days">');
    expect(html).toContain('Fondo suave');
    expect(html).toContain('Series de velocidad');
    expect(html).toContain('Rodaje largo');
    expect(html).toContain('Elongación y movilidad');
    expect(html).toContain('Asíncrona');
    expect(html).toContain('Otra actividad');
  });

  test('un día con dos actividades comparte la celda del número con rowspan', () => {
    const html = build();

    expect(html).toContain('<td class="day" rowspan="2">Día 1</td>');
    // El segundo día de esa fila NO repite el número.
    expect(html.match(/Día 1/g)).toHaveLength(1);
  });

  test('el horario y el lugar solo aparecen en una actividad presencial', () => {
    const html = build();

    expect(html).toContain('18:00–19:00');
    expect(html).toContain('Pista municipal');
    // Día 4 es asíncrono: su fila no lleva horario ni lugar.
    expect(html).toContain('<td class="schedule"></td><td class="place"></td>');
  });

  test('los descansos consecutivos se compactan en una sola fila', () => {
    const html = build();

    expect(html).toContain('Día 2');
    expect(html).toContain('Descanso · 3 días');
    expect(html).toContain('Días 5–7');
    expect(html).not.toContain('Días 2–2');
  });

  test('un plan sin descripción, autor ni fecha no deja renglones ni "null"', () => {
    const html = build({
      plan: { ...PLAN, description: null },
      ownerName: '',
      updatedAt: '',
      generatedAt: '',
    });

    expect(html).not.toContain('class="description"');
    expect(html).not.toContain('class="meta"');
    expect(html).not.toContain('<footer>');
    expect(html).not.toContain('null');
    expect(html).not.toContain('undefined');
  });

  test('una sesión que no está en el catálogo se rotula, no se omite', () => {
    const html = build({ sessions: [] });

    expect(html).toContain('Sesión no encontrada');
    // El resto del documento se arma igual: el resumen sigue diciendo 3 sesiones.
    expect(html).toContain('3 sesiones');
  });

  test('una actividad sin tipo no rompe la fila', () => {
    const html = build({
      plan: {
        ...PLAN,
        days: [{
          sequenceNo: 1,
          activities: [{
            position: 1, kind: null, otherName: null, sessionId: null,
            isPresencial: false, presencialTimeFrom: null, presencialTimeTo: null, presencialLocation: null,
          }],
        }],
      },
    });

    expect(html).toContain('<td>Actividad</td>');
    expect(html).not.toContain('undefined');
  });

  test('escapa lo que escribe el entrenador: un "<" no puede romper el documento', () => {
    const html = build({
      plan: {
        ...PLAN,
        name: '<script>alert("x")</script>',
        description: 'A & B',
        days: [{
          sequenceNo: 1,
          activities: [{
            position: 1, kind: 'other', otherName: 'Estiramiento <img src=x>', sessionId: null,
            isPresencial: false, presencialTimeFrom: null, presencialTimeTo: null, presencialLocation: null,
          }],
        }],
      },
    });

    expect(html).not.toContain('<script>alert');
    expect(html).toContain('&lt;script&gt;');
    expect(html).toContain('A &amp; B');
    expect(html).toContain('Estiramiento &lt;img src=x&gt;');
  });

  test('un plan vacío devuelve un documento mínimo, sin tabla de días', () => {
    const html = buildTrainingPlanPdfHtml({ plan: null });

    expect(html).toContain('Plan de entrenamiento');
    expect(html).toContain('<h2>Resumen</h2>');
    expect(html).toContain('0 días');
    expect(html).not.toContain('<h2>Días del plan</h2>');
    expect(html).not.toContain('<table class="days">');
  });

  test('el detalle de cada sesión lista sus ejercicios agrupados por rol', () => {
    const html = build({
      sessionsDetail: [
        {
          name: 'Fondo suave',
          daysLabel: 'Días 1, 4',
          exercises: [
            { roleLabel: 'Entrada en calor', name: 'Trote suave', statLine: '20 min' },
            { roleLabel: 'Ejercicio Principal', name: '2 × Series 400m fuertes', statLine: '8 series · descanso 2 min entre series' },
          ],
        },
        {
          name: 'Series de velocidad',
          daysLabel: 'Día 1',
          exercises: [
            { roleLabel: 'Ejercicio Principal', name: 'Series 400m', statLine: '8 × 400 m' },
          ],
        },
      ],
    });

    expect(html).toContain('<h2>Sesiones incluidas</h2>');
    expect(html).toContain('Fondo suave');
    expect(html).toContain('Días 1, 4');
    expect(html).toContain('Entrada en calor');
    expect(html).toContain('Trote suave');
    expect(html).toContain('2 × Series 400m fuertes');
    expect(html).toContain('descanso 2 min entre series');
    expect(html).toContain('Series de velocidad');
    expect(html).toContain('Series 400m');
  });

  test('sin sessionsDetail no se imprime la sección de sesiones incluidas', () => {
    const html = build();

    expect(html).not.toContain('Sesiones incluidas');
  });

  test('una sesión sin ejercicios resueltos muestra el aviso', () => {
    const html = build({
      sessionsDetail: [{ name: 'Rodaje largo', daysLabel: 'Día 4', exercises: [] }],
    });

    expect(html).toContain('Sin ejercicios cargados.');
  });

  test('escapa el nombre y la stat line que escribe el entrenador', () => {
    const html = build({
      sessionsDetail: [{
        name: 'Sesión <b>',
        daysLabel: 'Día 1',
        exercises: [{ roleLabel: 'Ejercicio Principal', name: '<img src=x>', statLine: 'A & B' }],
      }],
    });

    expect(html).not.toContain('<b>');
    expect(html).toContain('Sesión &lt;b&gt;');
    expect(html).not.toContain('<img src=x>');
    expect(html).toContain('&lt;img src=x&gt;');
    expect(html).toContain('A &amp; B');
  });
});

describe('trainingPlanPdfFileName', () => {
  test('el nombre va sin acentos ni espacios', () => {
    expect(trainingPlanPdfFileName({ name: 'Base 5K — Nivel Inicial (10k)' }))
      .toBe('plan-base-5k-nivel-inicial-10k.pdf');
  });

  test('sin nombre cae a un default legible', () => {
    expect(trainingPlanPdfFileName({})).toBe('plan-entrenamiento.pdf');
    expect(trainingPlanPdfFileName(null)).toBe('plan-entrenamiento.pdf');
  });
});

describe('escapeHtml', () => {
  test('escapa los cinco caracteres que rompen el markup', () => {
    expect(escapeHtml(`<>&"'`)).toBe('&lt;&gt;&amp;&quot;&#39;');
  });

  test('null y undefined quedan vacíos, no "null"', () => {
    expect(escapeHtml(null)).toBe('');
    expect(escapeHtml(undefined)).toBe('');
  });
});
