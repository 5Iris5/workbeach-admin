# 多语言重构变更摘要

> 项目：workbeach-admin（pure-admin-thin i18n 分支）
> 日期：2026-12-02

## 一、重构背景

原多语言实现将全部词条放在根目录两个大文件中（`locales/zh-CN.yaml`、`locales/en.yaml`），按模块以顶层 key 嵌套。随着业务增长，单文件组织存在多人协作冲突、页面词条难定位的问题。

本次重构借鉴 `xh_portalwebsite` 项目的「按页面/模块拆词条目录」组织方式，同时**保留原有纯前端切换机制**（不引入后端下发文案），并继续使用 YAML 文件格式。

## 二、变更内容

### 2.1 语言包目录结构

重构前：

```
locales/
├── zh-CN.yaml   # 全部中文词条（buttons/search/panel/menus/status/login 六大模块）
└── en.yaml      # 全部英文词条
```

重构后：

```
locales/
├── zh/
│   ├── layout.yaml   # buttons / search / panel / menus / status 五个布局相关模块合并
│   └── login.yaml    # 登录模块独立成文件
└── en/
    ├── layout.yaml
    └── login.yaml
```

### 2.2 词条加载器（src/plugins/i18n.ts）

| 项目      | 重构前                                 | 重构后                                               |
| --------- | -------------------------------------- | ---------------------------------------------------- |
| glob 扫描 | `locales/*.y(a)?ml`（仅根目录单层）    | `locales/**/*.y(a)?ml`（支持任意层级子目录）         |
| 聚合规则  | 按文件名匹配语言（zh-CN.yaml → zh-CN） | 按语言目录分组（locales/zh/ → zh）                   |
| 合并策略  | 单文件整体展开                         | `deepMerge` 深合并，不同文件同名子对象不互相覆盖     |
| 语言标识  | 代码内硬编码 `"zh-CN"` 再映射为 `zh`   | 语言目录名与 vue-i18n locale 值直接对应（`zh`/`en`） |

**key 路径约定**：`所在目录路径 + YAML 内容顶层 key`，文件名仅作物理组织、不参与 key：

```
locales/zh/login.yaml           中 login: { pureUsername }     → t("login.pureUsername")
locales/zh/layout.yaml          中 buttons: { pureLogin }      → t("buttons.pureLogin")
locales/zh/routes/welcome.yaml  中 welcome: { title }          → t("routes.welcome.title")
```

### 2.3 保留不变的机制

- **纯前端切换**：`useTranslationLang` 修改 `locale.value` 即时全局生效，不请求接口
- **持久化**：localStorage（`responsiveStorageNameSpace()` 命名空间），默认 `zh`，fallback `en`
- **Element Plus 词条合并**：项目词条与组件库语言包（zhLocale/enLocale）构建时合并
- **`transformI18n` 容错**：兼容动态路由返回的 `{zh, en}` 对象；key 不存在时原样返回
- **`$t` 恒等函数**：继续配合 i18n Ally 插件提供智能提示

## 三、关键设计决策

### 文件名不参与 key 的原因

初版采用「文件名即 key」规则时，layout.yaml 内的 `buttons:` 命名空间会被聚合为 `layout.buttons.*`，导致全项目现有的 `$t("buttons.xxx")`、`t("menus.xxx")` 等调用全部失效。

调整为「目录 + 内容顶层 key」规则后：

- layout.yaml 的五个模块顶层命名空间原样保留，**所有存量词条 key 零变更**
- login.yaml 内容包一层 `login:` 前缀即可维持 `login.*` key
- 未来按页面拆词条时，在 yaml 内容里写页面自己的命名空间即可

## 四、验证结果

| 验证项                            | 结果                                                                                                                  |
| --------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| key 树完整性                      | zh/en 各 85 个 key，与原单文件结构逐 key 完全一致（buttons 19 / search 6 / panel 34 / menus 11 / status 7 / login 8） |
| 中英 key 对齐                     | 两语言 key 集合完全相同                                                                                               |
| `pnpm typecheck`（tsc + vue-tsc） | 通过                                                                                                                  |
| `vite build` 生产构建             | 通过，产物抽查关键词条（中英文）均正确打包                                                                            |

## 五、后续使用指南

**新增页面词条**：在 `locales/zh/` 与 `locales/en/` 下同步新建同名 YAML（可放子目录分组），内容顶层写命名空间：

```yaml
# locales/zh/routes/welcome.yaml
welcome:
  title: 首页
  desc: 欢迎使用
```

```yaml
# locales/en/routes/welcome.yaml
welcome:
  title: Home
  desc: Welcome
```

组件中直接 `t("routes.welcome.title")` 使用，无需改动任何加载代码。

**注意事项**：

1. 中英目录下的文件结构必须保持同步，避免单语言漏翻
2. 同一目录下不同文件的顶层命名空间不建议重复（会深合并）
3. 动态路由 meta.title 仍支持 `{zh: "", en: ""}` 对象格式，不受本次重构影响
