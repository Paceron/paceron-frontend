// Geometría del "Dibujo de Trayectoria": convierte una lista de puntos GPS en
// una polilínea lista para dibujar dentro de un recuadro de tamaño fijo,
// manteniendo las proporciones (a escala) y sin deformar el recorrido.
//
// Puro a propósito (sin SVG ni React) para poder testearlo con Jest: el
// componente solo pega el path que sale de acá.

import { haversineMeters } from './distance.js';

const round = (n) => Math.round(n * 100) / 100;

