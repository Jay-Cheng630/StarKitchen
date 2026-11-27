// Process images normally saved by the user; never connects to WeChat or reads
// its database, cache, account credentials, contacts, or mini-program packages.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { importResearch } from "./research-images.mjs";
export function collectSavedImages(folder) {
  const root = path.resolve(folder),
    entries = [];
  function walk(dir, inherited = {}) {
    const sidecar = path.join(dir, "source.json");
    const meta = fs.existsSync(sidecar)
      ? { ...inherited, ...JSON.parse(fs.readFileSync(sidecar, "utf8")) }
      : inherited;
    for (const file of fs
      .readdirSync(dir, { withFileTypes: true })
      .sort((a, b) => a.name.localeCompare(b.name))) {
      if (file.isSymbolicLink()) continue;
      const absolute = path.join(dir, file.name);
      if (file.isDirectory()) walk(absolute, meta);
      else if (/\.(jpe?g|png|webp|avif)$/i.test(file.name))
        entries.push({
          file: absolute,
          sourceURL: meta.sourceURL ?? "",
          series: meta.series ?? "待确认",
          product: path.parse(file.name).name,
          type: meta.type ?? "待确认",
          scenes: meta.scenes ?? [],
          copyright: meta.copyright ?? "版权归原权利人；原图水印保留，来源待补",
          personalUseBasis:
            meta.personalUseBasis ??
            "使用者正常保存的本机文件；原始来源及适用个人条件待补，不推定转载许可",
        });
    }
  }
  walk(root);
  return entries;
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  const folder = process.argv[2];
  if (!folder)
    throw Error(
      "Usage: node scripts/import-saved-folder.mjs <saved-image-folder> [--dry-run]",
    );
  const entries = collectSavedImages(folder);
  if (process.argv.includes("--dry-run"))
    console.log({
      mode: "inventory-only-no-import",
      files: entries.length,
      entries,
    });
  else {
    const results = await importResearch(
      "twinkle-reference-library/manifest.json",
      entries,
    );
    fs.writeFileSync(
      "twinkle-reference-library/saved-folder-import-log.json",
      JSON.stringify({ checkedAt: new Date().toISOString(), results }, null, 2),
    );
    console.log(results);
  }
}
