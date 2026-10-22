# The Wild Oasis — 用户前台 + 共享业务 API

The Wild Oasis 的 Next.js 应用：面向客人的预订前台，同时托管供管理后台（React SPA）调用的共享业务 API。

## 功能

**客人前台**

- 首页、关于页、房源列表（容量筛选）
- 房源详情、图片展示、日历选择与已订日期高亮
- 邮箱密码 / Google 登录、注册
- 创建预订（服务端重算价格）、订单列表、订单详情、编辑与取消
- 个人资料维护（姓名、国籍、证件号）
- 中英文切换（next-intl，cookie 驱动）

**共享业务 API（供管理后台）**

- `GET/POST /api/admin/cabins`、`PATCH/DELETE /api/admin/cabins/:id`
- `POST/DELETE /api/admin/cabins/:id/image`（multipart 上传，类型/大小校验）
- `GET /api/admin/bookings`（状态筛选、排序、分页）
- `GET /api/admin/bookings/:id`、`PATCH /api/admin/bookings/:id/status`（状态流转）
- `PATCH /api/admin/bookings/:id/edit`（入住前修改早餐等价格影响项）
- `GET /api/admin/analytics`、`GET/PATCH /api/admin/settings`
- 所有管理接口要求 `Authorization: Bearer <supabase access token>` 且角色为 `admin`

## 技术栈

Next.js 16 (App Router) · React 19 · TypeScript (strict) · Tailwind CSS 4 ·
next-intl · Supabase Auth (`@supabase/ssr`) · Drizzle ORM · Zod · React Hook Form ·
Vitest · Playwright

## 本地启动

```bash
npm install
cp .env.example .env.local   # 填入 Supabase 信息
npm run db:migrate           # 应用数据库迁移
npm run db:seed              # 写入房源、设置与演示数据
npm run dev                  # http://localhost:3000
```

没有 Supabase 凭据时，应用会自动使用内置的 PGlite（WASM PostgreSQL）本地数据库，
可以完整体验房源浏览与后台 API 结构；登录与图片上传需要真实 Supabase 项目。

## 环境变量

见 [.env.example](./.env.example)。关键项：

| 变量 | 说明 |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase 项目公开信息 |
| `SUPABASE_SERVICE_ROLE_KEY` | 仅服务端：演示账号创建、图片上传 |
| `DATABASE_URL` | PostgreSQL 连接（缺省时用本地 PGlite） |
| `DIRECT_URL` | 直连地址，迁移脚本优先使用 |
| `NEXT_PUBLIC_APP_URL` | 部署 Origin，用于 OAuth 回调 |

### DATABASE_URL 从哪来

Supabase 控制台右上角 **Connect** 按钮（或 Project Settings → Database → Connection string），
按使用场景选一种模式，复制 URI 后把 `[YOUR-PASSWORD]` 换成项目数据库密码
（Dashboard → Database → Reset database password；注意它不是 service_role key）：

| 场景 | 模式 | 形式 | 备注 |
| --- | --- | --- | --- |
| 本地开发 | Shared pooler / Session | `postgresql://postgres.<REF>:<PASSWORD>@aws-0-<REGION>.pooler.supabase.com:5432/postgres` | IPv4 友好，支持 prepared statements |
| Vercel / Serverless | Shared pooler / Transaction | `postgresql://postgres.<REF>:<PASSWORD>@aws-0-<REGION>.pooler.supabase.com:6543/postgres?pgbouncer=true` | 不支持 prepared statements，代码已自动对该端口关闭 |
| 迁移（pg_dump、建表） | Direct connection | `postgresql://postgres:<PASSWORD>@db.<REF>.supabase.co:5432/postgres` | IPv6 直连；放在 `DIRECT_URL` |

要点：

- 直连地址默认走 IPv6，Windows 本机与部分网络会 `ENOTFOUND`/超时 → 本地用 session pooler。
- 端口语义（2025-02 起）：`6543` = 事务模式（仅运行时）；`5432` = 会话模式或直连（迁移用）。
- 密码含 `& # ? 空格` 等字符必须 URL 编码。
- 连接池主机名由 Supabase 分配（`aws-0-<REGION>.pooler.supabase.com`），**不要自己拼**，以控制台复制的为准。
- Vercel 上运行时建议把 `DATABASE_URL` 设为 transaction pooler + `?pgbouncer=true`，
  `DIRECT_URL` 留给迁移脚本；`npm run db:migrate` 会优先使用 `DIRECT_URL`。

