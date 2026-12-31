import { Pressable, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';
import { useContentIsWide } from '../../hooks/use-content-is-wide.js';
import { ResponsiveSelectField } from '../forms/responsive-select-field.jsx';

export const ADMIN_SECTIONS = [
  { id: 'overview', label: 'Panel', icon: 'view-dashboard-outline' },
  { id: 'users', label: 'Usuarios', icon: 'account-group-outline', group: 'Personas' },
  { id: 'support', label: 'Soporte', icon: 'lifebuoy', group: 'Personas' },
  { id: 'plans', label: 'Planes y precios', icon: 'tag-outline', group: 'Negocio' },
  { id: 'access', label: 'Accesos', icon: 'shield-key-outline', group: 'Negocio' },
  { id: 'finance', label: 'Finanzas', icon: 'finance', group: 'Negocio' },
  { id: 'operations', label: 'Supervisión', icon: 'monitor-eye', group: 'Plataforma' },
  { id: 'tos', label: 'Términos', icon: 'file-document-edit-outline', group: 'Plataforma' },
];

// Ocho secciones no entran en una barra de pestañas: en ancho van en un menú
// agrupado y en angosto en un selector.
export function AdminNav({ active, onChange }) {
  const wide = useContentIsWide();
  const colors = useThemeColors();
  if (!wide) {
    return <ResponsiveSelectField className="mb-0" hideErrorRow hideLabel label="Sección" onChange={onChange} options={ADMIN_SECTIONS.map(({ id, label }) => ({ id, name: label }))} required value={active} />;
  }
  return (
    <View accessibilityLabel="Secciones de administración" className="w-[200px]" nativeID="admin-nav" role="navigation" testID="admin-nav">
      {ADMIN_SECTIONS.map(({ id, label, icon, group }, index) => {
        const selected = id === active;
        return (
          <View key={id} nativeID={`admin-nav-${id}-wrapper`} testID={`admin-nav-${id}-wrapper`}>
            {group && group !== ADMIN_SECTIONS[index - 1].group ? <Text className="mb-1 mt-3 px-3 text-xs text-muted-light dark:text-slate-400" nativeID={`admin-nav-group-${id}`} testID={`admin-nav-group-${id}`}>{group}</Text> : null}
            <Pressable
              accessibilityRole="link"
              aria-current={selected ? 'page' : undefined}
              className={`h-11 flex-row items-center gap-2.5 rounded-xl px-3 hover:opacity-80 active:opacity-70 ${selected ? 'bg-admin-tint dark:bg-admin-tint-dark' : ''}`}
              nativeID={`admin-nav-${id}`}
              onPress={() => onChange(id)}
              testID={`admin-nav-${id}`}
            >
              <MaterialCommunityIcons color={colors.onSurface} name={icon} size={18} />
              <Text className="text-sm font-semibold text-on-light dark:text-white" nativeID={`admin-nav-${id}-label`} testID={`admin-nav-${id}-label`}>{label}</Text>
            </Pressable>
          </View>
        );
      })}
    </View>
  );
}
