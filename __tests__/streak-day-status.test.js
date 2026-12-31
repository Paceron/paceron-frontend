import { streakDayVisual } from '../utils/streak-day-status.js';

describe('streakDayVisual', () => {
  test('completed -> verde de marca', () => {
    expect(streakDayVisual('completed')).toEqual({ color: '#8cc63e', textColor: '#111518', label: 'Completado' });
  });

  test('pending -> texto oscuro (fondo claro)', () => {
    expect(streakDayVisual('pending').textColor).toBe('#1d211b');
  });

  test('failed -> ámbar, no rojo: es cumplimiento', () => {
    expect(streakDayVisual('failed').color).toBe('#e3a83b');
  });

  test('skipped -> el gris más tenue de cada tema', () => {
    expect(streakDayVisual('skipped').color).toBe('#dcdfd8');
    expect(streakDayVisual('skipped', true)).toMatchObject({ color: '#27334a', label: 'Sin entrenamiento' });
    expect(streakDayVisual('completed', true)).toEqual(streakDayVisual('completed'));
  });

  test('pending -> neutro', () => {
    expect(streakDayVisual('pending').color).toBe('#a3a99c');
  });

  test('estado desconocido cae a pending', () => {
    expect(streakDayVisual('bogus')).toEqual(streakDayVisual('pending'));
  });
});
