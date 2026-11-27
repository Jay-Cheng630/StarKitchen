import fs from "node:fs";
import { createHash } from "node:crypto";
const assets = fs
  .readdirSync("dist/assets")
  .filter((x) => /\.(js|css)$/.test(x))
  .map((x) => `/assets/${x}`);
const food = fs.readdirSync("dist/food").map((x) => `/food/${x}`);
const version = createHash("sha256")
  .update(assets.join("|") + fs.readFileSync("dist/sw.js"))
  .digest("hex")
  .slice(0, 12);
let sw = fs.readFileSync("dist/sw.js", "utf8");
sw = sw
  .replace("star-kitchen-shell-v1", `star-kitchen-${version}`)
  .replace(
    "const BUILD_ASSETS = [];",
    `const BUILD_ASSETS = ${JSON.stringify([...assets, ...food])};`,
  );
fs.writeFileSync("dist/sw.js", sw);
if (fs.existsSync("dist/twinkle-reference-library"))
  throw new Error("Reference library must never be published");
for (const asset of assets.filter((name) => name.endsWith(".js"))) {
  const text = fs.readFileSync(`dist${asset}`, "utf8");
  if (/\/__local_research\/|research-originals\/[a-f0-9]{64}/.test(text))
    throw new Error("Local research image mapping must never enter a deployment");
}
console.log(
  `PWA shell ${version}: ${assets.length} compiled assets and ${food.length} local food placeholders.`,
);
