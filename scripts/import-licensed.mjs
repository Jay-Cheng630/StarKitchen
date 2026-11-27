// Offline post-processing only. Never download an image without documented rights.
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import sharp from "sharp";
const root = path.resolve("twinkle-reference-library");
const approvalsPath = path.join(root, "licensed/approvals.json");
if (!fs.existsSync(approvalsPath))
  throw new Error(
    "No licensed/approvals.json. Supply explicit rights evidence before processing image bytes.",
  );
const approvals = JSON.parse(fs.readFileSync(approvalsPath, "utf8"));
const manifest = JSON.parse(
  fs.readFileSync(path.join(root, "manifest.json"), "utf8"),
);
let duplicateBytes = 0,
  nearPairs = [];
for (const approval of approvals) {
  if (approval.authorized !== true || !approval.evidence || !approval.scope)
    throw new Error("Explicit authorization evidence and scope required");
  const item = manifest.images.find((x) => x.id === approval.id);
  if (!item) throw new Error("Unknown reference ID");
  const file = path.resolve(root, approval.localPath);
  if (!file.startsWith(root + path.sep))
    throw new Error("Image must be inside the reference library");
  const bytes = fs.readFileSync(file);
  const hash = createHash("sha256").update(bytes).digest("hex");
  const meta = await sharp(bytes).metadata();
  if (!meta.width || !meta.height || Math.min(meta.width, meta.height) < 500) {
    item.quality = "rejected-low-resolution";
    continue;
  }
  const twin = manifest.images.find(
    (x) => x.sha256 === hash && x.id !== item.id,
  );
  if (twin) {
    item.duplicateOf = twin.id;
    duplicateBytes++;
  }
  const pixels = await sharp(bytes)
    .resize(9, 8, { fit: "fill" })
    .greyscale()
    .raw()
    .toBuffer();
  let bits = 0n;
  for (let y = 0; y < 8; y++)
    for (let x = 0; x < 8; x++)
      bits = (bits << 1n) | BigInt(pixels[y * 9 + x] > pixels[y * 9 + x + 1]);
  const stats = await sharp(bytes).stats();
  Object.assign(item, {
    localPath: path.relative(root, file).replaceAll("\\", "/"),
    width: meta.width,
    height: meta.height,
    dimensionEvidence: "decoded by sharp",
    bytes: bytes.length,
    sha256: hash,
    perceptualHash: bits.toString(16).padStart(16, "0"),
    transparent: meta.hasAlpha,
    colors: [stats.dominant],
    quality: "resolution-passed-visual-review-pending",
    rights: "licensed",
    rightsEvidence: approval.evidence,
    licenseScope: approval.scope,
    usableInProject: approval.projectUse === true,
    review: "待视觉核验",
  });
}
const saved = manifest.images.filter((x) => x.sha256);
for (let i = 0; i < saved.length; i++)
  for (let j = i + 1; j < saved.length; j++) {
    let xor =
      BigInt("0x" + saved[i].perceptualHash) ^
      BigInt("0x" + saved[j].perceptualHash);
    let distance = 0;
    while (xor) {
      distance += Number(xor & 1n);
      xor >>= 1n;
    }
    if (distance <= 4)
      nearPairs.push({
        a: saved[i].id,
        b: saved[j].id,
        distance,
        review: "candidate-only-do-not-auto-delete",
      });
  }
manifest.stats.savedLocally = saved.length;
manifest.stats.duplicateBytes = duplicateBytes;
manifest.nearDuplicateCandidates = nearPairs;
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
    path.join(root, folder, "index.json"),
    JSON.stringify(index, null, 2),
  );
}
fs.writeFileSync(
  path.join(root, "manifest.json"),
  JSON.stringify(manifest, null, 2),
);
fs.writeFileSync(
  path.join(root, "manifest.js"),
  "window.LIBRARY=" + JSON.stringify(manifest),
);
console.log({
  saved: saved.length,
  duplicateBytes,
  nearDuplicateCandidates: nearPairs.length,
});
