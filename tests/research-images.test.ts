import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import {
  inspectImage,
  importResearch,
  hashDistance,
} from "../scripts/research-images.mjs";
describe("个人研究图片处理（原创测试图，非角色素材数量）", () => {
  it("窄长详情图保留为非高清核心参考，不因短边不足500而一刀切丢弃", async () => {
    const bytes = await sharp({
      create: { width: 300, height: 800, channels: 3, background: "#fff9ed" },
    })
      .png()
      .toBuffer();
    expect((await inspectImage(bytes)).quality).toBe(
      "compact-reference-not-core-hd",
    );
  });
  it("实际解码像素、字节哈希与透明度，不以文件名冒充尺寸", async () => {
    const bytes = await sharp({
      create: {
        width: 600,
        height: 500,
        channels: 4,
        background: { r: 240, g: 200, b: 80, alpha: 0.5 },
      },
    })
      .png()
      .toBuffer();
    const meta = await inspectImage(bytes);
    expect(meta.width).toBe(600);
    expect(meta.height).toBe(500);
    expect(meta.sha256).toHaveLength(64);
    expect(meta.transparent).toBe(true);
    expect(hashDistance(meta.perceptualHash, meta.perceptualHash)).toBe(0);
  });
  it("同字节只保存一份；低清不入库；导入不授予公开部署权", async () => {
    const root = path.resolve("artifacts/v3.1/image-pipeline-fixture");
    fs.mkdirSync(root, { recursive: true });
    const file = path.join(root, "owned-fixture.png");
    await sharp({
      create: { width: 640, height: 640, channels: 3, background: "#e6b5ad" },
    })
      .png()
      .toFile(file);
    const low = path.join(root, "low.png");
    await sharp({
      create: { width: 60, height: 60, channels: 3, background: "#fff9ed" },
    })
      .png()
      .toFile(low);
    const manifestFile = path.join(root, "manifest.json");
    fs.writeFileSync(manifestFile, JSON.stringify({ images: [], stats: {} }));
    const result = await importResearch(manifestFile, [
      { id: "a", file },
      { id: "b", file },
      { id: "c", file: low },
    ]);
    expect(result.map((x: { status: string }) => x.status)).toEqual([
      "imported",
      "reused-identical-bytes",
      "rejected-low-resolution",
    ]);
    const saved = JSON.parse(fs.readFileSync(manifestFile, "utf8"));
    expect(saved.stats.savedLocally).toBe(1);
    expect(
      saved.images.every(
        (x: { scope: string; publicDeployment: boolean }) =>
          x.scope === "local-research" && x.publicDeployment === false,
      ),
    ).toBe(true);
  });
});
