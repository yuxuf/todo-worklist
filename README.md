# 待办工作清单 · 在线维护工具

把原来的 `待办工作表.xlsx` 变成一个可在浏览器里直接维护的待办清单：
**电脑和手机打开同一个网址即可增删改查**，数据保存在 Supabase（PostgreSQL）云数据库，部署在 Vercel。

## 功能

| 功能 | 说明 |
| --- | --- |
| 任务维护 | 新增 / 编辑 / 删除，字段与原表一致：序号、标题、内容、日期、进度、来源；列表分页（每页 10/20/50 条） |
| 进度约束 | 0%–100%、每 10% 一档，与原 Excel 下拉列表完全一致，并带进度条可视化 |
| 快速筛选 | 关键词搜索（标题/内容/来源）、按来源筛选、按状态筛选（默认未完成，也可选全部/未开始/进行中/已完成） |
| 排序 | 按序号 / 日期 / 进度 / 更新时间 |
| 统计 | 总数、进行中、已完成、逾期（日期早于今天且未完成） |
| 工作日志 | 按日期登记工作内容、投入工时和关联任务，支持新增 / 编辑 / 删除、筛选及分页（每页 10/20/50 条） |
| 统计看板 | 日/周/月/累计工时、近 14 天趋势、任务状态分布、来源工时分布、最近日志 |
| 多端同步 | 数据存在云端，电脑改完手机刷新即可看到 |
| 响应式 | 桌面端表格视图，手机端自动切换为卡片视图 |

## 目录结构

```
.
├── index.html
├── package.json
├── vite.config.ts
├── .env.example            # 环境变量样例（复制为 .env 后填入）
├── supabase/
│   ├── schema.sql          # todos / work_logs 建表 + 权限 + RLS 策略
│   └── seed.sql            # 原 Excel 的 3 条示例数据
└── src/
    ├── main.tsx
    ├── App.tsx             # 视图切换与数据读写
    ├── components/
    │   ├── TodoForm.tsx          # 新增/编辑任务弹窗
    │   ├── WorkLogForm.tsx       # 新增/编辑工作日志弹窗
    │   ├── WorkLogPanel.tsx      # 日志列表与筛选
    │   ├── Dashboard.tsx         # 统计看板
    │   └── Pagination.tsx        # 通用分页控件
    ├── supabase.ts         # Supabase 客户端
    ├── styles.css          # 响应式样式
    └── types.ts            # 类型与常量
```

## 一、本地运行

需要 Node.js 16 或更高版本。

```bash
npm install
cp .env.example .env      # Windows: copy .env.example .env
```

编辑 `.env`，填入 Supabase 的地址和密钥（见下一节），然后：

```bash
npm run dev
```

浏览器打开终端提示的地址（默认 http://localhost:5173）。手机在同一 WiFi 下可用终端里显示的 Network 地址访问。

## 二、配置 Supabase（一次性）

1. 打开 https://supabase.com → 注册（GitHub / 邮箱均可）→ **New project**。
2. 记下 **Database Password**（保存好，后续要用），其余设置保持默认，等待 1–2 分钟创建完成。
3. **建表**：左侧菜单 → **SQL Editor** → **New query** → 粘贴 `supabase/schema.sql` 的全部内容 → 点右下角 **Run**。已有旧库时同样重新执行一次，脚本会自动补充 `work_logs` 表，不会覆盖原有任务数据。
4. **写入示例数据（可选）**：同样在 SQL Editor 中粘贴 `supabase/seed.sql` 并执行，即可看到原表中的 3 条任务。
5. **取地址和密钥**：左侧菜单 → **Project Settings** → **API**：
   - `Project URL` → 填入 `.env` 的 `VITE_SUPABASE_URL`
   - `Project Publishable key`（老版本叫 `anon public key`）→ 填入 `.env` 的 `VITE_SUPABASE_ANON_KEY`

   `.env` 内容形如：

   ```
   VITE_SUPABASE_URL=https://abcdefghijklm.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJhbGciOi...
   ```

## 三、部署到 Vercel（公网访问）

两种方式任选其一。

### 方式 A：Vercel 网页导入（需要 GitHub 账号）

