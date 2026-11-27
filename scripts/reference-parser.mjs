// Parse JSON already present in public HTML. Never execute downloaded scripts.
export function publicProducts(html) {
  const legacy = html.match(/id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
  if (legacy) {
    const info = JSON.parse(legacy[1]).props?.pageProps?.serverSeoData
      ?.commonInfo;
    return info
      ? [
          {
            id: info.mainSpuID,
            title: info.title,
            slug: "",
            banners: info.banners ?? [],
            toys: info.toys ?? [],
            details: info.descImages ?? [],
          },
        ]
      : [];
  }
  let flight = "";
  for (const script of html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)) {
    const match = script[1].match(/self\.__next_f\.push\((\[[\s\S]*\])\)/);
    if (!match) continue;
    try {
      const row = JSON.parse(match[1]);
      if (typeof row[1] === "string") flight += row[1];
    } catch {
      /* Non-JSON script is never executed. */
    }
  }
  const products = new Map();
  function visit(value) {
    if (!value || typeof value !== "object") return;
    if (
      value.id &&
      typeof value.name === "string" &&
      Array.isArray(value.bannerImages) &&
      /twinkle|moon-gelato/i.test(value.slugTitle ?? value.name)
    ) {
      products.set(value.id, {
        id: value.id,
        title: value.name_trans?.["en-us"] ?? value.name,
        localTitle: value.name,
        slug: value.slugTitle ?? "",
        banners: value.bannerImages
          .filter((x) => x.type === "image")
          .map((x) => ({ url: x.link ?? x.link_trans?.["en-us"] })),
        toys: [],
        details: [],
        regional: true,
      });
    }
    for (const entry of Object.values(value))
      if (typeof entry === "object") visit(entry);
  }
  for (const line of flight.split("\n")) {
    const json = line.slice(line.indexOf(":") + 1);
    if (!/^[\[{]/.test(json)) continue;
    try {
      visit(JSON.parse(json));
    } catch {
      /* Flight reference rows are not product JSON. */
    }
  }
  return [...products.values()];
}
