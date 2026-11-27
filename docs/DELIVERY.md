> 历史 V3 报告：当前续开发状态以 [V3.1 交付记录](V3_1_DELIVERY.md) 和 [进度](V3_1_PROGRESS.md) 为准。以下保留原验收记录，不代表当前云端已上线。

# Star Kitchen V3.0 交付与验收记录

日期：2026-11-27，Asia/Shanghai。状态：**可运行工程初版；完整验收尚未达到，未上线。** 没有把静态演示、候选图片、SQL 本地测试或模拟视口当成云端与真机交付。

## 已交付文件与运行

初始 E:\StarKitchen 为空，无 Git、无 PROJECT_REQUIREMENTS.md、无旧代码及数据库配置。本轮全部为新建，没有覆盖用户修改，没有提交、推送、强推或重写历史。根目录 PROJECT_REQUIREMENTS.md 是按会话建立的 25 章追踪索引，不是假称读到的原文件。

入口 README.md；设计 docs/DESIGN.md；素材观察 docs/CHARACTER_STUDY.md；数据库 supabase/schema.sql；全部文件清单 docs/FILE_INVENTORY.md。运行 `npm run dev`，以终端打印地址为准。正式构建 `npm run build`，预览 `npm run preview`，测试 `npm test`。本轮已实际启动、浏览器操作与截图；测试用服务器收尾停止，重新运行命令可再次打开。

运行依赖仅 React/React DOM、Supabase JS、Motion、Lucide；构建为 Vite/TypeScript/Tailwind。PGlite、sharp、Vitest、Prettier 仅开发使用。无 Redux、服务器微服务、分析 SDK 或追踪库。

## 素材实际结果

| 指标 | 实际结果 |
| --- | --- |
| 官方公开页记录 | 67 条，raw/67 个缓存 HTML |
| 产品 | 57 个，来源美国官方产品页 |
| 系列/合集分组 | 14；另有 4 个单品命名分组、1 个待确认归组，不能统称 19 个系列 |
| 图片 URL 候选索引 | 533 条，非 533 张已核验或已下载图 |
| 浏览器实际查看图源 | 15 条，作为本轮核心视觉参考 |
| 代表候选 | 60 条，仅元数据轮选；尚未完成 50–100 张逐图代表筛选 |
| 本地保存角色图片 | 0 张；浏览器查看不等于保存文件或取得转载权 |
| 核心参考索引 | 15 条，selected/core.json；均待授权、项目不可使用 |
| URL 重复 | 本轮规范化后记录 0 条重复，不代表不存在近似内容 |
| 字节/感知哈希去重 | 未执行，无合法保存的图片字节；已提供授权后本地处理脚本 |
| 请求失败 | 工具抓取记录 0；另有 6 条无可提取产品数据，不能当全部成功 |
| 缺口 | 中国入口和 SG/JP/KR 页面 4 处未提取到产品数据，另 2 个发现 ID 非产品页；3 个混合/其他 IP 产品未收录 |

十四个分组：We are Twinkle Twinkle、Be a Little Star、Crush On You、Savor the Moment、MOON GELATO、Sweet Dreams Forecast、Farm Tales、Create Your Taste、The Gifts From Stars、Live the Ordinary、Apple of My Eye、Light Up、Spooky Bakehouse、Wonderful Journey。The Moment、Warmth in a Freezing Noon、Plant A Wish、Bee Your Honey 按单品分组处理。POP BEAN Pajama Party 单品归组待确认。“好梦气象局”与英文系列的正式中文别名尚未从中国官方目录独立核实，不擅自确立翻译。

