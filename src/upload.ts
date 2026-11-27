// Re-encode user-selected food images locally: validates decodability and strips
// embedded EXIF (which can include camera location) before upload.
export async function prepareDishImage(file: File): Promise<Blob> {
  if (
    !["image/jpeg", "image/png", "image/webp", "image/avif"].includes(
      file.type,
    ) ||
    file.size > 3 * 1024 * 1024
  )
    throw new Error("请上传 3MB 以内的 JPG、PNG、WebP 或 AVIF 图片。");
  const bitmap = await createImageBitmap(file);
  try {
    if (bitmap.width * bitmap.height > 40_000_000)
      throw new Error("图片像素过大，请缩小后再上传。");
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("浏览器暂不支持图片处理，请换用系统浏览器。");
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error("图片处理失败"))),
        "image/webp",
        0.85,
      ),
    );
  } finally {
    bitmap.close();
  }
}
