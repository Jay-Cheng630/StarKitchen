import { describe, it, expect } from "vitest";
import { publicProducts } from "../scripts/reference-parser.mjs";
describe("公开页面元数据解析", () => {
  it("解析旧版官方产品 JSON", () => {
    const html =
      '<script id="__NEXT_DATA__">' +
      JSON.stringify({
        props: {
          pageProps: {
            serverSeoData: {
              commonInfo: {
                mainSpuID: 1,
                title: "Twinkle Twinkle",
                banners: [{ url: "https://example.test/photo.jpg" }],
              },
            },
          },
        },
      }) +
      "</script>";
    expect(publicProducts(html)[0].id).toBe(1);
  });
  it("解析分段公开 Flight JSON，并排除无关角色与重复记录", () => {
    const product = {
      id: "one",
      name: "地方标题",
      slugTitle: "twinkle-twinkle-lamp",
      bannerImages: [{ type: "image", link: "https://example.test/image.jpg" }],
    };
    const payload =
      "1:" +
      JSON.stringify({
        items: [
          product,
          product,
          { ...product, id: "other", slugTitle: "crybaby" },
        ],
      }) +
      "\n";
    const html =
      "<script>self.__next_f.push(" +
      JSON.stringify([1, payload.slice(0, 35)]) +
      ")</script><script>self.__next_f.push(" +
      JSON.stringify([1, payload.slice(35)]) +
      ")</script>";
    expect(publicProducts(html)).toHaveLength(1);
    expect(publicProducts(html)[0].id).toBe("one");
  });
  it("不执行页面脚本，拒绝非 JSON 脚本内容", () => {
    expect(
      publicProducts(
        '<script>self.__next_f.push((()=>{throw new Error("must never execute")})())</script>',
      ),
    ).toEqual([]);
  });
});
