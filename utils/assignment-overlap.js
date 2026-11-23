// Predicado de solapamiento medio abierto para asignaciones de calendario, y
// el agrupado en cadenas de solapamiento. Separado de la geometría
// (utils/day-grid-layout.js) porque también lo usa el aviso de colisión (que
// no dibuja nada) — ver design.md §10.1/§9.1.
//
// `timeFrom`/`timeTo` son strings `'HH:MM'` con cero-padding de dos dígitos:
// comparar los strings directo alcanza y es más barato que parsear a minutos,
// porque con ese padding el orden lexicográfico y el cronológico coinciden.
// Mismo criterio que usa el backend. Solo convertimos a número en
// day-grid-layout.js, donde hace falta aritmética real (topPx/heightPx).

const hasWindow = (a) => typeof a?.timeFrom === 'string' && typeof a?.timeTo === 'string';

const isCancelled = (a) => a?.kind === 'cancelled';

// La regla de medio abierto en sí, en un solo lugar: un borde de inicio
// "entra" en un rango [_, end) si arranca estrictamente antes de que ese
// rango termine. Bordes que se tocan (start === end) NO entran — es lo que
// distingue esto de un simple cruce de bordes. `overlaps()` y
// `groupOverlapping()` comparten este helper en vez de llevar cada uno su
// propio `<`, para que una futura corrección/extensión de la regla no
// tenga que propagarse a mano entre los dos (ver nota del code review que
// encontró la duplicación).
const startsBefore = (start, end) => start < end;

// Intervalo medio abierto [from, to): dos ventanas solapan si cada una
// arranca antes de que la otra termine. Bordes que se tocan (una termina
// justo cuando la otra arranca) no solapan — es lo que distingue este
// predicado de un simple "cruce de bordes" y lo que exige la contención
// (una ventana entera adentro de otra) también cuente como solapamiento.
export function overlaps(a, b) {
  if (isCancelled(a) || isCancelled(b)) return false;
  if (!hasWindow(a) || !hasWindow(b)) return false;
  return startsBefore(a.timeFrom, b.timeTo) && startsBefore(b.timeFrom, a.timeTo);
}

// Agrupa en cadenas de solapamiento: recorre ordenado por timeFrom
// arrastrando el timeTo máximo visto en la cadena abierta. Una cadena es
// transitiva — A y C pueden no solaparse entre sí, pero si B solapa a ambos
// los tres quedan en el mismo grupo (A-B-C es un solo tramo continuo).
//
// Las sin horario y las canceladas nunca se encadenan con nada (overlaps ya
// las descarta), así que cada una queda sola en su propio grupo de 1.
export function groupOverlapping(assignments) {
  const list = Array.isArray(assignments) ? assignments : [];
  if (list.length === 0) return [];

  const chainable = [];
  const solo = [];
  for (const a of list) {
    if (hasWindow(a) && !isCancelled(a)) chainable.push(a);
    else solo.push(a);
  }

  chainable.sort((a, b) => (a.timeFrom < b.timeFrom ? -1 : a.timeFrom > b.timeFrom ? 1 : 0));

  const groups = [];
  let currentGroup = null;
  let chainEnd = null; // timeTo máximo de la cadena abierta

  for (const a of chainable) {
    if (currentGroup && startsBefore(a.timeFrom, chainEnd)) {
      currentGroup.push(a);
      if (a.timeTo > chainEnd) chainEnd = a.timeTo;
    } else {
      currentGroup = [a];
      chainEnd = a.timeTo;
      groups.push(currentGroup);
    }
  }

  for (const a of solo) groups.push([a]);

  return groups;
}
