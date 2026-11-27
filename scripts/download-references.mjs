// Download only individually reviewed sources that permit this personal use.
// This is not a commercial-licence gate and never changes public-use rights.
import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { importResearch } from "./research-images.mjs";
import {
  acquisitionDecision,
  publicImageURL,
} from "./reference-download-policy.mjs";
const root = "twinkle-reference-library";
const manifestFile = `${root}/manifest.json`;
let manifest = JSON.parse(fs.readFileSync(manifestFile, "utf8"));
const dryRun = process.argv.includes("--dry-run");
const limit = Number(
  process.argv.find((x) => x.startsWith("--limit="))?.split("=")[1] ?? 15,
);
if (!Number.isInteger(limit) || limit < 1 || limit > 100)
  throw new Error("limit must be 1..100");
// Site restrictions are explicit source metadata, not an IP/region ban.
for (const item of manifest.images) {
  if (
    /^https:\/\/www\.popmart\.com\/(us|en-US|sg)\//i.test(
      item.sourcePage ?? "",
    ) &&
    !item.personalUseCondition?.evidence
  )
    item.sourceRestriction = "download-prohibited";
}
const allowed = manifest.images.filter(
  (x) => acquisitionDecision(x) === "eligible",
);
const log = {
  checkedAt: new Date().toISOString(),
  mode: dryRun ? "dry-run" : "download",
  eligible: allowed.length,
  downloaded: 0,
  skipped: manifest.images.length - allowed.length,
  decisions: manifest.images.reduce((counts, item) => {
    const reason = acquisitionDecision(item);
    counts[reason] = (counts[reason] ?? 0) + 1;
    return counts;
  }, {}),
  results: [],
};
fs.mkdirSync(`${root}/incoming`, { recursive: true });
if (!dryRun)
  for (const item of allowed.slice(0, limit)) {
    const temp = path.resolve(root, "incoming", randomUUID() + ".original");
    try {
      const url = publicImageURL(item.imageURL);
      const response = await fetch(url, {
        redirect: "error",
        signal: AbortSignal.timeout(20000),
      });
      if (!response.ok)
        throw new Error(`http-${response.status}-no-bypass-or-forced-retry`);
      if (!response.headers.get("content-type")?.startsWith("image/"))
        throw new Error("not-an-image");
      const reader = response.body?.getReader();
      if (!reader) throw new Error("missing-body");
      let total = 0;
      const chunks = [];
      while (true) {
        const chunk = await reader.read();
        if (chunk.done) break;
        total += chunk.value.length;
        if (total > 25 * 1024 * 1024) {
          await reader.cancel();
          throw new Error("image-too-large");
        }
        chunks.push(chunk.value);
      }
      fs.writeFileSync(temp, Buffer.concat(chunks), { flag: "wx" });
      const results = await importResearch(manifestFile, [
        {
          id: item.id,
          file: temp,
          sourceURL: item.sourcePage,
          imageURL: item.imageURL,
          series: item.series,
          product: item.product,
          type: item.type,
          scenes: item.scenes,
          copyright: item.copyright ?? "版权归原权利人，原图和水印保留",
          personalUseBasis: item.personalUseCondition.evidence,
        },
      ]);
      manifest = JSON.parse(fs.readFileSync(manifestFile, "utf8"));
      const saved = manifest.images.find((x) => x.id === item.id);
      if (saved?.localPath) {
        saved.acquisition = "downloaded";
        log.downloaded++;
      }
      log.results.push({ id: item.id, ...results[0] });
      fs.writeFileSync(manifestFile, JSON.stringify(manifest, null, 2));
    } catch (error) {
      log.results.push({
        id: item.id,
        status: "failed",
        reason: error.message,
      });
    } finally {
      if (fs.existsSync(temp)) fs.unlinkSync(temp);
    }
    await new Promise((resolve) => setTimeout(resolve, 1500));
  }
manifest.stats.downloaded = new Set(
  manifest.images
    .filter((x) => x.acquisition === "downloaded" && x.localPath)
    .map((x) => x.localPath),
).size;
fs.writeFileSync(manifestFile, JSON.stringify(manifest, null, 2));
fs.writeFileSync(
  `${root}/manifest.js`,
  "window.LIBRARY=" + JSON.stringify(manifest),
);
fs.writeFileSync(`${root}/download-log.json`, JSON.stringify(log, null, 2));
console.log({
  mode: log.mode,
  eligible: log.eligible,
  downloaded: log.downloaded,
  skipped: log.skipped,
  failed: log.results.filter((x) => x.status === "failed").length,
});
