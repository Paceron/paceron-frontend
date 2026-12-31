// Un color fijo por grupo en todas las pantallas (DESIGN.md, "Grupos"). Ninguno
// es verde, ámbar ni rojo, para que un grupo no parezca un estado.
export const GROUP_COLORS = [
  { light: '#2563eb', dark: '#60a5fa', tintLight: '#dbe6fe', tintDark: '#1c3260', textLight: '#1e40af', textDark: '#bfdbfe' },
  { light: '#7c3aed', dark: '#a78bfa', tintLight: '#ebe3fd', tintDark: '#37245f', textLight: '#5b21b6', textDark: '#ddd6fe' },
  { light: '#0e7490', dark: '#22d3ee', tintLight: '#d3eef4', tintDark: '#113f4c', textLight: '#155e75', textDark: '#a5f3fc' },
  { light: '#a21caf', dark: '#e879f9', tintLight: '#f8e0fa', tintDark: '#4d1a53', textLight: '#86198f', textDark: '#f5d0fe' },
];

// El orden sale del id, que no cambia: renombrar un grupo o agregar otro no le
// mueve el color a los que ya estaban. Con más de cuatro grupos se repiten.
export function groupColorIndex(groupId, groups = []) {
  if (groupId == null) return null;
  const ids = groups.map((g) => String(g.id)).sort((a, b) => a.localeCompare(b, 'es', { numeric: true }));
  const index = ids.indexOf(String(groupId));
  return index < 0 ? null : index % GROUP_COLORS.length;
}
