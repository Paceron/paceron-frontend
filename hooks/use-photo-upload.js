import { useRef, useState } from 'react';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import Toast from 'react-native-toast-message';
import { notifyError, notifySuccess } from '../utils/haptics.js';
// SIN extensión: en web tiene que cargar `shrink-photo.web.js`.
import { shrinkPhoto } from '../utils/shrink-photo';

const MAX_BYTES = 5 * 1024 * 1024;

// Elegir, subir y quitar una foto (la de perfil o la del equipo). La elegida se
// ve apenas se elige y sigue ahí hasta que la subida está lista para mostrarse.
// `upload({ uri, mimeType })` devuelve { success, url, error }; `remove()`, { success, error }.
export function usePhotoUpload({ upload, remove, noun = 'foto' }) {
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState(null);
  // El visor tapa los avisos de la pantalla, así que el error va también adentro.
  const [error, setError] = useState(null);
  const picking = useRef(false);

  const fail = (title, detail) => {
    notifyError();
    setError([title, detail].filter(Boolean).join('. '));
    Toast.show({ type: 'error', text1: title, text2: detail });
  };

  const pick = async () => {
    if (picking.current || busy) return;
    picking.current = true;
    setError(null);
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        fail('Falta el permiso', 'Habilitá el acceso a tus fotos para elegir una.');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({ allowsEditing: true, aspect: [1, 1], mediaTypes: ['images'], quality: 0.8 });
      if (result.canceled) return;
      setPreview(result.assets[0].uri);
      setBusy(true);
      const photo = await shrinkPhoto(result.assets[0]);
      if (photo.size > MAX_BYTES) {
        fail('La imagen es muy grande', 'El máximo es 5 MB.');
        return;
      }
      const uploaded = await upload({ mimeType: photo.mimeType, uri: photo.uri });
      if (!uploaded.success) {
        fail(`No pudimos subir la ${noun}`, uploaded.error);
        return;
      }
      if (uploaded.url) await Image.prefetch(uploaded.url).catch(() => {});
      notifySuccess();
      Toast.show({ type: 'success', text1: `La ${noun} quedó actualizada` });
    } catch (cause) {
      fail(`No pudimos subir la ${noun}`, cause?.message);
    } finally {
      picking.current = false;
      setPreview(null);
      setBusy(false);
    }
  };

  const clear = async () => {
    setError(null);
    setBusy(true);
    const result = await remove();
    setBusy(false);
    if (result.success) Toast.show({ type: 'success', text1: `Quitaste la ${noun}` });
    else fail(`No pudimos quitar la ${noun}`, result.error);
  };

  return { busy, clear, error, pick, preview };
}
