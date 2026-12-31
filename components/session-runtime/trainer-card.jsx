import { ListRow } from '../shared/list-row.jsx';
import { TRAINER_MARKER_COLOR } from '../../utils/participant-color.js';
import { ParticipantAvatar } from './participant-avatar.jsx';

// El entrenador participa de la sesión (se une con su propio Play, Gap 26)
// pero NO es un corredor más -- no tiene series/ejercicios, ningún badge de
// estado de corredor (completado/interrumpido/etc.) le corresponde. Esta card
// lo muestra separado del listado de participantes, con el mismo color ámbar
// que ya lo identifica en el mapa (TRAINER_MARKER_COLOR) en vez del color por
// hash de colorForUserId que usan los corredores -- usada en el pre-start, la
// lista de participantes en vivo y el resumen post-sesión del entrenador.
export function TrainerCard({ name, photoUrl, idPrefix }) {
  return <ListRow detail="Entrenador" first idPrefix={idPrefix} leading={<ParticipantAvatar color={TRAINER_MARKER_COLOR} idPrefix={`${idPrefix}-avatar`} name={name} photoUrl={photoUrl} size={36} />} title={name} />;
}
