// Un nombre como lo escribió la persona, con la primera letra en mayúscula. Es solo
// para mostrar: lo guardado no se toca.
export function displayName(name) {
  const text = String(name ?? '').trim();
  return text ? text[0].toLocaleUpperCase('es') + text.slice(1) : '';
}
