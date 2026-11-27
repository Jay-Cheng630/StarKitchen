// Metadata only: no image download and no access-control circumvention.
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
const root = "twinkle-reference-library";
const today = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Shanghai",
}).format(new Date());
const previous = fs.existsSync(`${root}/manifest.json`)
  ? JSON.parse(fs.readFileSync(`${root}/manifest.json`, "utf8"))
  : {};
const previousImages = new Map((previous.images ?? []).map((x) => [x.id, x]));
for (const dir of [
  "raw",
  "by-series",
  "by-product",
  "by-scene",
  "selected",
  "licensed",
  "pending-rights",
  "preview",
])
  fs.mkdirSync(`${root}/${dir}`, { recursive: true });
const seeds = [
  ["US", "https://www.popmart.com/us/collection/twinkle-twinkle"],
  [
    "SG",
    "https://www.popmart.com/SG/brand-ip/twinkle-twinkle/411b022a-4d55-4bbc-8a07-f88ad54f740f",
  ],
  [
    "JP",
    "https://www.popmart.com/JP/brand-ip/twinkle-twinkle/411b022a-4d55-4bbc-8a07-f88ad54f740f",
  ],
  [
    "KR",
    "https://www.popmart.com/KR/brand-ip/twinkle-twinkle/411b022a-4d55-4bbc-8a07-f88ad54f740f",
  ],
  ["CN", "https://www.popmart.com.cn"],
];
const sources = [];
const failures = [];
const records = new Map(previousImages);
const products = [...(previous.products ?? [])];
let duplicates = 0;
const seriesList = [
  "We are Twinkle Twinkle",
  "Be a Little Star",
  "Crush On You",
  "Savor the Moment",
  "MOON GELATO",
  "Sweet Dreams Forecast",
  "Farm Tales",
  "Create Your Taste",
  "The Gifts From Stars",
  "Live the Ordinary",
  "Apple of My Eye",
  "Light Up",
  "Wonderful Journey",
  "Spooky Bakehouse",
  "Classic",
  "Bee Your Honey",
  "Plant A Wish",
  "Warmth in a Freezing Noon",
  "The Moment",
];
function get(url) {
  const path = `${root}/raw/${createHash("sha256").update(url).digest("hex").slice(0, 18)}.html`;
  if (fs.existsSync(path) && !process.argv.includes("--refresh"))
    return fs.readFileSync(path, "utf8");
  if (/^https:\/\/www\.popmart\.com\/(us|en-US)\//i.test(url))
    throw new Error(
      "Official US terms prohibit automated collection; use existing cache or a separately permitted source.",
    );
  let err;
  for (let i = 0; i < 2; i++) {
    try {
      const s = execFileSync(
        "curl.exe",
        ["--fail", "-L", "--max-time", "25", "--silent", url],
        { encoding: "utf8", maxBuffer: 5e6 },
      );
      fs.writeFileSync(path, s);
      return s;
    } catch (e) {
      err = String(e.message);
    }
  }
  throw new Error(err);
}
function parse(s) {
  const match = s.match(/id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
  return match ? JSON.parse(match[1]).props.pageProps : null;
}
function collect(value, out = []) {
  if (!value || typeof value !== "object") return out;
  if (
    (value.id || value.spuID || value.mainSpuID) &&
    (value.name || value.title) &&
    /twinkle|moon gelato/i.test(value.name ?? value.title)
  )
    out.push(value);
  for (const v of Object.values(value))
    if (typeof v === "object") collect(v, out);
  return out;
}
function index(info, page, region) {
  if (!info || !/twinkle|moon gelato/i.test(info.title ?? "")) return;
  const title = info.title;
  const series =
    seriesList.find((s) => title.toLowerCase().includes(s.toLowerCase())) ??
    "待确认";
  if (!products.some((x) => String(x.id) === String(info.mainSpuID)))
    products.push({ id: info.mainSpuID, title, series, page, region });
  const type = /night light|lamp/i.test(title)
    ? "夜灯"
    : /fridge magnet/i.test(title)
      ? "冰箱贴"
      : /plush|vinyl/i.test(title)
        ? "毛绒/搪胶"
        : /pendant|keychain/i.test(title)
          ? "挂件"
          : /figures?|scene sets/i.test(title)
            ? "手办"
            : "生活配件";
  const pics = [
    ...(info.banners ?? []).map((v, i) => ({ ...v, name: `展示 ${i + 1}` })),
    ...(info.toys ?? []),
    ...(info.descImages ?? []).map((v) =>
      typeof v === "string" ? { url: v, name: "详情图" } : v,
    ),
  ];
  for (const p of pics) {
    if (!p.url || p.type === "video") continue;
    const imageURL = p.url.split("?")[0];
    if (!/\.(jpg|jpeg|png|webp|avif)$/i.test(new URL(imageURL).pathname))
      continue;
    const id = createHash("sha256").update(imageURL).digest("hex").slice(0, 20);
    if (records.has(id)) {
      duplicates++;
      continue;
    }
    const dims = imageURL.match(/(\d{3,4})x(\d{3,4})/);
    if (dims && Math.min(+dims[1], +dims[2]) < 500) continue;
    const text = `${title} ${p.name}`;
    const scenes = /Savor|Taste|Gelato|Bake|Honey/i.test(text)
      ? ["美食", "甜品", "厨房"]
      : /Dream|Goodnight/i.test(text)
        ? ["日常", "睡觉"]
        : ["日常"];
    records.set(id, {
      id,
      productId: info.mainSpuID,
      product: title,
      series,
      type,
      variant: p.name ?? "待确认",
      secret: /secret/i.test(p.name ?? ""),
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
      scenes,
      state: [],
      material: /plush/i.test(title) ? "毛绒（按名称）" : "待确认",
      pose: "待确认",
      background: "待确认",
      transparent: null,
      quality: "待核验",
      suitability: [],
      region,
      date: today,
      rights: "pending-rights",
      usableInProject: false,
      review: "待视觉核验",
      notes: "仅索引；未下载图片，未核验 URL 响应/像素/近似重复。",
      ...previousImages.get(id),
      lastChecked: today,
    });
  }
}
const ids = new Set([3813, 6103, 9061]);
for (const [region, url] of seeds) {
  try {
    const s = get(url);
    const data = parse(s);
    sources.push({
      region,
      url,
      status: data ? "parsed" : "no-product-data",
      checked: today,
    });
    if (region === "US") {
      for (const p of collect(data)) {
        const id = p.id ?? p.spuID ?? p.mainSpuID;
        if (Number.isInteger(id) && id > 0) ids.add(id);
      }
      for (const m of s.matchAll(/\/products\/(\d+)/g)) ids.add(+m[1]);
    }
  } catch (e) {
    failures.push({ url, error: e.message });
  }
  await new Promise((r) => setTimeout(r, 1200));
}
for (const id of [...ids].slice(0, 85)) {
  const url = `https://www.popmart.com/us/products/${id}`;
  try {
    const data = parse(get(url));
    const info = data?.serverSeoData?.commonInfo;
    index(info, url, "US");
    sources.push({
      region: "US",
      url,
      status: info ? "parsed" : "no-product-data",
      checked: today,
    });
    console.log(id, info?.title ?? "no data", records.size);
  } catch (e) {
    failures.push({ url, error: e.message });
  }
  await new Promise((r) => setTimeout(r, 1200));
}
const images = [...records.values()];
const result = {
  ...previous,
  updated: today,
  mode: "index-only",
  stats: {
    ...previous.stats,
    products: products.length,
    series: new Set(
      products
        .filter(
          (x) =>
            ![
              "待确认",
              "The Moment",
              "Warmth in a Freezing Noon",
              "Plant A Wish",
              "Bee Your Honey",
            ].includes(x.series),
        )
        .map((x) => x.series),
    ).size,
    namedGroups: new Set(
      products.filter((x) => x.series !== "待确认").map((x) => x.series),
    ).size,
    standaloneProductGroups: new Set(
      products
        .filter((x) =>
          [
            "The Moment",
            "Warmth in a Freezing Noon",
            "Plant A Wish",
            "Bee Your Honey",
          ].includes(x.series),
        )
        .map((x) => x.series),
    ).size,
    unconfirmedGroups: products.some((x) => x.series === "待确认") ? 1 : 0,
    regionExtractionGaps: sources.filter(
      (x) => x.status === "no-product-data" && x.region !== "US",
    ).length,
    imageURLsVerified: images.filter((x) => x.review?.startsWith("浏览器查看"))
      .length,
    indexed: images.length,
    downloaded: images.filter(
      (x) => x.acquisition === "downloaded" && x.localPath,
    ).length,
    savedLocally: new Set(
      images.filter((x) => x.localPath).map((x) => x.localPath),
    ).size,
    urlDuplicates: duplicates,
    byteDeduplication: "not run: no image bytes",
    nearDeduplication: "not run: no image bytes",
    selected: images.filter((x) => x.selected).length,
    core: images.filter((x) => x.core).length,
    failures: failures.length,
  },
  products,
  images,
  failures,
};
fs.writeFileSync(`${root}/manifest.json`, JSON.stringify(result, null, 2));
fs.writeFileSync(
  `${root}/manifest.js`,
  "window.LIBRARY=" + JSON.stringify(result),
);
fs.writeFileSync(
  `${root}/sources.csv`,
  "region,url,status,checked\n" +
    sources
      .map((s) =>
        [s.region, s.url, s.status, s.checked]
          .map((v) => JSON.stringify(v))
          .join(","),
      )
      .join("\n"),
);
console.log(result.stats);
