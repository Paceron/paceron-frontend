// Salir de un equipo, desde el lado del corredor. El backend no lo deja mientras
// tenga cuotas vencidas (409); acá se avisa antes de que lo intente.

export const LEAVE_KEPT = 'Dejás de ver sus entrenamientos y competencias. Lo que ya registraste sigue en tu progreso. Para volver vas a tener que pedir el ingreso de nuevo.';

export function leaveOptions({ groupName = null, canLeaveGroup = false, hasDebt = false }) {
  return [
    canLeaveGroup ? { id: 'group', title: `Salir del grupo ${groupName}`, detail: 'Pasás al grupo principal y seguís en el equipo.', blocked: false } : null,
    { id: 'team', title: 'Salir del equipo', detail: hasDebt ? 'Primero tenés que pagar las cuotas vencidas.' : 'Dejás de ver sus entrenamientos y competencias.', blocked: hasDebt },
  ].filter(Boolean);
}
