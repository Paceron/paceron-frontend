import { lazyMap } from '../shared/lazy-map.jsx';

// El mapa baja recién cuando hace falta: la librería pesa más de 1 MB.
export const RouteDrawPicker = lazyMap(() => import('./route-draw-picker-gl.jsx').then((module) => ({ default: module.RouteDrawPicker })), 'route-draw-picker');
