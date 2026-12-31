// La cascada de filtros del dashboard: tipo → ejercicio → rangos. Acá vive la
// parte que se puede probar, que es la que decide qué ejercicios hay para elegir
// y qué pasa con el ejercicio que ya estaba elegido cuando el tipo cambia.
//
// Por qué es lógica pura y no JSX: el proyecto no testea render de componentes
// (CLAUDE.md, "Testing"), así que una condición mal puesta en un `onPress` no
// falla nunca. Estas dos funciones son el filtro de esa condición.

import { isSameId } from './id-match.js';

// Los TRES tipos con métrica. `liviano` y `elongacion` no se ofrecen: sus series
// son `warmup`/`cooldown` y nunca pasarían el filtro `role = 'main'` del
// backend, así que un filtro por ellos siempre devolvería vacío — peor que no
// ofrecerlo, porque el usuario elige algo y no entiende el vacío.
// El orden es el de utils/exercise-field-matrix.js (los dos de velocidad
// primero, el de ritmo último).
export const METRIC_KINDS = ['ritmo_continuo', 'velocidad_distancia', 'velocidad_tiempo'];

// Los tipos que tienen al menos un ejercicio en el catálogo del equipo. Un tipo
// sin ejercicios no se ofrece: el backend responde 404 a un `kind` que no
// resuelve a ningún ejercicio del owner (`catalogExercisesInScope`), así que
// elegirlo llevaba a "recurso inexistente" en vez de a un dashboard vacío.
export function availableMetricKinds(exercises) {
  const present = new Set((exercises ?? []).map((exercise) => exercise?.kind));
  return METRIC_KINDS.filter((kind) => present.has(kind));
}

// Los ejercicios que se ofrecen para un tipo. Sin tipo elegido —el "todos",
// que es el valor vacío— ofrece los de los tres tipos métricos, nunca los cinco.
export function exercisesForKind(exercises, kind) {
  const allowed = kind ? [kind] : METRIC_KINDS;
  return (exercises ?? []).filter((exercise) => allowed.includes(exercise?.kind));
}

