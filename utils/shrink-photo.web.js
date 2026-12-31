// En la web el selector entrega el archivo tal cual (una foto de celular pesa
// varios MB y puede ser vertical). Se recorta al centro en cuadrado y se achica
// antes de subir: tarda mucho menos y se ve igual.
const SIDE = 960;

export async function shrinkPhoto(asset) {
  const original = { mimeType: asset.mimeType, size: asset.fileSize ?? 0, uri: asset.uri };
  try {
    const blob = await fetch(asset.uri).then((response) => response.blob());
    // `from-image` respeta la rotación con la que se sacó la foto.
    const bitmap = await createImageBitmap(blob, { imageOrientation: 'from-image' });
    const crop = Math.min(bitmap.width, bitmap.height);
    const side = Math.min(SIDE, crop);
    const canvas = document.createElement('canvas');
    canvas.width = side;
    canvas.height = side;
    const context = canvas.getContext('2d');
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, side, side);
    context.drawImage(bitmap, (bitmap.width - crop) / 2, (bitmap.height - crop) / 2, crop, crop, 0, 0, side, side);
    bitmap.close?.();
    const small = await new Promise((resolve) => { canvas.toBlob(resolve, 'image/jpeg', 0.86); });
    if (!small) return original;
    return { mimeType: 'image/jpeg', size: small.size, uri: URL.createObjectURL(small) };
  } catch {
    // Un formato que el navegador no sabe abrir: que decida el backend.
    return original;
  }
}
