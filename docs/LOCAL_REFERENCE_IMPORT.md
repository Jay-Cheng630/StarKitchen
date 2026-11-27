# 本机个人研究素材

不再将商业授权作为本机研究导入的前提。导入者应依法取得文件并核对来源个人使用条件，保留原图、水印和出处。没有取得公开发布依据时，不进入 public、Git 或公开 CDN。

网页设置 →「本机主题参考」选择 JPG/PNG/WebP/AVIF，可填写出处。原图存在当前浏览器 IndexedDB，首页使用 blob URL 展示完整图片；不会发给 Supabase，也不会进入构建。可随时移除。它是本机设计预览，不代表取得公开部署权。

批量本地整理：在参考库建立 local-import.json，例如：

```json
{"entries":[{"file":"E:/StarKitchen/twinkle-reference-library/incoming/example.jpg","sourceURL":"填写原始来源页","series":"填写核实后的系列，未知留空","product":"产品名","copyright":"原始版权声明","personalUseBasis":"来源个人使用条件或合法取得方式"}]}
```

执行 `node scripts/research-images.mjs twinkle-reference-library/local-import.json`。图片解码尺寸、SHA256、dHash、近似候选、主色、透明度及低清过滤会实际运行，同字节只存一份，保留原始字节不去水印。源不明记待补，近似候选不自动删除。

自动下载必须逐来源满足其使用条件。本轮已核实的美国官方条款限制复制与自动抓取，因此不对该来源执行批量下载，不虚构“个人用途已获允许”。这与商业许可前置无关；其他来源按其实际规则分别记录。本轮实际增加的图片数量只以 manifest 与处理日志为准，测试图不计作星星人素材。

## 官方个人壁纸入口

已核实 https://lnk.bio/popmart 中的 WALLPAPER DOWNLOAD，官方链接指向共享壁纸目录。自动浏览器因安全策略禁止该网盘，需使用者自行下载星星人文件。本机设置中可选择额外用于空购物车、菜单空状态、空订单及真实下单成功提示，保存原图来源，不向云端传输。RWS研究远景许可不等于应用转载许可，勿以它代替合适原图。

## 微信及国内渠道批量导入

正常保存的图片可直接放入 incoming/wechat-saved，运行 `node scripts/import-saved-folder.mjs twinkle-reference-library/incoming/wechat-saved`；可选source.json逐目录继承来源。不读取微信缓存或凭证，不要求商业授权，来源未知保留待补。见 DOMESTIC_REFERENCE_PROGRESS.md。
