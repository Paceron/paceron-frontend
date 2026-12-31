import { Text, View } from 'react-native';
import { complianceTone, formatCompliance } from '../../utils/comparison-format.js';

// Chip del % de cumplimiento coloreado por tono (utils/comparison-format.js):
// lo bueno va sin fondo, y lo bajo en ámbar. El rojo queda para lo cancelado. Mismo par claro/oscuro en todas las
// pantallas de la comparación, por eso vive acá y no repetido por pantalla.
export const COMPLIANCE_TONE_CLASSES = {
  good: { bg: 'bg-transparent', text: 'text-on-light dark:text-white' },
  partial: { bg: 'bg-amber-100 dark:bg-amber-500/15', text: 'text-amber-800 dark:text-amber-400' },
  low: { bg: 'bg-amber-100 dark:bg-amber-500/15', text: 'text-amber-800 dark:text-amber-400' },
};

// Colores del SVG del gráfico, mismo criterio que los chips.
// pending: sesión de hoy sin terminar, que todavía no cuenta en el promedio.
export const COMPLIANCE_TONE_FILL = { good: '#8cc63e', partial: '#f59e0b', low: '#b45309', pending: '#94a3b8' };

export function ComplianceBadge({ pct, size = 'sm', idPrefix }) {
  const tone = COMPLIANCE_TONE_CLASSES[complianceTone(pct)];
  const large = size === 'lg';
  return (
    <View className={`items-center justify-center rounded-full ${tone.bg} ${large ? 'px-4 py-1.5' : 'px-2.5 py-0.5'}`} nativeID={`${idPrefix}-badge`} testID={`${idPrefix}-badge`}>
      <Text className={`font-bold ${tone.text} ${large ? 'text-2xl' : 'text-[13px]'}`} nativeID={`${idPrefix}-badge-text`} testID={`${idPrefix}-badge-text`}>
        {formatCompliance(pct)}
      </Text>
    </View>
  );
}
