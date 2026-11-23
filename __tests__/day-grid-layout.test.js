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

  test('timed y untimed conviven en el mismo día sin pisarse', () => {
    const timed = assignment({ id: 1, timeFrom: '18:00', timeTo: '19:00' });
    const untimed = assignment({ id: 2, timeFrom: null, timeTo: null, position: 0 });
    const layout = buildDayGridLayout([timed, untimed]);
    expect(layout.timed).toHaveLength(1);
    expect(layout.untimed).toHaveLength(1);
    expect(layout.untimed[0]).toBe(untimed);
  });
});
