# 部署项目到GitHub上线

> **Workspace:** d:\Projects\projects\workBeach\workbeach-admin

---

**User**

怎么将这个项目部署到github上并上线可供其他人查看项目运行效果？

**Assistant**

我先看一下项目的关键配置，确认构建产物能否直接静态部署。

Need to check: VITE_PUBLIC_PATH in .env files, router mode (hash vs history), and mock prod config (enableProd). Let me check .env, router index, build/plugins.ts.

配置确认完毕，几个关键点都有利：

- `.env.production` 里 `VITE_ROUTER_HISTORY = "hash"` → GitHub Pages 子路径部署不会 404
- mock 层 `enableProd: true` → 打包后接口请求被客户端拦截，**不需要真实后端**，纯静态托管即可
- 唯一要改的：`VITE_PUBLIC_PATH = /` 需改成 `/仓库名/`

再看下 git 状态。

仓库已在 GitHub 上（`5Iris5/workbeach-admin`，当前 `dev` 分支），所以只需三步：**改 publicPath → 加 Pages 自动部署 workflow → 在 GitHub 设置里开启 Pages**。先确认 mock 在生产构建中的行为。

确认无问题。开始改造：两处文件 + 本地构建验证。

本地跑一次构建，确认产物没问题。

构建成功。确认下产物里的资源路径已带 `/workbeach-admin/` 前缀。

全部就绪，构建验证通过。整体方案是 **GitHub Pages + Actions 自动部署**——因为你的 mock 层是 `enableProd: true`（生产包内置假数据，接口在浏览器端被拦截），所以纯静态托管就能完整运行，不需要任何后端服务器。

## 已完成的改动

1. [.env.production](file:///d:/Projects/projects/workBeach/workbeach-admin/.env.production) — `VITE_PUBLIC_PATH` 改为 `/workbeach-admin/`（Pages 项目站点部署在子路径下，不改会导致白屏）
2. 新增 [deploy.yml](file:///d:/Projects/projects/workBeach/workbeach-admin/.github/workflows/deploy.yml) — 推送到 `main` 或 `dev` 分支时自动：安装 pnpm/Node 22 → `pnpm build` → 发布 `dist` 到 GitHub Pages
3. 本地 `pnpm build` 已验证通过，产物资源路径正确带上了 `/workbeach-admin/` 前缀

## 你还需要做的 3 步

**① 提交并推送这两个文件**

```powershell
git add .env.production .github/workflows/deploy.yml
git commit -m "ci: add GitHub Pages auto deploy"
git push origin dev
```

**② 开启 Pages 服务（只需设置一次）**

打开仓库页面 → **Settings → Pages → Build and deployment → Source 选 “GitHub Actions”**

**③ 等待自动部署完成**

推送后到仓库 **Actions** 标签页看运行进度，约 2~3 分钟跑完后，访问：

```
https://5iris5.github.io/workbeach-admin/
```

其他人打开这个链接即可体验，登录账号 `admin / admin123`。

两点说明：

- 项目是 hash 路由，刷新页面不会 404，无需额外 404.html 处理
- workflow 同时监听 `main` 和 `dev`，推哪个分支就部署哪个分支的代码；如果只想部署 `main`，把 yml 里 `branches: [main, dev]` 改成 `[main]` 即可

---

**User**

这是没部署成功的意思嘛？为什么呢

**Assistant**

是的，这次运行失败了，但问题很小。错误信息是：

> **Branch 'dev' is not allowed to deploy to github-pages due to environment protection rules.**

原因：GitHub Pages 有一个内置的 `github-pages` 环境，默认**只允许仓库的默认分支（通常是 main）部署**。你当前推的是 `dev` 分支，构建（build）成功了，只是最后 deploy 这一步被环境保护规则拒绝了。

两种解决方式，任选其一：

## 方式一：允许 dev 分支部署（推荐，不用改代码）

1. 打开仓库 **Settings → Environments → github-pages**
2. 找到 **Deployment branches and tags** 这一规则，点编辑（铅笔图标）
3. 把 `main` 的限制改为 **All branches**（或保留选择规则并添加 `dev`）
4. 保存后，回到这次失败的运行记录，点右上角 **Re-run jobs** 重新跑即可

## 方式二：只从 main 分支部署

把你本地的 dev 合并到 main 并推送，触发后默认就能通过：

```powershell
git checkout main
git pull origin main
git merge dev
git push origin main
```

同时建议把 [.github/workflows/deploy.yml](file:///d:/Projects/projects/workBeach/workbeach-admin/.github/workflows/deploy.yml) 里的 `branches: [main, dev]` 改成 `[main]`，避免以后推 dev 时再次报错。

完成后访问 `https://5iris5.github.io/workbeach-admin/` 即可看到效果。

---

**User**

现在已经部署成功了，但是这里为什么还没有发布记录？

**Assistant**

部署已经成功了（页面能正常打开和登录）。你看到的这个「版本日志」面板**不是部署记录**，它是 vue-pure-admin 模板自带的一个组件，读取的是 GitHub 仓库的 **Releases（发行版）**——你的仓库还从没创建过 Release，所以显示「暂无发布记录」。

想让它有内容，去仓库创建一个 Release 即可：

1. 打开仓库页面 → 右侧栏 **Releases** → **Create a new release**（或 Tags → releases/new）
2. **Choose a tag** 输入一个标签名，如 `v1.0.0`（首次创建会顺带新建 tag）
3. 标题填如 `v1.0.0 首次发布`，描述随便写点更新说明
4. 点 **Publish release**

发布后刷新你的网站，版本日志面板就会自动显示这条 Release（该组件直接调用 GitHub 的公开 API 拉取，无需改代码）。

另外补充区分一下仓库里三个容易混淆的概念：

| 概念                 | 位置                                  | 作用                                                   |
| -------------------- | ------------------------------------- | ------------------------------------------------------ |
| **Actions 运行记录** | Actions 标签页                        | 每次推送的 CI 构建/部署日志（你之前看失败的就是这里）  |
| **Deployments**      | 仓库主页右侧 Environments/Deployments | Pages 部署历史与环境状态                               |
| **Releases**         | 右侧 Releases                         | 面向用户的版本发布记录，就是「版本日志」面板读取的内容 |

---
