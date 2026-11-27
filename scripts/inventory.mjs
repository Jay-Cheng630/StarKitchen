import fs from "node:fs";
import { createHash } from "node:crypto";
const folders = ["src", "public", "scripts", "tests", "supabase", "docs"];
const roots = [
  ".env.example",
  ".gitignore",
  ".prettierignore",
  "PROJECT_REQUIREMENTS.md",
  "README.md",
  "index.html",
  "package.json",
  "package-lock.json",
  "tsconfig.json",
  "vite.config.ts",
  "vitest.config.ts",
];
const walk = (dir) =>
  fs
    .readdirSync(dir, { withFileTypes: true })
    .flatMap((x) =>
      x.isDirectory() ? walk(`${dir}/${x.name}`) : [`${dir}/${x.name}`],
    );
const files = [...roots, ...folders.flatMap(walk), "docs/FILE_INVENTORY.md"]
  .filter((x, i, a) => a.indexOf(x) === i)
  .sort();
fs.writeFileSync(
  "docs/FILE_INVENTORY.md",
  "# V3.1 文件清单\n\n以 artifacts/v3.1/baseline 快照逐文件比较；未初始化 Git，未覆盖用户云端配置。node_modules、dist、artifacts、.env.local、私人续开发指令及独立参考库不纳入公开源码清单。未删除原有工程文件。\n\n" +
    files
      .map((x) => {
        const baseline = `artifacts/v3.1/baseline/${x}`;
        const hash = (p) =>
          createHash("sha256").update(fs.readFileSync(p)).digest("hex");
        const status = fs.existsSync(baseline)
          ? hash(x) === hash(baseline)
            ? "保留"
            : "修改"
          : [".env.example", "tsconfig.json", "vite.config.ts"].includes(x)
            ? "修改（未含于快照）"
            : [".prettierignore", "index.html"].includes(x)
              ? "保留（未含于快照）"
              : "新增";
        return `- ${status} · [${x}](../${x})`;
      })
      .join("\n") +
    "\n\n参考库及真实验证范围见 [V3.1 交付记录](V3_1_DELIVERY.md)。本清单生成器与清单本身也属于本轮修改。\n",
);
console.log(
  `${files.length} project files indexed; reference library excluded from publication.`,
);
