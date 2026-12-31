// El compilador de React memoiza solo los componentes: menos dibujo de más, sobre
// todo en el teléfono. Quedan afuera los que manejan gestos, GPS o cronómetro,
// porque un cambio ahí solo se puede comprobar en un dispositivo.
const NOT_COMPILED = ['/node_modules/', '/components/session-runtime/', '/session-drag-and-drop', '/hooks/use-gps', '/hooks/use-session-gps', '/hooks/use-trainer-session-runtime', '/hooks/use-live-session-runtime'];

// Sin esto lee `x.id` antes del `if (!x) return` cuando una función lo usa más
// adelante, y la pantalla se cae con un dato vacío (le pasó a Catálogo).
const SAFE = { enableTreatFunctionDepsAsConditional: true };

module.exports = function (api) {
  api.cache(true);

  return {
    presets: [
      ['babel-preset-expo', { 'react-compiler': { environment: SAFE, sources: (filename) => !NOT_COMPILED.some((part) => filename.replace(/\\/g, '/').includes(part)) } }],
      'nativewind/babel',
    ],
    plugins: ['react-native-reanimated/plugin'],
  };
};
