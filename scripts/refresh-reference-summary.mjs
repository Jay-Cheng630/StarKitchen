import fs from "node:fs";
const root = "twinkle-reference-library";
const data = JSON.parse(fs.readFileSync(`${root}/manifest.json`, "utf8"));
const standalone = new Set([
  "The Moment",
  "Warmth in a Freezing Noon",
  "Plant A Wish",
  "Bee Your Honey",
]);
const groups = [...new Set(data.products.map((x) => x.series))];
const pending = data.products.filter(
  (x) => x.identityReview === "regional-record-not-proven-distinct-product",
).length;
Object.assign(data.stats, {
  products: data.products.length - pending,
  productRecords: data.products.length,
  regionalIdentityPending: pending,
  series: groups.filter((x) => x !== "待确认" && !standalone.has(x)).length,
  namedGroups: groups.filter((x) => x !== "待确认").length,
  standaloneProductGroups: groups.filter((x) => standalone.has(x)).length,
  unconfirmedGroups: groups.includes("待确认") ? 1 : 0,
  savedLocally: new Set(
    data.images.filter((x) => x.localPath).map((x) => x.localPath),
  ).size,
});
data.materialUsePolicy = {
  updated: "2026-11-27",
  commercialLicenceNotRequiredForLawfulLocalResearch: true,
  tiers: [
    "local-research",
    "private-use",
    "public-deployment",
    "rights-unclear",
  ],
  publicDeploymentDefault: false,
  storeBatchDownloadBlockedByReviewedTerms: true,
};
const lines = fs.readFileSync(`${root}/sources.csv`, "utf8").trim().split("\n");
const rows = new Map(
  lines.slice(1).map((line) => {
    const row = JSON.parse("[" + line + "]");
    return [row[1], row];
  }),
);
for (const source of data.regionalExtraction ?? [])
  rows.set(source.page, [
    source.region,
    source.page,
    "parsed-cached-public-json",
    "2026-11-27",
  ]);
rows.set(
  "https://www.popmart.com/jp/ip/twinkle-twinkle/411b022a-4d55-4bbc-8a07-f88ad54f740f",
  [
    "JP",
    "https://www.popmart.com/jp/ip/twinkle-twinkle/411b022a-4d55-4bbc-8a07-f88ad54f740f",
    "artist-reference-read",
    "2026-11-27",
  ],
);
rows.set("https://www.popmart.com/us/help/terms-and-conditions", [
  "US",
  "https://www.popmart.com/us/help/terms-and-conditions",
  "rules-reviewed-no-batch-download",
  "2026-11-27",
]);
rows.set(
  "https://prod-out-res.popmart.com/cms/ANNUAL_REPORT_2025_bd4e173872.pdf",
  [
    "corporate",
    "https://prod-out-res.popmart.com/cms/ANNUAL_REPORT_2025_bd4e173872.pdf",
    "personal-report-read-text-page-no-character-image-added",
    "2026-11-27",
  ],
);
data.stats.sources = rows.size;
data.stats.reportsSaved = fs
  .readdirSync(root + "/reports")
  .filter((x) => x.endsWith(".pdf")).length;
fs.writeFileSync(
  `${root}/sources.csv`,
  lines[0] +
    "\n" +
    [...rows.values()]
      .map((row) => row.map((x) => JSON.stringify(x)).join(","))
      .join("\n"),
);
fs.writeFileSync(`${root}/manifest.json`, JSON.stringify(data, null, 2));
fs.writeFileSync(
  `${root}/manifest.js`,
  "window.LIBRARY=" + JSON.stringify(data),
);
console.log(data.stats);
