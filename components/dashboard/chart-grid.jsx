import { createContext, useContext } from 'react';
import { View } from 'react-native';
import { useContentIsWide } from '../../hooks/use-content-is-wide.js';
import { ChartCard } from './charts/chart-surface.jsx';

// En el PDF cada gráfico va a todo el ancho; en pantalla, según su `span`.
const FullWidthContext = createContext(false);

export function ChartGrid({ id, forceExpanded = false, children }) {
  return (
    <FullWidthContext.Provider value={forceExpanded}>
      <View className="-mx-2.5 flex-row flex-wrap items-stretch" nativeID={id} testID={id}>{children}</View>
    </FullWidthContext.Provider>
  );
}

const SPAN = { full: '100%', wide: '60%', narrow: '40%', half: '50%' };

// Hueco de la grilla para algo que ya trae su tarjeta.
export function ChartGridSlot({ id, span = 'half', children }) {
  const full = useContext(FullWidthContext);
  const wide = useContentIsWide();
  return <View className="px-2.5" nativeID={`${id}-slot`} style={{ width: full || !wide ? '100%' : SPAN[span] }} testID={`${id}-slot`}>{children}</View>;
}

export function ChartGridItem({ id, title, description, subtitle, action = null, span = 'half', children }) {
  const full = useContext(FullWidthContext);
  return (
    <ChartGridSlot id={id} span={span}>
      <ChartCard action={full ? null : action} description={description} id={id} subtitle={subtitle} title={title}>{children}</ChartCard>
    </ChartGridSlot>
  );
}
