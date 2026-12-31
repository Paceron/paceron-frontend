// La librería de mapas de la web, que baja la primera vez que se abre uno. Tiene
// que haber un solo `import()`: si cada mapa la importara por su cuenta, el
// empaquetador la movería a lo que comparten todas las pantallas.
let library = null;

export const loadMaplibre = () => import('./maplibre-lib.js').then((module) => { library = module.default; });

// Los mapas se montan recién después de loadMaplibre (ver shared/lazy-map.jsx).
export const maplibregl = new Proxy({}, { get: (_, name) => library?.[name] });
