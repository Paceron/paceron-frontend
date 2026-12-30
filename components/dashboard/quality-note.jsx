import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';
import { describeQuality } from '../../utils/dashboard-filter-bar.js';
import { Collapsible } from '../shared/collapsible.jsx';

// Sobre cuántas series se calculó lo de arriba y, si hace falta, qué quedó
// afuera. Una suma de "avisos" no decía si preocuparse: esto sí.
export function QualityNote({ quality, counted, id = 'dashboard-quality' }) {
  const colors = useThemeColors();
  const [open, setOpen] = useState(false);
  const { notes, total, warn } = describeQuality(quality, counted);
  const summary = total === counted
    ? `Calculado con las ${counted.toLocaleString('es-AR')} series del período`
    : `Calculado con ${counted.toLocaleString('es-AR')} de ${total.toLocaleString('es-AR')} series`;
  return (
    <View className="mb-5" nativeID={id} testID={id}>
      <Pressable
        accessibilityLabel={`${summary}. ${notes.length ? (open ? 'Ocultar detalle' : 'Ver detalle') : ''}`}
        accessibilityRole={notes.length ? 'button' : undefined}
        accessibilityState={{ expanded: open }}
        className="min-h-[36px] flex-row flex-wrap items-center gap-x-2 gap-y-0.5 self-start rounded-lg px-1.5 hover:bg-surface-light-3 active:opacity-70 dark:hover:bg-surface-2"
        disabled={!notes.length}
        hitSlop={4}
        nativeID={`${id}-toggle`}
        onPress={() => setOpen((value) => !value)}
        testID={`${id}-toggle`}
      >
        <MaterialCommunityIcons color={warn ? colors.warn : colors.onSurfaceVariant} name={warn ? 'alert-outline' : 'database-check-outline'} size={16} />
        <Text className={`text-[13px] ${warn ? 'font-semibold text-amber-800 dark:text-amber-400' : 'text-muted-light dark:text-slate-400'}`} nativeID={`${id}-summary`} testID={`${id}-summary`}>{summary}</Text>
        {notes.length ? <Text className="text-[13px] font-bold text-accent-deep dark:text-primary" nativeID={`${id}-action`} testID={`${id}-action`}>{open ? 'Ocultar' : total === counted ? 'Ver aclaraciones' : 'Ver qué quedó afuera'}</Text> : null}
      </Pressable>
      <Collapsible expanded={open} idPrefix={`${id}-panel`}>
        <View className="mt-2 rounded-2xl border border-line-light bg-surface-light px-4 py-1.5 dark:border-slate-800 dark:bg-surface" nativeID={`${id}-notes`} testID={`${id}-notes`}>
          {notes.map((note, index) => (
            <View className={`flex-row items-start gap-3 py-2.5 ${index ? 'border-t border-line-light dark:border-slate-800' : ''}`} key={note.id} nativeID={`${id}-note-${note.id}`} testID={`${id}-note-${note.id}`}>
              <MaterialCommunityIcons color={note.excluded ? colors.warn : colors.onSurfaceVariant} name={note.excluded ? 'minus-circle-outline' : 'information-outline'} size={17} style={{ marginTop: 1 }} />
              <View className="min-w-0 flex-1" nativeID={`${id}-note-${note.id}-text`} testID={`${id}-note-${note.id}-text`}>
                <Text className="text-sm font-semibold text-on-light dark:text-white" nativeID={`${id}-note-${note.id}-title`} testID={`${id}-note-${note.id}-title`}>{note.title}</Text>
                <Text className="mt-0.5 text-[13px] text-muted-light dark:text-slate-400" nativeID={`${id}-note-${note.id}-detail`} testID={`${id}-note-${note.id}-detail`}>{note.detail}</Text>
              </View>
            </View>
          ))}
        </View>
      </Collapsible>
    </View>
  );
}
