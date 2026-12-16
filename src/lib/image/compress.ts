const WIDTH = 1200;
const HEIGHT = 1500; // format 4:5

/** Recadre au centre en 4:5, réduit à 1200×1500 max et encode en WebP (côté navigateur). */
export async function compressToWebp(file: File): Promise<Blob> {
  if (!file.type.startsWith("image/")) throw new Error("Le fichier n'est pas une image");
  const bitmap = await createImageBitmap(file);
  try {
    const ratio = WIDTH / HEIGHT;
    let sw = bitmap.width;
    let sh = bitmap.height;
    if (sw / sh > ratio) sw = Math.round(sh * ratio);
    else sh = Math.round(sw / ratio);
    const sx = Math.round((bitmap.width - sw) / 2);
    const sy = Math.round((bitmap.height - sh) / 2);

    const scale = Math.min(1, WIDTH / sw);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(sw * scale);
    canvas.height = Math.round(sh * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Compression indisponible");
    ctx.drawImage(bitmap, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/webp", 0.82),
    );
    if (!blob) throw new Error("Compression impossible");
    return blob;
  } finally {
    bitmap.close();
  }
}
