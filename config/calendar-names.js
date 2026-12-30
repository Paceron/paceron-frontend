// Nombres de meses y días. El día 0 es domingo, como en Date#getDay.
export const MONTH_NAMES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
export const MONTH_NAMES_SHORT = MONTH_NAMES.map((name) => name.slice(0, 3));
export const DAY_NAMES = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
export const DAY_NAMES_SHORT = DAY_NAMES.map((name) => name.slice(0, 3));
