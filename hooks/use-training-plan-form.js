import { useState } from 'react';
import { buildEmptyPlanDays, buildEmptyActivity, densifyPlanDays } from '../utils/training-plan-days.js';

// Estado + validación del formulario de crear/editar un plan de
// entrenamiento — mismo patrón que hooks/use-team-general-info-form.js
// (un hook compartido por CreateTrainingPlanScreen y
// EditTrainingPlanScreen, cada una con su propio `initial`).
//
// `days` es una lista de N slots ({sequenceNo, activities: []}), uno
// por cada día del plan — `days.length` es el dayCount actual, y
// `getValues().dayCount` siempre coincide con esa longitud (el backend
// lo exige explícito y lo valida como autoritativo, nunca lo deriva de
// las filas — ver §8.6 de la spec). Un slot sin actividades es un día
// de descanso: no tiene `kind` propio, el form lo rotula "Descanso" al
// leerlo.
export function useTrainingPlanForm({ initial, ownerId } = {}) {
  const [name, setName] = useState(initial?.name ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [days, setDays] = useState(
    initial ? densifyPlanDays(initial.dayCount ?? initial.days?.length ?? 7, initial.days) : buildEmptyPlanDays(7)
  );
  const [errors, setErrors] = useState({});

  // Agrega una actividad al final del slot — la nueva fila entra en
  // `position: activities.length + 1`, nunca pisa las existentes.
  const addActivity = (sequenceNo) => {
    setDays((prev) => prev.map((day) => {
      if (day.sequenceNo !== sequenceNo) return day;
      return { ...day, activities: [...day.activities, buildEmptyActivity(day.activities.length + 1)] };
    }));
  };

  // Actualiza solo la actividad direccionada por (sequenceNo, position)
  // — el resto del slot (y de todos los demás) queda intacto.
  const updateActivity = (sequenceNo, position, updates) => {
    setDays((prev) => prev.map((day) => {
      if (day.sequenceNo !== sequenceNo) return day;
      return {
        ...day,
        activities: day.activities.map((activity) => (activity.position === position ? { ...activity, ...updates } : activity)),
      };
    }));
  };

  // Quita la actividad en esa posición y RENUMERA las que quedan — sin
  // esto el payload viaja con un hueco en `position` que no refleja el
  // orden real del array (Ruling A de la Tarea 12). Aplica igual si el
  // slot queda vacío (pasa a mostrarse como "Descanso").
  const removeActivity = (sequenceNo, position) => {
    setDays((prev) => prev.map((day) => {
      if (day.sequenceNo !== sequenceNo) return day;
      const remaining = day.activities.filter((activity) => activity.position !== position);
      return { ...day, activities: remaining.map((activity, i) => ({ ...activity, position: i + 1 })) };
    }));
  };

  // Sube o baja la cantidad de días — agrega/quita slots del final de
  // la lista para no reordenar los que ya están cargados (y sus
  // actividades viajan con ellos: bajar la cantidad descarta de
  // cuajo los slots que caen afuera, actividades incluidas). Clampeado
  // a [2, 31] acá mismo, no solo en el input que lo llama (defensa
  // contra un valor inválido que llegue por otro lado).
  const setDayCount = (nextCount) => {
    const clamped = Math.max(2, Math.min(31, nextCount));
    setDays((prev) => {
      if (clamped === prev.length) return prev;
      if (clamped < prev.length) return prev.slice(0, clamped);
      const extra = Array.from({ length: clamped - prev.length }, (_, i) => ({
        sequenceNo: prev.length + i + 1,
        activities: [],
      }));
      return [...prev, ...extra];
    });
  };

  const validate = () => {
    const next = {};
    if (!name.trim()) next.name = 'Ingresá un nombre para el plan.';

    if (days.length < 2 || days.length > 31) next.days = 'El plan tiene que tener entre 2 y 31 días.';

    // Cada regla nombra sus días y los deja en `dayNumbers` para marcarlos.
    const check = (message, isBad) => {
      const numbers = days.filter((d) => d.activities.some(isBad)).map((d) => d.sequenceNo);
      if (!numbers.length) return;
      const names = numbers.length === 1
        ? `Día ${numbers[0]}`
        : `Días ${numbers.slice(0, -1).join(', ')} y ${numbers[numbers.length - 1]}`;
      next.days = `${names}: ${message}`;
      next.dayNumbers = numbers;
    };

    check('Elegí una sesión para cada día de entrenamiento.', (a) => a.kind === 'training' && !a.sessionId);
    check('Ingresá el nombre de la actividad en las marcadas como "Otra actividad".', (a) => a.kind === 'other' && !a.otherName?.trim());
    // El horario no depende de `isPresencial`: a medias o invertido también es
    // un 422 del backend en una actividad asíncrona.
    check('Revisá el horario: hace falta desde y hasta, y hasta debe ser posterior a desde.', (a) => (a.presencialTimeFrom || a.presencialTimeTo) && (!a.presencialTimeFrom || !a.presencialTimeTo || a.presencialTimeTo <= a.presencialTimeFrom));
    check('Elegí la ubicación de las actividades presenciales.', (a) => a.isPresencial && !a.presencialLocation);

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const getValues = () => ({
    ownerId,
    name: name.trim(),
    description: description.trim(),
    dayCount: days.length,
    days,
  });

  return {
    name, setName,
    description, setDescription,
    days, setDayCount,
    addActivity, updateActivity, removeActivity,
    errors,
    validate,
    getValues,
  };
}
