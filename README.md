# workbeach-admin

工作台后台管理系统，基于 [vue-pure-admin](https://github.com/pure-admin/vue-pure-admin) 精简版（国际化版本）改造而来，保留其主体架构与工程化能力，按实际业务需求做了裁剪和定制。

## 技术栈

- Vue 3.5 + TypeScript + Vite 7
- Element Plus + Tailwind CSS 4
- Pinia + Vue Router 4
- vue-i18n（中英双语）
- Mock 数据：vite-plugin-fake-server（开发/生产均启用，无需真实后端即可完整运行）

## 已实现功能

- **登录认证**：账号密码登录，accessToken / refreshToken 双令牌机制（refreshToken 轮换式刷新）
- **动态路由 + RBAC 权限**：菜单与路由由 `GET /get-async-routes` 按登录用户权限动态下发；权限粒度到按钮级（permissions 标识）
- **系统管理**：
  - 用户管理：用户 CRUD、分配角色
  - 角色管理：角色 CRUD、权限配置（菜单树 + 按钮权限）
  - 菜单管理：目录/菜单/按钮三级菜单 CRUD，支持在线调整菜单树
- **国际化（i18n）**：中英文全覆盖，包括登录页、欢迎页、系统管理三个页面、错误页（403/404/500）以及动态菜单标题；运行时切换语言即时生效
- **欢迎页（首页）**：日期、名言、说明等模块的本地化展示

## 在线预览

在线预览地址：[https://5iris5.github.io/workbeach-admin/#/login](https://5iris5.github.io/workbeach-admin/#/login)

## 快速开始

```bash
# 安装依赖（要求 pnpm >= 9，Node ^20.19.0 || >=22.13.0）
pnpm install

# 启动开发服务（默认端口 8848，被占用时自动顺延）
pnpm dev
```

- 默认账号：`admin`
- 默认密码：`admin123`

- 游客账号：`guest`
- 游客密码：`guest123`

## 常用脚本

| 命令                 | 说明                                   |
| -------------------- | -------------------------------------- |
| `pnpm dev`           | 启动开发服务                           |
| `pnpm build`         | 生产环境构建（输出到 `dist`）          |
| `pnpm build:staging` | 预发布环境构建                         |
| `pnpm preview`       | 本地预览构建产物                       |
| `pnpm preview:build` | 构建并预览                             |
| `pnpm typecheck`     | TypeScript 类型检查（tsc + vue-tsc）   |
| `pnpm lint`          | ESLint + Prettier + Stylelint 一键修复 |

## Mock 数据说明

当前方案为纯前端 Mock，不依赖任何真实后端服务：

- Mock 覆盖 `POST /login`、`POST /refresh-token`、`GET /get-async-routes`，以及 `sysUser` / `sysRole` / `sysMenu` 全套 CRUD 接口
- 菜单树、角色、用户等种子数据硬编码在 [mock/db.ts](./mock/db.ts) 中（内存单例），重启 dev server 后恢复种子数据
- 修改种子数据后如需立即生效，可调用 `POST /mock/reset` 重置并重新登录，或直接重启 dev server

## 目录结构（关键部分）

```
├── mock                  # Mock 接口与种子数据（登录、动态路由、RBAC CRUD）
├── locales
│   ├── zh                # 中文词条（yaml）
│   └── en                # 英文词条（yaml）
├── src
│   ├── views
│   │   ├── welcome       # 首页
│   │   ├── login         # 登录页
│   │   ├── system        # 系统管理（用户 / 角色 / 菜单）
│   │   ├── feature       # 演示页（模板 / 地图）
│   │   └── error         # 错误页（403 / 404 / 500）
│   ├── api               # 接口封装
│   ├── router            # 路由（静态 + 动态）
│   ├── store             # Pinia 状态
│   └── utils
│       └── http          # axios 封装（读 VITE_API_BASE_URL，默认 /api）
└── build                 # Vite 构建配置（plugins 等）
```

## 国际化约定

- 词条按 `locales/{语言}/` 目录以 yaml 维护，key 由 yaml 内容的顶层命名空间决定，目录与文件名不参与 key
- 组件内使用 `const { t } = useI18n()`，模板与 script 中均以 `t("key")` 取词，支持 `{name}` 插值
- 动态菜单的 `meta.title` 存 i18n key（如 `menus.pureSystemUser`），经 `transformI18n` 自动翻译；非 key 的自定义菜单名原样显示
- 新增页面词条时，中英两个语言目录需同步维护

## 参考文档

- [vue-pure-admin 文档](https://pure-admin.cn/)
- [@pureadmin/utils 文档](https://pure-admin-utils.netlify.app)

## 许可证

[MIT © 2020-present, pure-admin](./LICENSE)