来源入口：[美国官方目录](https://www.popmart.com/us/collection/twinkle-twinkle)、[新加坡](https://www.popmart.com/SG/brand-ip/twinkle-twinkle/411b022a-4d55-4bbc-8a07-f88ad54f740f)、[日本](https://www.popmart.com/JP/brand-ip/twinkle-twinkle/411b022a-4d55-4bbc-8a07-f88ad54f740f)、[韩国](https://www.popmart.com/KR/brand-ip/twinkle-twinkle/411b022a-4d55-4bbc-8a07-f88ad54f740f)。地区入口可搜索到官方内容不等于当前解析器能提取其全部目录。中国入口返回前端跳转，未继续猜测接口或绕过限制。

独立路径：twinkle-reference-library/manifest.json、sources.csv、preview/index.html、selected/core.json、selected/candidates.json 和三种分类 index.json。预览无需独立后端；本轮在开发服务中实际验证 533 条列表与 15 条核心筛选，未实际验证每种系统的 file:// 行为。支持搜索、系列/类型/场景、收藏、核心标记、来源和授权；未授权图只给链接和占位，不盗链加载；已授权本地图支持网格与放大。

`npm run references` 缓存增量、串行限速 1.2 秒、最多两次请求重试。现有人工分类、核心标记和授权元数据在更新时保留。授权后 `scripts/import-licensed.mjs` 可处理本地图尺寸、低清过滤、SHA256、dHash 候选、主色、透明度及索引；未用真实授权图执行，不能宣称已经完成图片去重。参考库在 .gitignore，构建结果验证没有该目录。

## 设计与实际界面

比较绘本、日常餐桌手记、现代原生三方向，选择餐桌手记。原创餐具标识、纸面主区、衬线标题、细线分类、平铺菜谱、常驻点菜单；不依赖其他点菜应用截图或官方商店布局。10 张食物 SVG 与餐具/热汤插画为原创占位图，不是 Twinkle Twinkle 角色素材，也不是真实菜品照片。

角色研究观察圆润粉橙面部、明显面颊、材质相关的多种眼型、黄主体、短肢、柔软毛绒与硬质高光。详见 CHARACTER_STUDY.md。正式角色接入接口在 src/theme.ts，当前为空。**因此目前的成品主题辨识尚未达到“准确星星人正式视觉”的验收标准。** 无授权时明确占位，不冒充。15 图研究在初版原型后补充，未完整满足用户理想的先全部素材筛选再设计的顺序，正式主题定稿仍需后续。

手机单主区、双列菜谱、固定底部导航和购物车抽屉；平板宽网格，窄分屏回落手机布局；1100px 起常驻侧栏；内容最大 1500px。安全区、动态视口、图片占位比例、焦点、减少动态 CSS 已实现。

视觉审查后已修正：手机标题挤成四行、插画说明与正文重叠、小触摸按钮、弹窗手柄命中区域、初始焦点和重复弹窗、PWA 静态资源缓存匹配。重新运行并复查。

## 功能边界

| 功能 | 已实现及验证边界 |
| --- | --- |
| 菜单与详情 | 本地演示浏览、11 分类、搜索、收藏筛选、推荐标记、图文食材及数量；浏览器已操作 |
| 购物车 | 函数式连续更新、1–99 数量、删除清空、菜品/订单备注、本机持久化；浏览器与单测 |
| 真实提交 | Supabase RPC 已接入，原子快照、幂等键与原载荷、结果不确定重试、账号绑定；无配置时明确拒绝真提交 |
| 订单 | 列表、明细、备注、本人历史次数、5 状态、本人待接单取消；SQL 验证，云端 UI 未联调 |
| Realtime | orders/dishes/categories 订阅、重连和恢复前台重新获取、刷新按钮、失败提示；云端未联调 |
| 请求竞态 | 最新请求版本与账号身份校验，避免旧账号或旧请求回包覆盖新状态；代码审查，未做云端竞态实测 |
| 厨房工作台 | 角色校验、菜品 CRUD/上下架/排序/推荐、分类 CRUD/排序、图片上传、接单状态更新；云端未配置，不能称跨设备管理已验证 |
| 图片上传 | 类型与 3MB、解码、像素限制、最长边 1600px、WebP 去 EXIF、私有桶签名 URL；真实 Storage 上传未验证 |
| 设置 | 称呼、明暗/系统主题、默认关闭本地彩蛋、收藏入口、隐私/安装说明、退出和删除；设置已浏览器验证，Auth 删除仅 SQL 测试 |
| 彩蛋 | 自主点击轻柔回应、同类本机每日一次；不包含默认私人姓名、署名、音乐、催促或追踪。实际每日限次及真机动画未验收 |
| PWA | Manifest、PNG 图标、生产 SW、更新提示、离线页、仅静态资源缓存；本机更新与停服后重载通过，系统安装未真机验证 |
| Web Push | 未实现，属核心之后可选项 |

无云配置时不会开放伪造的管理员按钮、伪造订单成功或将演示菜单写入真实库。配置后正式菜单来自数据库，当前演示内容不会自动灌入真实数据库。账号需自愿建立，当前为邮箱密码登录，不包含公开注册及自助密码重置 UI。

## 安全、数据库与测试

Supabase SQL 包含 6 个业务/权限表：kitchen_admins、categories、dishes、orders、order_items、favorites。均有 RLS；匿名无菜单和订单访问，普通用户仅本人订单/明细/收藏，厨师可读已提交订单；无法自行写管理员表。订单表不向浏览器授予 insert/update，必须经受控函数提交和转换。菜品快照、外键、数量检查、请求唯一键、事务锁与索引齐全。取消/完成为终态。

16 项测试通过：3 个领域测试、10 个 PostgreSQL 测试、3 个缓存边界测试。PGlite 运行真实 PostgreSQL 引擎，测试中自行建立 Auth/Storage 结构桩；**这不是实际 Supabase Auth、Storage、Realtime 或多连接并发验收。** 覆盖提权拒绝、跨账号隔离、幂等、事务回滚、状态转换、恶意载荷、下架、快照、本人取消和级联删除；缓存测试拒绝 Supabase/API/认证/POST 和未知脚本进入缓存。

无 service_role 或数据库密码进入前端；.env* 已忽略。没有位置、IP 查询、指纹、在线/阅读追踪和统计 SDK。订单不存 localStorage/Cache；点菜单在本机，只有主动提交的载荷上传。云服务基础日志不承诺不存在。CSP 与安全响应头已经写入 `_headers`，但 Cloudflare 实际响应头尚未部署验证。

`npm run build`（含严格 tsc）通过；`npm test` 16/16；生产依赖 `npm audit --omit=dev` 返回 0 个已知漏洞。漏洞审计不等于无安全风险保证。

## 浏览器、设备与性能证据

实际浏览器：Codex 内置浏览器。320/375/390/430/768/1024/1280/1440px 视口检查未发现横向溢出，观察时损坏图片为 0。它们是视口模拟，不是八台真机；平板竖屏/横屏与分屏仅对应视口测试。开发页因依赖变动曾需重载，最终重新加载正常。

实际操作通过：连续加菜 3+1、搜索命中与空状态、收藏、重载保留点菜单、移动抽屉、演示拒绝真实提交、明暗主题、弹窗 Shift+Tab 焦点循环、Escape 关闭、鼠标下拖关闭、素材核心筛选、PWA 更新提示与刷新。动画退出为 340ms，检查 DOM 时必须等待实际退出，不能把过渡中的元素数当失败。

PWA 初次停服测试曾白屏，观察到缓存 HTML 已返回但应用资源没有命中；修正为精确构建静态资源白名单、当前壳缓存匹配忽略静态资源 Vary 差异，重建和更新后再次停止本任务预览进程：页面仍正常渲染，图片错误 0，本机加菜可用。**这只是前端服务器不可达测试，系统网络仍连接，不是完整离线云订单联调。** 不会自动后台提交菜单。

最终编译体积：JS 399.54kB / gzip 129.36kB，CSS 27.23kB / gzip 6.97kB。它们是构建体积，不是实测加载速度、交互延迟或帧率。浏览器测量接口未提供 Performance entries，未取得可靠 FCP/LCP/INP；未做 FPS/90Hz/120Hz/弱网性能实测，不宣称 60/120fps 达标。

截图在 artifacts：desktop-1440.jpg、mobile-390.jpg、tablet-landscape-1024.jpg、offline-shell.jpg。文件名指 CSS 视口；浏览器截图会排除滚动条/视口边界，实际像素分别为 1425×990、375×812、1009×757、304×766。桌面/平板为开发预览，手机/离线为构建预览，非系统真机截图。

Android Chrome、iPhone/iPad Safari、Windows Chrome/Edge、macOS Safari/Chrome、微信、各平台独立安装模式、触摸惯性、系统减少动态设置、软键盘、刘海与大陆移动网络：**均未真机验证**。

## 费用与部署

本次支出 0；未开账户付费、域名、升级或自动扣费。未配置 Supabase URL/key，未登录 Cloudflare，未部署，不存在交付线上 URL。

2026-11-27 核查官方免费层：Supabase 500MB 数据库、1GB Storage、5GB egress、最多 2 个活跃免费项目，闲置一周可暂停；免费不等于持续可用保证。[Supabase 官方价格](https://supabase.com/pricing)

Cloudflare Pages 免费层每月 500 次构建、单次一个构建、最多 20,000 个文件、单文件 25MiB；免费子域名与 HTTPS 的实际发布待账号操作。[Cloudflare Pages 官方限制](https://developers.cloudflare.com/pages/platform/limits/)

大陆移动网络可用性未知，不能保证无需额外网络配置即可稳定访问。如果真实移动网络测试失败，应先记录运营商、失败阶段与时间，再评估当地可达托管和数据库。当前只可可靠交付零费用本地体验；它不能替代异地订单。付费云、域名与境内备案方案需按实际服务报价另行明确授权，目前没有购买或给出未经核实的稳定性承诺。

## 继续完成验收所需外部步骤

1. 用户在自己的 Supabase / Cloudflare 账号登录；以新 Supabase 项目执行 schema.sql，自愿建立厨师与普通账号，只在数据库所有者界面赋厨师 UUID。将浏览器公开 URL/key 填入本机 .env.local；不要把密码或 service_role 发进聊天/源码。
2. 接入后实际验证两账号、两设备、不同网络提交与接单、连点幂等、断线恢复、权限隔离、菜品分类上传、删除账号；再部署 Cloudflare，验 HTTPS/CSP/缓存及公开资源最小化。
3. 取得角色素材项目使用授权，完成 50–100 张正式代表筛选、图片字节/近似去重、质量验收及授权角色接入；现在的 15 条只作为研究索引，不进入应用。
4. 在 Android / iPhone / iPad / 桌面和微信真机执行安装、键盘、横竖屏、分屏、触摸和性能检查；用实际大陆移动网络验证。

这些是缺少账号、凭证、素材权利和真机造成的真实边界，并非完整 V3.0 已验收。普通本地开发、测试与截图工作已经实际完成，可从 PROGRESS.md 接续，无需重新审查空目录或重做初版。

当前星星人素材与主题阶段更新见 THEME_STAGE_CURRENT.md：33张保存、32独立参考、16本地核心精选；实际页面与截图已交付，历史素材数量已过期。真实云端及真机验收未完成。
