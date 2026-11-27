# 星星小厨房 · Star Kitchen

在原有 V3 工程上续开发，未重新初始化。V3.1：本机公开配置已连通；真实数据库、指定账号及双端订单尚待云端验收，未部署。详细证据见 [V3.1 交付记录](docs/V3_1_DELIVERY.md)、[当前进度](docs/V3_1_PROGRESS.md)。

## 本地运行

需要 Node 22.12+（本次实际 Node 26.13.0），已安装依赖。

```powershell
cd E:\StarKitchen
npm ci
npm run dev
```

打开终端打印的本地网址。`npm run build` 执行严格类型检查、构建及 PWA 预缓存清单；`npm test` 验证业务与真实 PostgreSQL WASM 的 RLS/事务；`npm run preview` 查看 dist。开发模式不注册 SW，正式构建才启用。

## 接通真实厨房

1. 自愿创建/使用免费 Supabase 项目。在 SQL 编辑器以数据库所有者执行 `supabase/schema.sql`，仅针对**新项目**执行一次，不能对已有业务库盲目重复。
2. 在 Auth 中必须关闭公开注册，自愿建立普通用户与厨师账号。勿把私人真实姓名放入公开用户元数据。当前 UI 是邮箱密码登录，账号创建与密码恢复由厨房主人通过 Supabase 负责。
3. 以数据库所有者将厨师的 Auth UUID 写入 `public.kitchen_admins`。普通用户无权写此表：

```sql
insert into public.kitchen_admins(user_id) values ('替换为厨师账号 UUID');
```

普通账号还需由数据库所有者加入 `public.kitchen_members`，厨师自动视为成员。完整步骤见 [云端接入](docs/CLOUD_SETUP.md)。

4. 复制 `.env.example` 到 `.env.local`，只填项目 URL 和浏览器可公开使用的 anon/publishable key。**绝不能填 service_role 或数据库密码。** `.env*` 已忽略。
5. 登录厨师账号，通过工作台维护分类、菜品、今日推荐及图片。图片上传前本机验证解码、最长边 1600px、转 WebP 去 EXIF；Storage 私有桶，3MB MIME 白名单，仅管理员可写。
6. 用两个自愿参与的账号、不同设备/网络执行报告中的云端联调清单。需实际验证 Realtime 连接及断线重取，不能以本地 SQL 测试代替。

## Cloudflare Pages

尚未操作账号、上传或推送。免费子域名可用，无需购买域名。

- Pages 建立项目后，构建命令 `npm run build`，输出 `dist`，Node 使用支持版本。
- 环境变量填两项浏览器公开配置；不要把 `.env.local` 上传 Git。更改环境变量后重新构建。
- 或本机构建后通过 Pages Direct Upload 上传 **dist 内容**；不要上传整个项目、参考库或测试文件。
- 保留 `_headers`、`_redirects`、`sw.js`、Manifest 与图标。当前 CSP 限定标准 `*.supabase.co`；自定义后端域名须同步调整 `connect-src` / `img-src`。
- Auth Site URL / Redirect allowlist 设为最终 HTTPS 地址。仅使用免费层；未经授权不开付费及自动扣费。
- 上线前检查大陆移动/联通/电信的实际移动网络。开发机器可访问不证明使用者可访问。

免费层与替代限制详见交付报告。可先在普通浏览器使用；Android Chrome/Edge 菜单安装，iPhone/iPad Safari 分享→添加到主屏幕，macOS Safari 文件→添加到程序坞。尚未真机验证安装流程。

## 结构

```text
src/                  界面、领域逻辑、本机菜单、Supabase 接口、上传处理
supabase/schema.sql   约束、RLS、原子订单与状态转换、私有图片桶
public/               原创餐具/食物占位 SVG、PWA 与安全响应头
scripts/              素材元数据索引、授权图处理、原创占位资产、PWA 打包
tests/                领域与 PostgreSQL 权限/业务测试
docs/                 设计决策、进度、交付与验证记录
twinkle-reference-library/  本地独立参考库，不提交、不打包
artifacts/            实际浏览器截图，不提交
```

无位置、设备指纹、浏览/阅读追踪、统计 SDK。购物车、称呼和可选彩蛋留本机。云端仅账号、菜品分类、主动订单与收藏。合法本地角色参考可在“我的”导入，仅保存本机；本地研究不以商业授权为前提。研究库及私人图片不进入公开静态资源。见 [素材规则](docs/MATERIAL_USE_POLICY.md) 和 [本地导入](docs/LOCAL_REFERENCE_IMPORT.md)。
