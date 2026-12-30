import { useState } from 'react';
import { Text, View } from 'react-native';
import { Button } from '../shared/button.jsx';
import { useSpeechDictation } from '../../hooks/use-speech-dictation.js';
import { speak, stopSpeaking } from '../../utils/speech.js';

// Botonera de voz del campo de anotaciones: micrófono (dictado, voz → texto) y
// altavoz (leer en voz alta, texto → voz). Los dos sentidos que pidió el
// usuario, con un solo campo de texto.
//
// El dictado ENTREGA el texto al terminar (onText), no en vivo: se acumula el
// resultado final y se emite una sola vez al hacer stop(), porque los
// resultados parciales de iOS se reemplazan por los finales y el texto
// parpadearía/dupicaría. Lo que se ve mientras se habla es el interim, que va
// en un renglón aparte debajo del campo.
export function VoiceAnnotationControls({ text, onAppendText }) {
  const [speaking, setSpeaking] = useState(false);
  const [ttsError, setTtsError] = useState(null);

  const dictation = useSpeechDictation({
    // Dictar AGREGA a lo que ya había: nunca pisa una nota escrita a mano.
    onText: (transcribed) => {
      const base = String(text ?? '').trim();
      onAppendText(base ? `${base} ${transcribed}` : transcribed);
    },
  });

  const handleToggleDictation = () => {
    if (dictation.listening) {
      dictation.stop();
    } else {
      setTtsError(null);
      dictation.clearError();
      dictation.start();
    }
  };

  // available === null → todavía no se probed, no deshabilitar por eso.
  const dictationEnabled = dictation.available !== false;

  const handleToggleSpeak = async () => {
    setTtsError(null);
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }
    const clean = String(text ?? '').trim();
    if (!clean) return;
    setSpeaking(true);
    try {
      await speak(clean);
    } catch {
      setTtsError('No pudimos leer la anotación en voz alta.');
    } finally {
      setSpeaking(false);
    }
  };

  const hasText = Boolean(String(text ?? '').trim());

  return (
    <View nativeID="session-review-voice-controls" testID="session-review-voice-controls">
      <View className="flex-row flex-wrap items-center gap-2" nativeID="session-review-voice-controls-row" testID="session-review-voice-controls-row">
        <Button disabled={!dictationEnabled} icon={dictation.listening ? 'stop' : 'microphone-outline'} idPrefix="session-review-voice-dictate-button" label={dictation.listening ? 'Terminar dictado' : 'Dictar'} level={dictation.listening ? 'danger' : 'quiet'} onPress={handleToggleDictation} size="sm" />
        <Button disabled={!hasText && !speaking} icon={speaking ? 'stop' : 'volume-high'} idPrefix="session-review-voice-speak-button" label={speaking ? 'Detener' : 'Escuchar'} onPress={handleToggleSpeak} size="sm" />
        {dictation.listening ? <Text className="min-w-0 flex-1 text-xs text-muted-light dark:text-slate-400" nativeID="session-review-voice-controls-hint" testID="session-review-voice-controls-hint">{dictation.interim ? `“${dictation.interim}”` : 'Escuchando…'}</Text> : null}
      </View>

      {(dictation.error || ttsError) && (
        <Text className="mt-1 text-xs text-amber-700 dark:text-amber-400" nativeID="session-review-voice-controls-error" testID="session-review-voice-controls-error">
          {dictation.error || ttsError}
        </Text>
      )}

      {dictation.available === false && (
        <Text className="mt-1 text-xs text-amber-700 dark:text-amber-400" nativeID="session-review-voice-controls-unavailable" testID="session-review-voice-controls-unavailable">
          El dictado no está disponible en esta versión de la app.
        </Text>
      )}
    </View>
  );
}
