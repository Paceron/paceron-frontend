// Cómo se ve cada tipo de aviso. `tone` es ámbar si espera algo de quien lo lee.
const KINDS = {
  achievement_unlocked: { icon: 'medal-outline' },
  calendar_changed: { icon: 'calendar-edit' },
  competition_approved: { icon: 'sword-cross' },
  competition_finished: { icon: 'flag-checkered' },
  competition_proposed: { icon: 'sword-cross', tone: 'warn' },
  competition_rejected: { icon: 'sword-cross' },
  invitation_received: { icon: 'email-outline', tone: 'warn' },
  invitation_response: { icon: 'email-open-outline' },
  join_request_accepted: { icon: 'account-check-outline' },
  join_request_received: { icon: 'account-plus-outline', tone: 'warn' },
  join_request_rejected: { icon: 'account-remove-outline' },
  password_changed: { icon: 'shield-check-outline' },
  payment_received: { icon: 'cash-check' },
  session_cancelled: { icon: 'calendar-remove', tone: 'warn' },
  team_member_left: { icon: 'account-arrow-right-outline' },
  team_removed: { icon: 'account-off-outline' },
};

export const noticeLook = (type) => ({ tone: 'normal', icon: 'bell-outline', ...KINDS[type] });

const startOfDay = (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();

// Agrupa por cercanía conservando el orden, que ya viene del más nuevo al más viejo.
export function groupNotices(items, now = new Date()) {
  const today = startOfDay(now);
  const titleOf = (item) => {
    const days = Math.round((today - startOfDay(new Date(item.createdAt))) / 86_400_000);
    if (days <= 0) return 'Hoy';
    if (days === 1) return 'Ayer';
    return days < 7 ? 'Esta semana' : 'Antes';
  };
  const groups = [];
  items.forEach((item) => {
    const title = titleOf(item);
    if (groups[groups.length - 1]?.title === title) groups[groups.length - 1].items.push(item);
    else groups.push({ title, items: [item] });
  });
  return groups;
}

// El rol con el que hay que estar para abrir un aviso, en los nombres del front.
export const roleOfNotice = (notice) => ({ corredor: 'runner', entrenador: 'trainer' })[notice.role] ?? null;

// La hora si es de hoy o de ayer, que el grupo ya lo dice; si no, la fecha.
export function noticeTime(iso, now = new Date()) {
  const date = new Date(iso);
  const pad = (value) => String(value).padStart(2, '0');
  const days = Math.round((startOfDay(now) - startOfDay(date)) / 86_400_000);
  return days <= 1 ? `${pad(date.getHours())}:${pad(date.getMinutes())}` : `${pad(date.getDate())}/${pad(date.getMonth() + 1)}, ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