1. 把本项目文件夹上传到 GitHub 仓库。
2. 打开 https://vercel.com → 注册（可用 GitHub 登录）→ **Add New… → Project** → 选择刚上传的仓库。
3. Framework Preset 选 **Vite**，其余保持默认。
4. 展开 **Environment Variables**，添加两个变量（变量名必须完全一致）：
   - `VITE_SUPABASE_URL` = 上一步复制的 Project URL
   - `VITE_SUPABASE_ANON_KEY` = 上一步复制的 Publishable key
5. 点 **Deploy**，等待约 1 分钟完成。
6. 拿到形如 `https://xxx.vercel.app` 的网址，电脑和手机都能直接打开。

### 方式 B：命令行部署（无需 Git 仓库）

在本项目目录下执行（需要先在 Vercel 登录）：

```bash
npm i -g vercel
vercel login
vercel
# 按提示选择：Set up and deploy? → Y
# Framework → Vite
# 之后每次更新用 vercel --prod
```

命令行方式同样需要配置上面两个环境变量，Vercel 会提示输入。

### 方式 C：Netlify Drop（收不到短信验证码时推荐，免 git、免命令行）

Vercel 注册需要手机短信验证，大陆号码经常收不到。这条路完全不需要短信、不需要 git、不需要装任何命令行工具：

```bash
npm run build
```

`npm run build` 会把 `.env` 里的 Supabase 配置写进产物。然后：

1. 打开 https://app.netlify.com/drop（用邮箱注册即可，只需要邮箱验证码）。
2. 把 `dist` 文件夹整个拖进上传框。
3. 等待上传完成，页面会直接给出形如 `https://xxx.netlify.app` 的网址，电脑和手机都能打开。

注意：`dist` 里的 JS 已内联 Supabase 的 anon key（前端应用本来就是公开的），不要把该目录发到公开渠道。

### 方式 D：GitHub Pages

同样不需要短信。把代码推到 GitHub 后，在仓库 **Settings → Pages** 里把 Source 选为 **GitHub Actions**，并新增工作流（仓库根目录 `.github/workflows/deploy.yml`）：

```yaml
name: deploy-pages
on:
  push:
    branches: [main]
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
      - run: npm ci
      - run: npm run build
        env:
          VITE_SUPABASE_URL: ${{ secrets.VITE_SUPABASE_URL }}
          VITE_SUPABASE_ANON_KEY: ${{ secrets.VITE_SUPABASE_ANON_KEY }}
      - uses: actions/upload-pages-artifact@v3
        with:
          path: dist
  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - uses: actions/deploy-pages@v4
        id: deployment
```

两个变量在仓库 **Settings → Secrets and variables → Actions** 里配置为 Repository secrets。

## 四、常见问题

**收不到 Vercel 的手机短信验证码**
Vercel 注册必须完成手机号验证，且反复点「重新发送」会被临时锁号 12 小时。不要继续重试，直接改用上面的**方式 C（Netlify Drop）**或**方式 D（GitHub Pages）**，两者都不需要手机验证。

**页面提示「还没有连接数据库」**
环境变量没配或没生效。检查 `.env` 是否存在、变量名是否为 `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`，改完必须重启 `npm run dev`（Vercel 上则需要重新部署）。

**报 `relation "public.todos" does not exist`**
`supabase/schema.sql` 没执行成功。回到 SQL Editor 重新执行，并确认下方结果面板显示无报错。

**数据能读不能写**
RLS 策略没建好。重新执行 `schema.sql`（脚本内含 `drop policy` + `create policy`，可重复执行）。

**免费额度与限制**
Supabase 免费版有行数与存储额度上限，个人使用足够；项目长期无访问会被暂停，登录控制台点 Restore 即可恢复。Vercel 免费版适合个人项目。

## 五、安全提示

按你的要求，本工具**没有设置登录密码**，Supabase 的 anon 密钥是公开在前端代码里的，因此：

- 任何拿到网站地址和 anon key 的人都可以查看和修改你的待办数据；
- 不要把网址发布到公开渠道或群里；
- 如需加密码，可在 Vercel 开启 **Password Protection**（Pro 付费功能），或在 Supabase 中改用带登录的方案。

## 六、常用命令

```bash
npm run dev        # 本地开发
npm run build      # 类型检查 + 生产构建，产物在 dist/
npm run preview    # 本地预览生产构建
npm run typecheck  # 仅类型检查
```
