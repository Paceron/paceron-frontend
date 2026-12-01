export function findFeedbackIdForSet(groups, exerciseInstanceId, setNumber) {
  const group = (Array.isArray(groups) ? groups : []).find((item) => String(item.exerciseId) === String(exerciseInstanceId));
  return group?.sets?.find((set) => set.setNumber === setNumber)?.id ?? null;
}
