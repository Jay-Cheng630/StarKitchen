import fs from "node:fs";
const manifest = JSON.parse(
  fs.readFileSync("twinkle-reference-library/manifest.json", "utf8"),
);
const rows = manifest.images.map((image) => ({
  id: image.id,
  source: image.sourcePage,
  localPath: image.localPath ?? null,
  condition: image.personalUseCondition?.decision ?? "missing",
  reason: image.localPath
    ? "saved-research-only"
    : !image.personalUseCondition?.evidence
      ? "skipped-before-network-missing-personal-use-review"
      : "review-source-rules-before-download",
}));
const report = {
  checkedAt: new Date().toISOString(),
  indexed: rows.length,
  saved: rows.filter((x) => x.localPath).length,
  skippedBeforeNetwork: rows.filter(
    (x) => x.reason === "skipped-before-network-missing-personal-use-review",
  ).length,
  explanation:
    "The original 751 entries had no personalUseCondition evidence. The downloader filtered them all BEFORE any image request. Zero was not evidence of 751 failed downloads.",
  rows,
};
fs.mkdirSync("artifacts/theme-research", { recursive: true });
fs.writeFileSync(
  "artifacts/theme-research/acquisition-audit.json",
  JSON.stringify(report, null, 2),
);
console.log({
  indexed: report.indexed,
  saved: report.saved,
  skippedBeforeNetwork: report.skippedBeforeNetwork,
});
