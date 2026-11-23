import { HOUR_PX, MIN_BOX_PX, buildDayGridLayout } from '../utils/day-grid-layout.js';

const assignment = (overrides) => ({
  id: 1,
  kind: 'training',
  timeFrom: null,
  timeTo: null,
  position: 0,
  ...overrides,
});

describe('buildDayGridLayout', () => {
  test('una asignación de una hora, ventana arrancando en 07:00 → top y alto de HOUR_PX', () => {
    const a = assignment({ id: 1, timeFrom: '08:00', timeTo: '09:00' });
    const layout = buildDayGridLayout([a]);
    expect(layout.hourFrom).toBe(7);
    expect(layout.timed).toHaveLength(1);
    expect(layout.timed[0].topPx).toBe(HOUR_PX);
    expect(layout.timed[0].heightPx).toBe(HOUR_PX);
  });

  test('hourFrom es una hora antes de la primera con horario, hourTo una después de la última', () => {
    const a = assignment({ id: 1, timeFrom: '18:00', timeTo: '19:30' });
    const layout = buildDayGridLayout([a]);
    expect(layout.hourFrom).toBe(17);
    expect(layout.hourTo).toBe(20);
  });

  test('un día sin ninguna con horario devuelve timed vacío y hourFrom/hourTo null', () => {
    const a = assignment({ id: 1, timeFrom: null, timeTo: null, position: 0 });
    const layout = buildDayGridLayout([a]);
    expect(layout.timed).toEqual([]);
    expect(layout.hourFrom).toBeNull();
    expect(layout.hourTo).toBeNull();
    expect(layout.untimed).toHaveLength(1);
    expect(layout.untimed[0]).toBe(a);
  });

  test('lista vacía también devuelve la forma sana, no basura', () => {
    const layout = buildDayGridLayout([]);
    expect(layout).toEqual({ untimed: [], timed: [], hourFrom: null, hourTo: null });
  });

  test('timeFrom presente sin timeTo cae en untimed, no en timed con heightPx NaN', () => {
    const half = assignment({ id: 1, timeFrom: '08:00', timeTo: null });
    const layout = buildDayGridLayout([half]);
    expect(layout.timed).toEqual([]);
    expect(layout.untimed).toHaveLength(1);
    expect(layout.untimed[0]).toBe(half);
  });

  test('timeTo presente sin timeFrom también cae en untimed', () => {
    const half = assignment({ id: 1, timeFrom: null, timeTo: '09:00' });
    const layout = buildDayGridLayout([half]);
    expect(layout.timed).toEqual([]);
    expect(layout.untimed).toHaveLength(1);
  });

  test('una ventana de 20 minutos da heightPx MIN_BOX_PX, no su alto real', () => {
    const a = assignment({ id: 1, timeFrom: '08:00', timeTo: '08:20' });
    const layout = buildDayGridLayout([a]);
    const real = (20 / 60) * HOUR_PX;
    expect(real).toBeLessThan(MIN_BOX_PX);
    expect(layout.timed[0].heightPx).toBe(MIN_BOX_PX);
  });

  test('una ventana larga no se achica a MIN_BOX_PX', () => {
    const a = assignment({ id: 1, timeFrom: '08:00', timeTo: '10:00' });
    const layout = buildDayGridLayout([a]);
    expect(layout.timed[0].heightPx).toBe(2 * HOUR_PX);
  });

  test('dos superpuestas dan columnCount 2 y columnas 0 y 1', () => {
    const a = assignment({ id: 1, timeFrom: '08:00', timeTo: '09:00' });
    const b = assignment({ id: 2, timeFrom: '08:30', timeTo: '09:30' });
    const layout = buildDayGridLayout([a, b]);
    expect(layout.timed).toHaveLength(2);
    const byId = Object.fromEntries(layout.timed.map((t) => [t.assignment.id, t]));
    expect(byId[1].columnCount).toBe(2);
    expect(byId[2].columnCount).toBe(2);
    expect([byId[1].column, byId[2].column].sort()).toEqual([0, 1]);
  });

  test('una sola asignación da columnCount 1 y column 0', () => {
    const a = assignment({ id: 1, timeFrom: '08:00', timeTo: '09:00' });
    const layout = buildDayGridLayout([a]);
    expect(layout.timed[0].columnCount).toBe(1);
    expect(layout.timed[0].column).toBe(0);
  });

  test('tres en cadena transitiva (08-10, 09-11, 10:30-12) dan columnCount 3', () => {
    const a = assignment({ id: 1, timeFrom: '08:00', timeTo: '10:00' });
    const b = assignment({ id: 2, timeFrom: '09:00', timeTo: '11:00' });
    const c = assignment({ id: 3, timeFrom: '10:30', timeTo: '12:00' });
    const layout = buildDayGridLayout([a, b, c]);
    const byId = Object.fromEntries(layout.timed.map((t) => [t.assignment.id, t]));
    expect(byId[1].columnCount).toBe(3);
    expect(byId[2].columnCount).toBe(3);
    expect(byId[3].columnCount).toBe(3);
    expect([byId[1].column, byId[2].column, byId[3].column].sort()).toEqual([0, 1, 2]);
  });

  test('cuatro superpuestas al mismo horario dan columnCount 4, columnas 0 a 3', () => {
    const items = [1, 2, 3, 4].map((id) =>
      assignment({ id, timeFrom: '08:00', timeTo: '09:00', position: id })
    );
    const layout = buildDayGridLayout(items);
    const byId = Object.fromEntries(layout.timed.map((t) => [t.assignment.id, t]));
    expect([1, 2, 3, 4].every((id) => byId[id].columnCount === 4)).toBe(true);
    expect([1, 2, 3, 4].map((id) => byId[id].column).sort()).toEqual([0, 1, 2, 3]);
  });

  test('columnas estables: orden por timeFrom, después por position en empate', () => {
    const a = assignment({ id: 1, timeFrom: '08:00', timeTo: '09:00', position: 1 });
    const b = assignment({ id: 2, timeFrom: '08:00', timeTo: '09:00', position: 0 });
    const layout = buildDayGridLayout([a, b]);
    const byId = Object.fromEntries(layout.timed.map((t) => [t.assignment.id, t]));
    // position 0 (id 2) ordena antes que position 1 (id 1) en el mismo timeFrom.
    expect(byId[2].column).toBe(0);
    expect(byId[1].column).toBe(1);
  });

  test('bordes que se tocan no comparten carril: cada una columnCount 1', () => {
    const a = assignment({ id: 1, timeFrom: '18:00', timeTo: '19:00' });
    const b = assignment({ id: 2, timeFrom: '19:00', timeTo: '20:00' });
    const layout = buildDayGridLayout([a, b]);
    const byId = Object.fromEntries(layout.timed.map((t) => [t.assignment.id, t]));
    expect(byId[1].columnCount).toBe(1);
    expect(byId[2].columnCount).toBe(1);
    expect(byId[1].column).toBe(0);
    expect(byId[2].column).toBe(0);
  });

  test('una cancelada con horario igual renderiza su propia caja pero no se agrupa con otra', () => {
    const cancelled = assignment({ id: 1, kind: 'cancelled', timeFrom: '08:00', timeTo: '09:00' });
    const other = assignment({ id: 2, timeFrom: '08:30', timeTo: '09:30' });
    const layout = buildDayGridLayout([cancelled, other]);
    expect(layout.timed).toHaveLength(2);
    const byId = Object.fromEntries(layout.timed.map((t) => [t.assignment.id, t]));
    expect(byId[1].columnCount).toBe(1);
    expect(byId[1].column).toBe(0);
    expect(byId[2].columnCount).toBe(1);
    expect(byId[2].column).toBe(0);
  });

  test('las untimed salen ordenadas por position', () => {
    const a = assignment({ id: 1, timeFrom: null, timeTo: null, position: 2 });
    const b = assignment({ id: 2, timeFrom: null, timeTo: null, position: 0 });
    const c = assignment({ id: 3, timeFrom: null, timeTo: null, position: 1 });
    const layout = buildDayGridLayout([a, b, c]);
    expect(layout.untimed.map((x) => x.id)).toEqual([2, 3, 1]);
  });

  test('la ventana de horas queda clampeada a [0, 24]', () => {
    const early = assignment({ id: 1, timeFrom: '00:30', timeTo: '01:00' });
    const layoutEarly = buildDayGridLayout([early]);
    expect(layoutEarly.hourFrom).toBe(0);

    const late = assignment({ id: 2, timeFrom: '23:30', timeTo: '23:59' });
    const layoutLate = buildDayGridLayout([late]);
    expect(layoutLate.hourTo).toBe(24);
  });

  // El clamp de arriba ahora SÍ es necesario (antes era inalcanzable desde
  // cualquier 'HH:MM' válido): con el borde de cola real de una caja corta
  // (start + max(duración, MIN_BOX_MINUTES)), 23:50-23:55 da
  // 1430 + max(5, 44.21) ≈ 1474.21 → ceil(1474.21/60) = ceil(24.57) = 25,
  // que sin el Math.min(24, …) se devolvería tal cual.
  //
  // Y es justo donde el clamp muerde que hourTo NO puede estirarse para
  // cubrir el borde real de la caja — no hay más día. hourFrom = 22, fondo
  // de grilla = (24-22)*38 = 76, topPx = (1430/60)*38 - 836 ≈ 69.67: un
  // MIN_BOX_PX completo (28) daría bottom ≈ 97.67, 21.67px afuera. Ahí entra
  // el techo de alto, que achica la caja a ~6.33px (único caso donde
  // MIN_BOX_PX se pisa, a propósito).
  test('una caja corta pegada a medianoche empuja hourTo más allá de 24 sin el clamp', () => {
    const lateShort = assignment({ id: 1, timeFrom: '23:50', timeTo: '23:55' });
    const layout = buildDayGridLayout([lateShort]);
    expect(layout.hourTo).toBe(24);
    const box = layout.timed[0];
    const gridHeightPx = (layout.hourTo - layout.hourFrom) * HOUR_PX;
    expect(box.topPx + box.heightPx).toBeLessThanOrEqual(gridHeightPx);
    // Acá, y solo acá, la caja queda por DEBAJO de MIN_BOX_PX: el fin del
    // día no deja alternativa. Si esto dejara de ser cierto es porque el
    // techo dejó de aplicarse, no porque algo mejoró.
    expect(box.heightPx).toBeLessThan(MIN_BOX_PX);
  });

  // Finding 1 (CRITICAL): una caja corta cerca del FIN de la ventana no debe
  // renderizar por fuera de su propia grilla. Caso del brief, verificado a
  // mano: earliestStart=1135, latestEnd=1140 (18:55-19:00). hourFrom=17.
  // Con el borde de cola real: 1135 + max(5, 44.21) ≈ 1179.21 →
  // ceil(1179.21/60) = ceil(19.65) = 20 → hourTo: 20 (no 19).
  // topPx = (1135/60)*38 - 17*38 ≈ 72.83. heightPx = MIN_BOX_PX = 28.
  // bottom ≈ 100.83. Grid height = (20-17)*38 = 114. 100.83 <= 114: adentro.
  test('una caja corta cerca del fin de la ventana no se pasa del fondo de su propia grilla', () => {
    const a = assignment({ id: 1, timeFrom: '18:55', timeTo: '19:00' });
    const layout = buildDayGridLayout([a]);
    expect(layout.hourTo).toBe(20);
    const box = layout.timed[0];
    const gridHeightPx = (layout.hourTo - layout.hourFrom) * HOUR_PX;
    expect(box.topPx + box.heightPx).toBeLessThanOrEqual(gridHeightPx);
  });

  // La regla general detrás del caso puntual de arriba: ninguna caja, sea
  // corta al inicio, corta al final, larga, parte de una cadena de solapadas,
  // o pegada a medianoche (donde hourTo ya no puede estirarse), puede
  // dibujarse por fuera del alto de su propia grilla.
  test('invariante: ninguna caja se pasa del fondo de la grilla, en ninguna de estas formas', () => {
    const shapes = [
      [assignment({ id: 1, timeFrom: '08:00', timeTo: '08:05' })], // corta al inicio
      [assignment({ id: 1, timeFrom: '18:55', timeTo: '19:00' })], // corta al final
      [assignment({ id: 1, timeFrom: '08:00', timeTo: '10:00' })], // larga
      [
        assignment({ id: 1, timeFrom: '08:00', timeTo: '10:00' }),
        assignment({ id: 2, timeFrom: '09:55', timeTo: '10:00' }),
        assignment({ id: 3, timeFrom: '09:00', timeTo: '11:00' }),
      ], // cadena con una caja corta pegada al fin de la cadena
      [assignment({ id: 1, timeFrom: '23:50', timeTo: '23:55' })], // borde de medianoche
    ];

    for (const list of shapes) {
      const layout = buildDayGridLayout(list);
      const gridHeightPx = (layout.hourTo - layout.hourFrom) * HOUR_PX;
      for (const box of layout.timed) {
        expect(box.topPx + box.heightPx).toBeLessThanOrEqual(gridHeightPx);
      }
    }
  });

  test('timed y untimed conviven en el mismo día sin pisarse', () => {
    const timed = assignment({ id: 1, timeFrom: '18:00', timeTo: '19:00' });
    const untimed = assignment({ id: 2, timeFrom: null, timeTo: null, position: 0 });
    const layout = buildDayGridLayout([timed, untimed]);
    expect(layout.timed).toHaveLength(1);
    expect(layout.untimed).toHaveLength(1);
    expect(layout.untimed[0]).toBe(untimed);
  });

  // Minor: `rest` es un kind vivo hoy (una tarea posterior lo elimina) y no
  // debe tener geometría especial — el código no tiene ninguna rama para él,
  // pero eso hoy se infiere de la ausencia de una rama, no se afirma. Este
  // test lo afirma: una `rest` con ventana fluye por `timed` igual que una
  // `training` con la misma ventana.
  test('una asignación kind: rest con ventana fluye por timed igual que training', () => {
    const rest = assignment({ id: 1, kind: 'rest', timeFrom: '08:00', timeTo: '09:00' });
    const training = assignment({ id: 2, kind: 'training', timeFrom: '08:00', timeTo: '09:00' });
    const layoutRest = buildDayGridLayout([rest]);
    const layoutTraining = buildDayGridLayout([training]);
    expect(layoutRest.timed).toHaveLength(1);
    expect(layoutRest.timed[0].topPx).toBe(layoutTraining.timed[0].topPx);
    expect(layoutRest.timed[0].heightPx).toBe(layoutTraining.timed[0].heightPx);
    expect(layoutRest.hourFrom).toBe(layoutTraining.hourFrom);
    expect(layoutRest.hourTo).toBe(layoutTraining.hourTo);
  });
});
