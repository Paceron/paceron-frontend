/**
 * Decide tap action on avatar by ownership and photo presence.
 *
 * @param {Object} config
 * @param {boolean} config.editable - user can edit this avatar
 * @param {boolean} config.viewable - user can view this avatar (read-only)
 * @param {boolean} config.hasPhoto - avatar has a photo
 * @returns {'view-editable' | 'view-readonly' | 'none'}
 */
export function resolveAvatarTap({ editable, viewable, hasPhoto }) {
  // Editable siempre abre el visor: ahí vive "Cambiar foto". Elegir archivo
  // directo desde el avatar sorprendía al tocar la foto y hacía imposible
  // previsualizar el estado actual (o el placeholder sin foto).
  if (editable) {
    return 'view-editable';
  }

  // viewable, only if has photo
  if (viewable && hasPhoto) {
    return 'view-readonly';
  }

  // all other cases: no tap action
  return 'none';
}
