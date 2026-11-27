# 已创建 Supabase 项目之后

本文件不要求在聊天提供密码、secret key、service_role 或数据库连接串。公开配置填写 `.env.local`：

```env
VITE_SUPABASE_URL=https://你的项目.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_你的公开key
```

旧 anon key 仍兼容 `VITE_SUPABASE_ANON_KEY`，优先使用 publishable。构建和启动会拒绝高权限 key，避免仅运行时警告却已把秘密打包。环境变量修改后开发服务会重新读取；不得提交 `.env.local`。

1. SQL Editor 执行 supabase/preflight.sql，只读返回厨房结构。若任何表、函数或 dish-images 已存在，不重复执行 schema.sql，应审查已有状态和迁移。
2. 对确认为新且无厨房结构的项目执行 supabase/schema.sql，一次建立 7 张必要表、RLS、原子订单、幂等、私有图片桶和 Realtime。它不会重置数据库。
3. Authentication 关闭 Allow new users to sign up、关闭 Allow anonymous sign-ins。关闭后已有账号仍可登录；这一步须在 Supabase 服务端完成，隐藏网页按钮不能替代。[官方设置](https://supabase.com/docs/guides/auth/general-configuration)
4. 在 Authentication → Users 由自愿参与者建立/接受指定账号。密码只在用户自己的受信界面填写，不进入源码、聊天或验收记录。不要向不愿参与者发送邀请。
5. 由数据库所有者使用实际 Auth UUID 配置名单：

```sql
-- 把占位文本替换为控制台真实 UUID 后执行。
insert into public.kitchen_admins(user_id) values ('厨师账号UUID');
insert into public.kitchen_members(user_id) values ('普通账号UUID');
```

厨师自动属于成员，不必重复写成员表。普通用户不能自行写这两个表。只有已登录且获准的账号能读菜单、读本人订单及提交；未指定账号即使存在于 Auth 也无权使用。

6. 登录厨师，在工作台加入实际菜品和拥有相应使用依据的食物图片。上传会去 EXIF、限制格式大小；Storage 为私有桶。角色研究图不上传公共 Storage/CDN。
7. 用两个自愿账号实际验证提交、接单、状态、重连、隔离和上传；单浏览器双会话只能记作云端两账号测试，不能称两设备真机。
8. Cloudflare 发布前先完成访问保护设计，确保私人资源从受保护接口读取，不把角色研究图放公开 dist；配置 Auth Site URL/回调为正式 HTTPS。未配置访问保护前不得将私人素材上传公开静态托管。项目当前尚未部署。

只读连通检查：`node scripts/cloud-check.mjs`。它读取本机公开配置，输出连接、注册开关、表端点状态，不请求订单内容，不输出密钥，也不修改云端。RLS 真实验收需要登录用户，不能用这些公开探测代替。

## 已有 V3 数据库

不要重跑初始化。先用 preflight.sql 审查结构；已匹配原 V3 的库可审阅后运行 supabase/migrations/20261127_private_membership.sql，它添加名单并收紧权限，保留原订单与快照。原 V3 → V3.1 的实际 PGlite 迁移测试已通过；真实云端迁移尚未执行。名单初始为空，应由所有者加入自愿账号。
