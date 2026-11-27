import fs from "node:fs";
import { importResearch } from "./research-images.mjs";
const file = "twinkle-reference-library/manifest.json";
const source =
  "https://www.rwsentosa.com/-/jssmedia/project/non-gaming/rwsentosa/press-release/pdf/en/2026/press-release-pop-mart-unveils-exclusive-the-golden-gallop-series-at-resorts-world-sentosa-to-mark-t.pdf?hash=5A444F8DEA54218E0BE9ED811F74A9CD&rev=c6740d545fed487e98d4ab61f8d0c682&sc_lang=en";
const result = await importResearch(file, [
  {
    id: "rws-golden-gallop-installation-night",
    file: "artifacts/theme-research/rws/page2.png",
    sourceURL: source,
    series: "The Golden Gallop",
    product: "Twinkle Twinkle installation at Singapore Oceanarium",
    type: "大型展示装置",
    scenes: ["日常", "节日", "夜晚"],
    copyright:
      "Character © POP MART / Da Xin; photo credit Resorts World Sentosa",
    personalUseBasis:
      "RWS Legal Information, Use of the Site: personal non-commercial copy/download permitted with notices intact; research only, not an authorization to incorporate into another website. https://www.rwsentosa.com/en/legal-information",
  },
]);
const m = JSON.parse(fs.readFileSync(file, "utf8"));
const item = m.images.find(
  (x) => x.id === "rws-golden-gallop-installation-night",
);
Object.assign(item, {
  region: "SG",
  acquisition: "extracted-from-public-report",
  variant: "Twinkle Twinkle entrance installation, full-frame night view",
  review: "已查看原图，入口中央为星星人装置；不是商品白底图",
  quality: "reference-only-character-small-in-frame",
  suitability: ["来源研究"],
  localPreviewOnly: true,
  usableInProject: false,
  publicDeployment: false,
  privateCloudUse: false,
  notes:
    "700×525，场景宽景，角色在画面占比很小；不得称为高清核心角色素材。原PDF和摄影署名一并保留，不裁切或去标。",
});
m.stats.indexed = m.images.length;
m.stats.savedLocally = new Set(
  m.images.filter((x) => x.localPath).map((x) => x.localPath),
).size;
m.stats.reportsSaved = 4;
fs.writeFileSync(file, JSON.stringify(m, null, 2));
fs.writeFileSync(
  "twinkle-reference-library/manifest.js",
  "window.LIBRARY=" + JSON.stringify(m),
);
console.log(result);
console.log({ indexed: m.stats.indexed, saved: m.stats.savedLocally });
