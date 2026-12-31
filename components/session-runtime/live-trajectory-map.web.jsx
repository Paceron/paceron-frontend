import { lazyMap } from '../shared/lazy-map.jsx';

// El mapa baja recién cuando hace falta: la librería pesa más de 1 MB.
export const LiveTrajectoryMap = lazyMap(() => import('./live-trajectory-map-gl.jsx').then((module) => ({ default: module.LiveTrajectoryMap })), 'live-trajectory-map');
