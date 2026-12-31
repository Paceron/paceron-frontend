import { useState } from 'react';
import { View } from 'react-native';
import { Button } from '../shared/button.jsx';
import { useContentIsWide } from '../../hooks/use-content-is-wide.js';
import Toast from 'react-native-toast-message';
import { notifyError, notifySuccess } from '../../utils/haptics.js';
// Sin extensión a propósito: hay split .js / .web.js y Metro solo resuelve por
// plataforma cuando el specifier no la trae (quirk en CLAUDE.md).
import { shareReceiptPdf } from '../../services/receipt';
import { shareCsv } from '../../services/csv-export';

// Botones "CSV" y "PDF" de la comparación. Reciben funciones que arman el
// contenido recién al tocar (no se arma un PDF que nadie pidió). El PDF sale
// por el mismo camino que los comprobantes de pago (services/receipt).
export function ComparisonExportButtons({ buildCsv, buildPdfHtml, fileBaseName, disabled = false, idPrefix }) {
  const wide = useContentIsWide();
  const [busy, setBusy] = useState(null); // 'csv' | 'pdf' | null

  const run = async (kind) => {
    if (busy || disabled) return;
    setBusy(kind);
    try {
      if (kind === 'csv') {
        await shareCsv({ csv: buildCsv(), fileName: `${fileBaseName}.csv` });
      } else {
        await shareReceiptPdf({ html: buildPdfHtml(), fileName: `${fileBaseName}.pdf` });
      }
      notifySuccess();
    } catch (error) {
      notifyError();
      Toast.show({ type: 'error', text1: kind === 'csv' ? 'No pudimos exportar el CSV' : 'No pudimos generar el PDF', text2: error?.message });
    } finally {
      setBusy(null);
    }
  };

  const button = (kind, label) => <Button size={wide ? 'md' : 'sm'} accessibilityLabel={`Exportar a ${label}`} disabled={disabled || (Boolean(busy) && busy !== kind)} icon="download-outline" idPrefix={`${idPrefix}-${kind}`} label={label} loading={busy === kind} onPress={() => run(kind)} />;

  return (
    <View className="flex-row flex-wrap items-center gap-2" nativeID={idPrefix} testID={idPrefix}>
      {button('csv', 'CSV')}
      {button('pdf', 'PDF')}
    </View>
  );
}
