import fs from "node:fs";
import { createHash } from "node:crypto";
import { publicProducts } from "./reference-parser.mjs";
const root = "twinkle-reference-library";
const manifest = JSON.parse(fs.readFileSync(`${root}/manifest.json`, "utf8"));
const baseline = {
  products: manifest.products.length,
  indexed: manifest.images.length,
};
const inputs = [
  [
    "US",
    "https://www.popmart.com/en-US/products/2219/twinkle-twinkle-classic-series-goodnight-pat-activated-lamp",
    "artifacts/v3.1/lamp-page.html",
  ],
  ...["SG", "JP", "KR"].map((region) => {
    const url = `https://www.popmart.com/${region}/brand-ip/twinkle-twinkle/411b022a-4d55-4bbc-8a07-f88ad54f740f`;
    return [
      region,
      url,
      `${root}/raw/${createHash("sha256").update(url).digest("hex").slice(0, 18)}.html`,
    ];
  }),
];
const normalize = (x) =>
  x
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
const products = new Map(
  manifest.products.map((x) => [x.slug || normalize(x.title), x]),
);
const byURL = new Map(
  manifest.images.map((x) => [new URL(x.imageURL).href.split("?")[0], x]),
);
const existingGroups = [...new Set(manifest.images.map((x) => x.series))]
  .filter((x) => x !== "待确认")
  .sort((a, b) => b.length - a.length);
const logs = [];
let matches = 0,
  added = 0;
for (const [region, page, file] of inputs) {
  const html = fs.readFileSync(file, "utf8");
  const parsed = publicProducts(html);
  for (const info of parsed) {
    const slug = info.slug || normalize(info.title);
    let product = products.get(slug) ?? products.get(normalize(info.title));
    const group =
      existingGroups.find((x) => slug.includes(normalize(x))) ??
      (slug.includes("classic-series") ? "Classic" : "待确认");
    if (!product) {
      product = {
        id: info.id,
        title: info.title,
        series: group,
        page,
        region,
        slug,
        regional: !!info.regional,
        identityReview: info.regional
          ? "regional-record-not-proven-distinct-product"
          : "official-product",
      };
      products.set(slug, product);
    } else matches++;
    const entries = [
      ...(info.banners ?? []).map((x, i) => ({ ...x, name: `展示 ${i + 1}` })),
      ...(info.toys ?? []),
      ...(info.details ?? []).map((x) =>
        typeof x === "string" ? { url: x, name: "详情图" } : x,
      ),
    ];
    for (const pic of entries) {
      if (typeof pic.url !== "string") continue;
      let url;
      try {
        url = new URL(pic.url);
        if (
          url.protocol !== "https:" ||
          !/(^|\.)popmart\.com$/.test(url.hostname)
        )
          continue;
      } catch {
        continue;
      }
      url.search = "";
      const imageURL = url.href;
      if (!/\.(jpg|jpeg|png|webp|avif)$/i.test(url.pathname)) continue;
      const source = {
        region,
        page,
        productId: info.id,
        title: info.localTitle ?? info.title,
      };
      let item = byURL.get(imageURL);
      if (item) {
        item.sources ??= [
          {
            region: item.region,
            page: item.sourcePage,
            productId: item.productId,
            title: item.product,
          },
        ];
        if (
          !item.sources.some(
            (x) => x.region === region && x.productId === info.id,
          )
        )
          item.sources.push(source);
        continue;
      }
      const dims = decodeURI(imageURL).match(/(\d{3,4})x(\d{3,4})/);
      if (dims && Math.min(+dims[1], +dims[2]) < 500) continue;
      const id = createHash("sha256")
        .update(imageURL)
        .digest("hex")
        .slice(0, 20);
      const words = slug;
      const type = /lamp|night-light/.test(words)
        ? "夜灯"
        : /fridge|magnet/.test(words)
          ? "冰箱贴"
          : /vinyl/.test(words)
            ? "搪胶/毛绒"
            : /plush/.test(words)
              ? "毛绒"
              : /pendant|keychain/.test(words)
                ? "挂件"
                : /figure/.test(words)
                  ? "手办"
                  : "生活配件";
      item = {
        id,
        productId: product.id,
        product: product.title,
        series: product.series,
        type,
        variant: pic.name ?? "待确认",
        sourcePage: page,
        imageURL,
        localPath: null,
        width: dims ? +dims[1] : null,
        height: dims ? +dims[2] : null,
        dimensionEvidence: dims ? "文件名提示，未解码核验" : "未知",
        bytes: null,
        sha256: null,
        perceptualHash: null,
        urlHash: id,
        colors: [],
        scenes: /savor|gelato|taste|tea|bake/.test(words)
          ? ["厨房", "美食"]
          : ["日常"],
        state: [],
        material: "待确认",
        pose: "待确认",
        background: "待确认",
        transparent: null,
        quality: "待核验",
        suitability: [],
        region,
        date: "2026-11-27",
        rights: "pending-rights",
        usableInProject: false,
        review: "待视觉核验",
        sources: [source],
        notes: "从公开 HTML 内嵌 JSON 解析；未下载图片。",
      };
      byURL.set(imageURL, item);
      manifest.images.push(item);
      added++;
    }
  }
  logs.push({
    region,
    page,
    products: parsed.length,
    format: region === "US" ? "NEXT_DATA" : "public-flight-json",
    status: parsed.length ? "parsed" : "no-product-data",
  });
}
manifest.products = [...products.values()];
manifest.updated = "2026-11-27";
Object.assign(manifest.stats, {
  products: manifest.products.length,
  indexed: manifest.images.length,
  regionalIdentityPending: manifest.products.filter(
    (x) => x.identityReview === "regional-record-not-proven-distinct-product",
  ).length,
  regionExtractionGaps: 1,
});
manifest.regionalExtraction = logs;
for (const [key, folder] of [
  ["series", "by-series"],
  ["product", "by-product"],
  ["scenes", "by-scene"],
]) {
  const index = {};
  for (const image of manifest.images)
    for (const value of Array.isArray(image[key]) ? image[key] : [image[key]])
      (index[value] ??= []).push(image.id);
  fs.writeFileSync(
    `${root}/${folder}/index.json`,
    JSON.stringify(index, null, 2),
  );
}
fs.writeFileSync(`${root}/manifest.json`, JSON.stringify(manifest, null, 2));
fs.writeFileSync(
  `${root}/manifest.js`,
  "window.LIBRARY=" + JSON.stringify(manifest),
);
fs.writeFileSync(
  `${root}/regional-sources.json`,
  JSON.stringify({ baseline, added, matches, logs }, null, 2),
);
console.log({
  baseline,
  added,
  canonicalProductMatches: matches,
  stats: manifest.stats,
  logs,
});
