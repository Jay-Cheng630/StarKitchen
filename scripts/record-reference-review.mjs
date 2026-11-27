import fs from "node:fs";
const root = "twinkle-reference-library";
const manifest = JSON.parse(fs.readFileSync(`${root}/manifest.json`, "utf8"));
const reviews = JSON.parse(
  fs.readFileSync("artifacts/reviewed-references.json", "utf8"),
);
const notes = [
  "食物壳与圆润面颊、眨眼，硬质表面高光；适合食品主题语言研究。",
  "烘焙厨师毛绒、围裙、厨具与暖黄；厨房主题优先参考。",
  "持勺吃饭、圆润被褥、星形眼部高光；正常吃饭场景优先参考。",
  "雪景群像、节日服饰、黄橙角色与蓝色背景形成暖冷对照。",
  "长身毛绒与红绿节日对比；研究材质，不直接放日常首页。",
  "羊形外衣、奶白卷毛、粉面颊及淡蓝蝴蝶结；研究柔软触感。",
  "双角色礼服；仅作脸部和毛绒材质研究，不引入默认私人感情文案。",
  "尖长睡帽、困倦/明朗表情、奶黄与雾蓝；适合等待与空状态语言。",
  "长毛绒、粉面部、黑色刺绣小五官；同 IP 不同材质眼型会变化。",
  "日常室内群像、食物外衣、丰富情绪；优先取角色特征，不抄场景构图。",
  "食品调味造型、滴落帽沿、大眼和表情变化；适合厨房分类研究。",
  "双角色镜像与唱片；仅研究比例和硬质光影，不用于默认私人彩蛋。",
  "月牙、舞台、低饱和粉蓝紫，角色体积小；适合安静等待氛围研究。",
  "白色绒感外衣、蓝色帽与暖光；研究冷暖光与柔软边缘。",
  "绿色树形头饰、坐姿、雪与暖窗光；仅节日适用，非日常主视觉。",
];
for (let i = 0; i < reviews.length; i++) {
  const item = manifest.images.find((x) => x.id === reviews[i].id);
  if (!item) throw new Error("Unknown reviewed ID");
  Object.assign(item, {
    core: true,
    selected: true,
    review: "浏览器查看官方图源，未保存图片；完整像素和清晰度仍待解码核验",
    visualNotes: notes[i],
    usableInProject: false,
  });
}
manifest.stats.core = reviews.length;
manifest.stats.selected = reviews.length;
manifest.stats.visuallyReviewed = reviews.length;
manifest.stats.imageURLsVerified = reviews.length;
const candidate = [];
const groups = [...new Set(manifest.images.map((x) => x.series))];
for (let round = 0; candidate.length < 60 && round < 10; round++)
  for (const series of groups) {
    const item = manifest.images.filter((x) => x.series === series)[round];
    if (item && candidate.length < 60) candidate.push(item.id);
  }
manifest.selectionCandidates = candidate;
manifest.stats.representativeCandidates = candidate.length;
manifest.stats.fullyReviewedRepresentatives = 15;
fs.writeFileSync(
  `${root}/selected/core.json`,
  JSON.stringify(
    reviews.map((x, i) => ({ ...x, notes: notes[i] })),
    null,
    2,
  ),
);
fs.writeFileSync(
  `${root}/selected/candidates.json`,
  JSON.stringify(
    { status: "metadata-only-candidates-not-fully-curated", ids: candidate },
    null,
    2,
  ),
);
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
console.log(manifest.stats);
