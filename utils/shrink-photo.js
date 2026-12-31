// En la app el selector ya recorta y comprime: no hay nada que hacer.
export async function shrinkPhoto(asset) {
  return { mimeType: asset.mimeType, size: asset.fileSize ?? 0, uri: asset.uri };
}
