import { streakDayVisual } from '../utils/streak-day-status.js';

describe('streakDayVisual', () => {
  test('completed -> verde de marca', () => {
    expect(streakDayVisual('completed')).toEqual({ color: '#8cc63e', textColor: '#111518', label: 'Completado' });
  });

  test('pending -> texto oscuro (fondo claro)', () => {
    expect(streakDayVisual('pending').textColor).toBe('#1d211b');
  });

  test('failed -> rojo', () => {
    expect(streakDayVisual('failed').color).toBe('#be123c');
  });

  test('skipped -> gris oscuro', () => {
    expect(streakDayVisual('skipped').color).toBe('#64748b');
  });

  test('pending -> neutro', () => {
    expect(streakDayVisual('pending').color).toBe('#a3a99c');
  });

  test('estado desconocido cae a pending', () => {
    expect(streakDayVisual('bogus')).toEqual(streakDayVisual('pending'));
  });
});
