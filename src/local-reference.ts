export const referenceScenes = [
  "basket",
  "empty",
  "orders",
  "success",
  "preparing",
  "completed",
] as const;
export type ReferenceScene = (typeof referenceScenes)[number];
export interface LocalReference {
  blob: Blob;
  name: string;
  source: string;
  scope: "local-research";
  importedAt: string;
  scenes?: ReferenceScene[];
}
function database(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("star-kitchen-local-references", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("images");
    request.onerror = () => reject(new Error("本机参考图存储暂不可用。"));
    request.onsuccess = () => resolve(request.result);
  });
}
export async function localReference(
  action: "read" | "write" | "delete",
  value?: LocalReference,
  scene: ReferenceScene | "hero" = "hero",
): Promise<LocalReference | null> {
  const db = await database();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(
        "images",
        action === "read" ? "readonly" : "readwrite",
      );
      const store = tx.objectStore("images");
      let result: LocalReference | null = null;
      const req =
        action === "read"
          ? store.get(scene)
          : action === "write"
            ? store.put(value, scene)
            : store.delete(scene);
      req.onsuccess = () => {
        if (action === "read") result = req.result ?? null;
      };
      tx.oncomplete = () => resolve(result);
      tx.onabort = () => reject(new Error("本机参考图未能保存，请重试。"));
      tx.onerror = () => reject(new Error("本机参考图未能保存，请重试。"));
    });
  } finally {
    db.close();
  }
}
// Separate keys retain the legacy hero and its optional fallback scenes.
export async function readSceneReferences(): Promise<
  Partial<Record<ReferenceScene, LocalReference>>
> {
  const pairs = await Promise.all(
    referenceScenes.map(
      async (scene) =>
        [scene, await localReference("read", undefined, scene)] as const,
    ),
  );
  return Object.fromEntries(pairs.filter(([, image]) => image !== null));
}
export async function validateLocalImage(file: File) {
  if (
    !["image/jpeg", "image/png", "image/webp", "image/avif"].includes(
      file.type,
    ) ||
    file.size > 12 * 1024 * 1024
  )
    throw new Error("请选择 12MB 以内的 JPG、PNG、WebP 或 AVIF。");
  const bitmap = await createImageBitmap(file);
  try {
    if (bitmap.width * bitmap.height > 40_000_000)
      throw new Error("图片像素过大，请先选较小版本。");
  } finally {
    bitmap.close();
  }
}
