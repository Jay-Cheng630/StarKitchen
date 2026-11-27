# 星星人主题专项：实际结果与阻碍

日期：2026-11-27。优先级为真实素材与主题，未继续修改餐桌插画、圆角、配色或间距。

## 751 条为何保存为 0

原下载器只处理存在 `personalUseCondition.decision` 且附 evidence 的项目。原 751 条全部没有该字段，因此在请求网络之前全部跳过。美国商店另有来源限制。此前的 dry-run eligible=0 不能表述为 751 次实际下载失败。新增 `scripts/audit-reference-acquisition.mjs`，逐条结果位于 `artifacts/theme-research/acquisition-audit.json`。

## 实际获得

已获取合作方 Resorts World Sentosa 官方 Golden Gallop 新闻稿，HTTP 200，533236 字节。其 Legal Information 的 Use of the Site 允许个人非商业复制、下载并保留权利标识，同时限制放入其他网站；未把该条件解释为应用转载授权。

从 PDF 第 2 页提取 1 张 700×525 原始场景图的 PNG 显示副本，原 JP2 保存在原始 PDF 内。已实际查看，中央为 Singapore Oceanarium 入口星星人装置；照片为远景，角色占比小，**不适合作为应用核心角色图，也不算高清角色参考**。没有裁切、去水印或上采样。摄影署名 Resorts World Sentosa；角色版权归 POP MART / Da Xin 等原权利人，保留原稿及来源。

独立库现在共 752 条记录（原751 + 1条PDF提取记录），本地保存研究图 **1 张**，直接下载角色图片 **0 张**，提取图 **1 张**。SHA256 为 fa71f904ca0b035c8292b30275ec5f32e0cf477304e797bb043d810501c19a3a。仅一张实图无重复对，不能宣称整个751条完成字节去重；已经过现有解码、尺寸、颜色、SHA256/dHash 管线。原15张核心查看和60候选未扩大，跨系列手办/毛绒/挂件高清筛选未完成。

本轮另保存2024官方年报和RWS另一份2026新闻稿；年报相关页是文字，后一新闻稿相关图片是海洋活动海报，均未误计为角色图或用于应用。研究报告总PDF4份。

来源：

- https://www.rwsentosa.com/en/legal-information
- https://www.rwsentosa.com/about/press-room
- 原始新闻稿 URL 及下载体积记录在 manifest 与保存的 PDF；个人研究图路径 `twinkle-reference-library/research-originals/fa71f904ca0b035c8292b30275ec5f32e0cf477304e797bb043d810501c19a3a.png`。

## 明确失败与替代入口

1. POP MART 官方微博壁纸帖：https://www.weibo.com/1726303567/Os5NqDMpj 。官方文案邀请使用者换壁纸，是真实个人欣赏入口；直接帖子请求转 visitor 页面，公开图片请求返回403。未伪造Referer、登录Cookie或尝试改路径绕过。
2. 官方链接页：https://lnk.bio/popmart 。已实际打开并确认 WALLPAPER DOWNLOAD 链接及完整共享地址。它指向 MEGA；点击被浏览器安全策略阻止。**未用命令行、其他浏览器或网盘接口绕过**。用户可自行从官方链接页手动下载星星人壁纸，再由本机文件导入；不需要用户重新寻找官方账号或产品。
3. 2024年报首次连接超时，有限重试一次成功（8320604字节）；相关页无角色图，不以报告数量代替图片数量。
4. `popmart.shop` 是日本食品同名商店，已排除，不能当 POP MART 日本官方来源。
5. 新加坡商店条款也限制复制及自动抓取，未因地区不同就虚构下载许可。

## 工程与真实验证

本机图片可选择用于首页之外的空购物车、菜单/搜索空状态、订单空状态及**真实提交成功**提示。未勾选则不重复铺图；选择对已导入图片立即保存，失败回退并提示。IndexedDB 原图、来源、水印保留，不上传、不进 public、Git、CDN、dist。角色比例按 contain，成功展示不触发假订单。没有向实际数据库写入或改变权限。

实际打开独立素材预览，勾选只看已保存，图片成功显示并截图。发现预览图 alt 为 undefined 和空图源链接，已修正，并显示摄影版权。应用本机多场景设置实际打开检查。截图：`artifacts/theme-research/saved-reference-preview.png`、`local-theme-controls.png`。31项原有及新增业务测试通过，严格类型与构建通过。素材库不出现在生产产物。

## 尚未达到验收

没有足够、适合且具有本地应用预览使用依据的高清独立角色素材，**应用中的真实星星人主题尚未完成**。RWS 下载许可不等于允许将照片放入另一网站，故没有把该远景强行塞进应用，也没有伪造商业/私人网站授权。

完整原创主题语言、各订单状态插画、角色动效与跨设备主题视觉验收，仍需实际适用的原图。请用户从上述官方 WALLPAPER DOWNLOAD 自行下载星星人壁纸，保存到本地后导入“我的 → 本机主题参考”，或放入独立库 incoming 并提供文件位置。此处需要用户参与是浏览器安全策略阻止了网盘访问，不是要求商业授权。
