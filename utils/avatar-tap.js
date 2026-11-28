/**
 * Decide tap action on avatar by ownership and photo presence.
 *
 * @param {Object} config
 * @param {boolean} config.editable - user can edit this avatar
 * @param {boolean} config.viewable - user can view this avatar (read-only)
 * @param {boolean} config.hasPhoto - avatar has a photo
 * @returns {'pick' | 'view-editable' | 'view-readonly' | 'none'}
 */
export function resolveAvatarTap({ editable, viewable, hasPhoto }) {
  // editable takes precedence
  if (editable) {
    return hasPhoto ? 'view-editable' : 'pick';
  }

  // viewable, only if has photo
  if (viewable && hasPhoto) {
    return 'view-readonly';
  }

  // all other cases: no tap action
  return 'none';
}
