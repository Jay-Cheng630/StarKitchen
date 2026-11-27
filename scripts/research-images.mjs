// Local personal research pipeline. No commercial licence is required to import
// a lawfully obtained local file. Scope never silently becomes public use.
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { pathToFileURL } from "node:url";
import sharp from "sharp";
export async function inspectImage(bytes) {
  if (bytes.length > 25 * 1024 * 1024) throw new Error("image-too-large");
  const image = sharp(bytes, { limitInputPixels: 40_000_000 });
  const meta = await image.metadata();
  if (
    !meta.width ||
    !meta.height ||
    !["jpeg", "png", "webp", "avif", "heif"].includes(meta.format)
  )
    throw new Error("unsupported-image");
  const pixels = await image
    .clone()
    .flatten({ background: "#ffffff" })
    .resize(9, 8, { fit: "fill" })
    .greyscale()
    .raw()
    .toBuffer();
  let bits = 0n;
  for (let y = 0; y < 8; y++)
    for (let x = 0; x < 8; x++)
      bits = (bits << 1n) | BigInt(pixels[y * 9 + x] > pixels[y * 9 + x + 1]);
  const stats = await image.stats();
  return {
    sha256: createHash("sha256").update(bytes).digest("hex"),
    perceptualHash: bits.toString(16).padStart(16, "0"),
    width: meta.width,
    height: meta.height,
    bytes: bytes.length,
    transparent: meta.hasAlpha,
    colors: [stats.dominant],
    quality:
      Math.min(meta.width, meta.height) < 250 ||
      meta.width * meta.height < 200000
        ? "low-resolution"
        : Math.min(meta.width, meta.height) < 500
          ? "compact-reference-not-core-hd"
          : "resolution-passed",
    extension:
      meta.format === "jpeg"
        ? "jpg"
        : meta.format === "heif"
          ? "avif"
          : meta.format,
  };
}
export function hashDistance(a, b) {
  let value = BigInt("0x" + a) ^ BigInt("0x" + b),
    distance = 0;
  while (value) {
    distance += Number(value & 1n);
    value >>= 1n;
  }
  return distance;
}
export async function importResearch(manifestFile, entries) {
  const root = path.dirname(path.resolve(manifestFile));
  const manifest = JSON.parse(fs.readFileSync(manifestFile, "utf8"));
  fs.mkdirSync(path.join(root, "research-originals"), { recursive: true });
  const results = [];
  for (const entry of entries) {
    try {
      if (typeof entry.file !== "string")
        throw new Error("local-file-required");
      const bytes = fs.readFileSync(path.resolve(entry.file));
      const meta = await inspectImage(bytes);
      if (meta.quality === "low-resolution") {
        results.push({
          file: entry.file,
          status: "rejected-low-resolution",
          width: meta.width,
          height: meta.height,
        });
        continue;
      }
      const same = manifest.images.find((x) => x.sha256 === meta.sha256);
      const localPath =
        same?.localPath ??
        `research-originals/${meta.sha256}.${meta.extension}`;
      const destination = path.resolve(root, localPath);
      if (!destination.startsWith(root + path.sep))
        throw new Error("local-path-outside-library");
      if (!fs.existsSync(destination))
        fs.writeFileSync(destination, bytes, { flag: "wx" });
      else if (
        createHash("sha256")
          .update(fs.readFileSync(destination))
          .digest("hex") !== meta.sha256
      )
        throw new Error("existing-file-content-mismatch");
      const id = entry.id ?? `local-${meta.sha256.slice(0, 20)}`;
      let item = manifest.images.find((x) => x.id === id);
      if (!item) {
        item = {
          id,
          product: entry.product ?? path.basename(entry.file),
          series: entry.series ?? "本机导入待分类",
          type: entry.type ?? "待确认",
          scenes: entry.scenes ?? [],
          state: [],
          sourcePage: entry.sourceURL ?? "",
          imageURL: entry.imageURL ?? "",
          date: new Date().toISOString().slice(0, 10),
        };
        manifest.images.push(item);
      }
      Object.assign(item, meta, {
        localPath,
        scope: "local-research",
        rights: "personal-research-source-conditions-recorded",
        rightsEvidence:
          entry.personalUseBasis ??
          "使用者本机导入；个人使用条件由导入者核对，未知项待补",
        copyright: entry.copyright ?? "版权归原权利人，原图及水印保留",
        sourcePage: entry.sourceURL ?? item.sourcePage,
        usableInProject: false,
        privateCloudUse: false,
        publicDeployment: false,
        acquisition: "local-import",
        review: "待视觉筛选",
      });
      if (same && same.id !== id) item.duplicateOf = same.id;
      results.push({
        id,
        status: same ? "reused-identical-bytes" : "imported",
        localPath,
      });
    } catch (error) {
      results.push({
        file: entry.file,
        status: "failed",
        reason: error.message,
      });
    }
  }
  const stored = manifest.images.filter((x) => x.localPath && x.sha256);
  const near = [];
  for (let i = 0; i < stored.length; i++)
    for (let j = i + 1; j < stored.length; j++) {
      if (stored[i].sha256 === stored[j].sha256) continue;
      const distance = hashDistance(
        stored[i].perceptualHash,
        stored[j].perceptualHash,
      );
      if (distance <= 4)
        near.push({
          a: stored[i].id,
          b: stored[j].id,
          distance,
          review: "candidate-not-auto-deleted",
        });
    }
  manifest.nearDuplicateCandidates = near;
  manifest.stats ??= {};
  Object.assign(manifest.stats, {
    indexed: manifest.images.length,
    savedLocally: new Set(stored.map((x) => x.localPath)).size,
    localImports: stored.filter((x) => x.acquisition === "local-import").length,
    exactDuplicateReferences: stored.filter((x) => x.duplicateOf).length,
    nearDuplicateCandidates: near.length,
  });
  fs.writeFileSync(manifestFile, JSON.stringify(manifest, null, 2));
  fs.writeFileSync(
    path.join(root, "manifest.js"),
    "window.LIBRARY=" + JSON.stringify(manifest),
  );
  return results;
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  const config = process.argv[2];
  if (!config)
    throw new Error(
      "Usage: node scripts/research-images.mjs <local-import.json>",
    );
  const { entries } = JSON.parse(fs.readFileSync(config, "utf8"));
  if (!Array.isArray(entries)) throw new Error("entries must be an array");
  console.log(
    await importResearch("twinkle-reference-library/manifest.json", entries),
  );
}
