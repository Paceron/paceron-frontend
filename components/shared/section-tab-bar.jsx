import { TabBar } from './tab-bar.jsx';

// Pestañas de primer nivel de una pantalla (Calendario/Historial). Es la misma
// barra subrayada que el resto; conserva los ids históricos `<prefijo>-tab-*`.
export function SectionTabBar({ tabs, active, onChange, idPrefix }) {
  return <TabBar active={active} onChange={onChange} scope={`${idPrefix}-tab`} tabs={tabs} />;
}
