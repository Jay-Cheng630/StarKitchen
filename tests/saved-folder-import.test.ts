import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { collectSavedImages } from "../scripts/import-saved-folder.mjs";
describe("正常保存图片批量导入", () => {
  it("递归继承来源，子目录可覆盖，未知系列保持待确认；不读取其他文件", () => {
    const root = path.resolve("artifacts/theme-research/batch-fixture");
    fs.mkdirSync(path.join(root, "pendants"), { recursive: true });
    fs.writeFileSync(
      path.join(root, "source.json"),
      JSON.stringify({
        sourceURL: "https://example.com/official-item",
        personalUseBasis: "test fixture",
      }),
    );
    fs.writeFileSync(path.join(root, "a.jpg"), "test-only-not-real-image");
    fs.writeFileSync(path.join(root, "credentials.txt"), "ignored fixture");
    fs.writeFileSync(
      path.join(root, "pendants", "source.json"),
      JSON.stringify({ series: "We are Twinkle Twinkle", type: "毛绒挂件" }),
    );
    fs.writeFileSync(
      path.join(root, "pendants", "b.png"),
      "test-only-not-real-image",
    );
    const entries = collectSavedImages(root);
    expect(entries).toHaveLength(2);
    expect(entries[0].series).toBe("待确认");
    expect(entries[1].type).toBe("毛绒挂件");
    expect(
      entries.every((x) => x.sourceURL === "https://example.com/official-item"),
    ).toBe(true);
  });
});
