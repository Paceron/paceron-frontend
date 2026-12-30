import { lazyMap } from '../shared/lazy-map.jsx';

// El mapa baja recién cuando hace falta: la librería pesa más de 1 MB.
export const LocationPicker = lazyMap(() => import('./location-picker-gl.jsx').then((module) => ({ default: module.LocationPicker })), 'location-picker');
