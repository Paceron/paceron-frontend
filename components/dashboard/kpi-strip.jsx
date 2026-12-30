import { View } from 'react-native';
import { useContentIsWide } from '../../hooks/use-content-is-wide.js';

// Las seis cifras en una sola tarjeta. En ancho van en una fila; en angosto, de
// a dos. El PDF se arma a 768 px fijos, así que ahí van de a tres (`report`).
//
// `emphasisKey` es la cifra que va sobre el verde: la primera, una sola.
//
// `active` es la cifra con la explicación abierta: su celda y la tarjeta suben de
// capa, si no la tapan las hermanas, que se pintan después.
export function KpiStrip({ id, items, active, emphasisKey = null, report = false, renderItem }) {
  const wide = useContentIsWide();
  const columns = report ? 3 : wide ? items.length : 2;
  return (
    <View
      className="mb-5 flex-row flex-wrap rounded-2xl border border-line-light bg-surface-light dark:border-slate-800 dark:bg-surface"
      nativeID={id}
      style={{ position: 'relative', zIndex: active ? 1 : 0 }}
      testID={id}
    >
      {items.map((item, index) => (
        <View
          className={`border-line-light p-1 dark:border-slate-800 ${index % columns === 0 ? '' : 'border-l'} ${index < columns ? '' : 'border-t'} ${item.key === emphasisKey ? `bg-hero ${columns === items.length ? 'rounded-l-2xl' : 'rounded-tl-2xl'}` : ''}`}
          key={item.key}
          nativeID={`${id}-cell-${item.key}`}
          style={{ width: `${100 / columns}%`, zIndex: active === item.key ? 1 : 0 }}
          testID={`${id}-cell-${item.key}`}
        >
          {renderItem(item)}
        </View>
      ))}
    </View>
  );
}