## 数据库

- 迁移为手写版本化 SQL（`drizzle/0000_*.sql` … `0004_*.sql`），`npm run db:migrate`
  可重复执行（已应用的迁移会记录在 `schema_migrations` 表并跳过）。
- 迁移对现有教程数据库是**增量式**的：新增 `profiles`、`booking_status_logs`、
  `payments` 表；金额列转为整数分；`guests` 按 email 回填到 `profiles`；
  旧状态值 `unconfirmed/checked-in/checked-out` 映射为 `pending/checked_in/checked_out`。
- 预订防超卖：优先使用 PostgreSQL 排斥约束（需 `btree_gist`）；不支持时自动
  退化为等价触发器（同样抛 `23P01`）。服务层创建预订时还会对房源行
  `SELECT ... FOR UPDATE` 串行化并发请求。迁移前请先执行迁移文件顶部的重叠数据自检 SQL。
- Supabase 侧 RLS 策略在 `supabase/policies.sql`，用 `npm run supabase:setup`
  应用到 Supabase 项目（不进 drizzle 迁移链，保证任何 Postgres 都可重复执行迁移）。

## 测试

```bash
npm test           # Vitest：单元（价格/日期/状态机/校验）+ 集成（PGlite 真实 SQL）
npm run test:e2e   # Playwright：游客流程本地可跑；登录/管理流程需 Supabase 凭据
```

集成测试在内存 PGlite 中运行，覆盖：服务端计价、幂等提交、重叠拒绝、边界
（退房日可再订）、事务失败无残留、取消规则、状态机、越权拒绝、并发创建
（两个重叠请求只有一个成功）。

## 构建与部署

```bash
npm run build   # 生产构建
npm start       # 启动生产服务
```

- 部署到 Vercel：设置上述环境变量，`DATABASE_URL` 使用 Supavisor 池化连接
  （端口 6543）。构建后执行 `npm run db:migrate` 与 `npm run db:seed`（演示数据）。
- Supabase Auth 回调地址：`https://<your-domain>/auth/callback`，
  站点 URL 设为同一 Origin。
- 管理后台（独立仓库）通过 `VITE_API_BASE_URL` 指向本应用，并在 Supabase 中
  将其 Origin 加入允许列表。

## 主要设计决策

1. **整栋独占 + 数据库层防重叠**：业务本质是一栋一订，不为「多间同房型」引入
   数量库存；冲突防护放在数据库（约束/触发器），而非应用层先查后插。
2. **金额整数分**：应用与数据库均不用浮点算钱；迁移把既有金额列 `×100` 转分。
3. **日期即日历日**：`date` 类型 + `[入住, 退房)` 半开区间，退房日不占库存；
   「今天」按度假地时区（Europe/Rome）计算。
4. **单一身份来源**：Supabase Auth；next-auth 已移除。角色来自 `profiles.role`，
   所有管理操作在服务端校验，前端隐藏按钮不等于授权。
5. **RLS 是纵深防御而非唯一边界**：Drizzle 连接使用服务级凭据，应用层自行鉴权；
   RLS 保护任何直连 Supabase 的客户端。
6. **前台服务端直连业务服务层**，不绕 HTTP 自调；`/api/*` 只服务管理端与外部集成。
7. **缓存按数据分级**：公开房源走 RSC + 可控缓存；用户私人数据与预订结果动态渲染、
   以服务端实时校验为准。

## 管理端跨域（CORS）

管理后台是独立部署的 SPA（默认 `http://localhost:5173`），调用本应用的 `/api/admin/*`
属于跨源请求。应用在 `src/proxy.ts` 中统一处理：

- 白名单来自 `ADMIN_ORIGINS`（逗号分隔），本地开发始终放行 `localhost:5173`。
- 预检 `OPTIONS` 返回 204 + `Access-Control-Allow-{Origin,Methods,Headers}`。
- 只允许 `Authorization / Content-Type / Accept`，不带 `Allow-Credentials`
  （鉴权走 Bearer 令牌，不依赖 Cookie）。

上线时把管理端域名加入 `ADMIN_ORIGINS`，例如
`ADMIN_ORIGINS=https://admin.example.com`。

## 已知限制

- 未接入真实支付（`payments` 表与状态位已就绪，流程留待后续）。
- 登录/管理端 E2E 需要真实 Supabase 凭据，CI 中默认只跑游客流程。
- 图片上传目前仅在管理端 API 提供，客人端不开放上传。
