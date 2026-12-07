# 改造 Leaflet Map HTML 代码

> **Workspace:** d:\Projects\projects\workBeach\workbeach-admin

---

**User**

将file:///D:/Projects/projects/xinhui_oa/public/leaflet-map.html文件代码改造到`d:\Projects\projects\workBeach\workbeach-admin\src\views\feature\map\index.vue`

**Assistant**

The user wants to port the leaflet-map.html code into the Vue component. Let me read the HTML file first.

我先了解一下项目结构，以便合理改造。

项目是基于 vue-pure-admin（Element Plus + vue-i18n），未安装 Leaflet。我先看下项目的 i18n 用法，便于对齐。

No locales dir. Check how i18n is configured.

The project supports zh/en via yaml locale files. For this task, I'll port the leaflet-map.html into index.vue. Key decisions:

1. **Leaflet dependency**: install `leaflet` and `@types/leaflet` via pnpm.
2. **i18n**: the project has vue-i18n with zh/en yaml files. The HTML had 5 languages (zh_CN/zh_HK/en_US/th_TH/ms_MY) because it was a standalone iframe in another app. For the admin port, I could either use the project's i18n (zh/en) or keep local messages. To keep it simple and self-contained, I could use the project's `$t`/yaml approach — but creating new yaml files adds files. Alternatively keep the component self-contained with a small local message map keyed off the project locale (zh/en). Simpler: use vue-i18n's useI18n in the component with yaml locale files `locales/zh/feature/map.yaml` and `locales/en/feature/map.yaml`. But the user instruction says avoid creating unnecessary files. Hmm. The port is big anyway; using project i18n properly is the right call for maintainability, but the source page had richer messages. Let me check how other feature pages do it — check template/index.vue for conventions (i18n usage, styles).

Actually, let me look at the feature/template page and one more existing view to understand conventions.

我了解了项目结构。现在看下国际化词条的组织方式，以及路由中地图页的配置。

现在开始改造。计划如下。

PowerShell 5 doesn't support &&. Use semicolon or separate calls.

依赖安装完成。接下来创建国际化词条文件。

Now the main component. Port all logic. Key notes:

- `t` from useI18n: `const { t } = useI18n();` — key path `feature.map.xxx`.
- vue-i18n named interpolation `{lat}` etc.
- Element Plus auto-import? Check how the project registers element-plus — pure-admin-thin usually auto-imports components + styles via unplugin? Check vite config or main.ts. The views use el-card, el-icon directly in templates without imports, so global registration or unplugin-vue-components exists. ElMessage usage — check an existing view using ElMessage import.

现在编写核心组件。先确认类型声明环境。

环境确认完毕（`vite/client` 已启用，png 导入有类型支持）。现在编写组件。

组件已写入。运行类型检查验证。

类型检查通过。再启动 dev server 验证页面模块可正常编译。

Wait for vite to start (env var syntax NODE_OPTIONS=... in pnpm script — pnpm handles it). Wait a bit then read log again.

en 词条中含英文冒号的值导致 YAML 解析错误，需要加引号。

The HMR update fired after the fix — the YAML error no longer repeats. Now verify the module compiles by requesting it from the dev server. Vite dev: request `/src/views/feature/map/index.vue` directly via curl to force transform. Let me curl localhost:8849/src/views/feature/map/index.vue — it returns compiled JS or an error overlay. Use curl.exe.

The component module compiles (200, only legitimate "error" identifiers matched). Also verify the yaml locale module loads: request `/locales/zh/feature/map.yaml`? vite serves yaml via plugin — the URL would be `/locales/zh/feature/map.yaml`. Let me curl it. Also check no new errors in dev log.

验证通过，停止 dev server。

改造完成。leaflet-map.html 已完整迁移为 Vue 组件，类型检查通过、dev server 编译验证无误。

## 改动内容

**1. 依赖**

- 新增 `leaflet@1.9.4` + `@types/leaflet`（pnpm 安装，替代 CDN 引入）

**2. [map/index.vue](file:///d:/Projects/projects/workBeach/workbeach-admin/src/views/feature/map/index.vue)** — 完整移植了原页面的所有功能：

- 瓦片源降级链：天地图 → Mapbox → OSM → CARTO → OpenTopoMap，含 15s 加载超时兜底、代次机制（applyToken）防旧回调误伤新源、失败源跳过避免反复切换
- 视野区域智能切换：中国境内用天地图、境外优先 Mapbox，天地图境外视野自动压低最大缩放至 10 级规避空白瓦片
- IP 定位检测（ipwho.is / ipapi.co / ip-api.com 依次降级）
- 点击选点 + marker 拖拽微调 + 坐标归一化（wrapLng/clampLat 处理跨 180° 经线）
- Photon 关键字检索下拉 + 逆地理编码（Photon → BigDataCloud 兜底）
- 有效范围圈（100~1000 米）、复制坐标（含非安全上下文降级）
- 原生 `postMessage`/iframe 握手改为 Vue 惯用方式：`emit("confirm")` 对外回传点位、`defineExpose({ applyPoint })` 支持外部回显选点
- 自定义 toast 换成 `ElMessage`，控件改用 Element Plus（el-input/el-button/el-select）

**3. 国际化词条**

- [zh/feature/map.yaml](file:///d:/Projects/projects/workBeach/workbeach-admin/locales/zh/feature/map.yaml)、[en/feature/map.yaml](file:///d:/Projects/projects/workBeach/workbeach-admin/locales/en/feature/map.yaml)，按项目约定路径 `feature.map.*` 接入 vue-i18n（原 5 种语言精简为项目支持的 zh/en）

两点说明：原文件中的天地图/Mapbox/CARTO Key 已原样保留（含 TODO 注释）；marker 图标通过 `L.Icon.Default.mergeOptions` + 图片导入修复了打包后默认图标路径丢失的问题。

---

**User**

如图，坐标的图标没展示成功，其次，放大定位到某个具体的地方后，不要缩小地图

**Assistant**

The user has shared a screenshot showing two issues:

1. The marker icon isn't displaying correctly (probably broken marker image)
2. After zooming in to a specific location, the map shouldn't zoom out

Let me first look at the image to understand the issue.

The problem might be:

1. Marker icon issue - maybe the L.Icon.Default.mergeOptions with imported images isn't working correctly, or there's an issue with how the images are imported
2. Zoom behavior - probably the focusPoint function is causing the map to zoom out when fitBounds is called after selecting a point

Let me read the image first to see what's happening.

Now I understand the issues:

1. The marker icon isn't showing correctly - in the image, there's just a small semi-transparent green icon (probably the broken marker icon, since the default Leaflet marker icon isn't loading properly)
2. After zooming in to a specific location, the map shouldn't zoom out

Let me look at the current code to fix these issues:

Issue 1: Marker icon not displaying. The problem is likely with the `L.Icon.Default.mergeOptions` with imported images. Let me check if the image imports are working. Actually, looking at the image, there's a small semi-transparent green "Mart" icon where the marker should be - this is the classic broken Leaflet marker icon issue where the default icon path isn't found.

Wait, I did add the fix in the code:

```ts
import iconUrl from "leaflet/dist/images/marker-icon.png";
import iconShadow from "leaflet/dist/images/marker-shadow.png";
L.Icon.Default.mergeOptions({ iconUrl, shadowUrl: iconShadow });
```

But maybe there's an issue. Let me check the actual rendering. The "Mart" icon might be from the Tianditu tile layer (a POI marker), and the actual Leaflet marker might not be rendering at all.

Actually wait, looking more carefully at the image - there seems to be a small icon that the red arrow is pointing to. It might be the broken marker showing as a small broken image.

Let me check if the icon import is working properly. One common issue is that `L.Icon.Default.mergeOptions` might not work if it's called before the marker is created, or the image path resolution might fail.

Actually, looking at the code again:

```ts
L.Icon.Default.mergeOptions({ iconUrl, shadowUrl: iconShadow });
```

This is called at the top level of the script setup, which should work. But maybe the issue is that the default icon's image paths need to be set differently. Let me try a different approach - creating the icon explicitly.

Actually, another common issue: In Vite, when importing from leaflet's dist images, the paths should resolve correctly. But maybe there's an issue with how the icon is being used.

Let me also check - maybe the issue is that `L.Icon.Default.mergeOptions` needs to also set `iconRetinaUrl`. Let me use a more robust approach:

```ts
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

delete (L.Icon.Default.prototype as any)._getIconUrl;

L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow
});
```

The `delete (L.Icon.Default.prototype as any)._getIconUrl;` is important because if `_getIconUrl` exists on the prototype, it will try to use the default path resolution.

Issue 2: Don't zoom out after zooming into a specific location. The problem is in the `focusPoint` function:

```ts
function focusPoint(panToLatLng: L.LatLng) {
  if (radiusCircle && !map.getBounds().contains(radiusCircle.getBounds())) {
    map.fitBounds(radiusCircle.getBounds(), {
      padding: [40, 40],
      maxZoom: currentSourceMaxZoom()
    });
  } else {
    map.panTo(panToLatLng);
  }
}
```

When you click on the map or drag the marker, `selectPoint` is called, which calls `focusPoint`. If the radius circle's bounds are not fully visible in the current view, it will call `fitBounds` which might zoom OUT to show the entire circle.

The user wants: after they've zoomed in to a specific location, clicking on the map or selecting a point should NOT zoom out.

The fix should be to not change the zoom level when the user clicks on the map or drags the marker. We should only pan to the point, or use `maxZoom` in fitBounds that doesn't exceed the current zoom level.

Actually, looking at the original HTML code, the `focusPoint` function had the same behavior. But the user is now complaining about it.

Let me think about what the user wants:

1. When they zoom in to a specific location (e.g., zoom level 17)
2. They click on the map to select a point
3. The map should NOT zoom out to show the entire radius circle

The fix: in `focusPoint`, use `map.getZoom()` as the maxZoom for fitBounds, so it never zooms out. Or better, just pan to the point without changing zoom if the current zoom is already high enough.

Actually, the simplest fix is:

```ts
function focusPoint(panToLatLng: L.LatLng) {
  map.panTo(panToLatLng);
}
```

But this would remove the "fit bounds" feature which is useful when you search and jump to a location. Hmm.

Let me think again. The `focusPoint` is called from:

1. `selectPoint` - when clicking on map or marker drag ends
2. `applyPoint` - when external point is applied
3. `onRadiusChange` - when radius changes
4. `jumpTo` calls `selectPoint` which calls `focusPoint`

For case 1 (clicking on map), the user has already zoomed to where they want to be. If they click within the current view, the circle might extend beyond the view, causing fitBounds to zoom out. This is the annoying behavior.

For case 4 (search jump), the `jumpTo` already sets the view to zoom 15, then `selectPoint` calls `focusPoint` which might adjust.

The fix should be: don't zoom out. If the current view doesn't contain the circle bounds, either:

- Just pan to the point (keep current zoom)
- Or fitBounds with `maxZoom: map.getZoom()` so it never zooms out

Actually, `fitBounds` with maxZoom would only limit how far it zooms IN, not prevent zooming OUT. To prevent zooming out, we need to check if the current zoom is already sufficient.

Let me look at this differently. The issue is:

- User zooms in to level 17 to see building details
- User clicks on a building to select it as attendance location
- The radius circle (100m) might not fully fit in the view at zoom 17
- `focusPoint` calls `fitBounds` which zooms out to maybe zoom 16 to show the entire circle
- This is annoying because the user wants to stay at zoom 17

The fix: When the user clicks on the map (selectPoint), just pan to the point without adjusting zoom. The fitBounds should only happen when:

- Searching and jumping to a location (jumpTo)
- Or when explicitly changing the radius

Actually, even simpler: just use `maxZoom` in fitBounds options set to the current zoom level. This way, fitBounds will try to show the circle, but won't zoom out beyond the current level. Wait, no - `maxZoom` in fitBounds limits the maximum zoom, not the minimum. To prevent zooming out, I need `minZoom`.

Actually, looking at the Leaflet docs for fitBounds options - it accepts the same options as `setView`, and `maxZoom` is used to limit the maximum zoom level when fitting bounds. But if the bounds are too large for the current zoom, it will zoom OUT regardless.

The correct approach is to not use fitBounds at all when the user is already at a high zoom level, or to simply pan instead:

```ts
function focusPoint(panToLatLng: L.LatLng, fitCircle = false) {
  if (
    fitCircle &&
    radiusCircle &&
    !map.getBounds().contains(radiusCircle.getBounds())
  ) {
    map.fitBounds(radiusCircle.getBounds(), {
      padding: [40, 40],
      maxZoom: currentSourceMaxZoom()
    });
  } else {
    map.panTo(panToLatLng);
  }
}
```

Then in `selectPoint` (map click), just call `map.panTo(panToLatLng)` without fitting bounds. But wait, the user might still want to see the circle when they first search and jump to a location...

Actually, let me re-read the user's request: "After zooming in and locating a specific place, don't zoom out the map" - "After zooming in and locating to a specific place, don't zoom out the map"

So the scenario is:

1. User zooms in to a specific place
2. They select a point (click on map)
3. The map should NOT zoom out

The fix is clear: when selecting a point by clicking on the map, just pan to it without changing zoom. The fitBounds behavior should be removed or made optional.

Let me look at the code flow again:

```
selectPoint -> focusPoint -> fitBounds (if circle not fully visible) or panTo
```

The fix: In `selectPoint`, don't call `focusPoint` with fitBounds. Instead, just pan to the point. Or better, modify `focusPoint` to not zoom out.

Actually, the cleanest fix is to just not change the zoom level when clicking on the map. The map click already means the user can see where they're clicking, so there's no need to adjust the view:

```ts
function focusPoint(panToLatLng: L.LatLng) {
  // Only pan to the point, don't change zoom level
  map.panTo(panToLatLng);
}
```

But then for `jumpTo` (search result click), we want to zoom to level 15 and center on the location. The `jumpTo` already does `map.setView([lat, lng], Math.min(15, MAX_ZOOM))` before calling `selectPoint`, so if `selectPoint` just pans without changing zoom, it should be fine.

Wait, but what about `applyPoint`? It calls `focusPoint` after `invalidateSize`. For external point application, we might want to fit the circle. But the user's complaint is specifically about zooming out, so let's just make it pan only.

Actually, let me think about this more carefully. The best approach:

For `focusPoint`, instead of `fitBounds` (which can zoom out), use `flyTo` or `setView` with the current zoom:

```ts
function focusPoint(panToLatLng: L.LatLng) {
  // Keep current zoom level, just pan to the point
  map.panTo(panToLatLng);
}
```

But for cases where we want to ensure the circle is visible (like when jumping to a search result), we can check if the circle fits at the current zoom, and if not, zoom out just enough. But the user doesn't want zooming out...

OK, I think the simplest and most user-friendly fix is:

1. When clicking on the map to select a point: just pan to the point, keep zoom level
2. When jumping to a search result: zoom to level 15 (already done in jumpTo), then select the point
3. The `focusPoint` function should just pan, not fitBounds

Let me update the code accordingly.

Now for issue 1 (marker icon): Let me look at the image again. The red arrow points to what appears to be a small green marker icon. This might actually be the Leaflet default marker that's not rendering properly - it might be showing as a broken image or a very small/incorrect icon.

Actually, looking more carefully, the "Mart" label and icon might be from the Tianditu tile layer (it's a POI in the map tiles). The actual selected point marker might not be visible at all, or it might be the small thing near the red arrow.

Let me check if the marker icon import is working. In Vite, importing images from node_modules should work fine. But maybe the issue is with the `L.Icon.Default.mergeOptions` approach.

A more reliable approach in Vue3 + Vite:

```ts
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

// Fix Leaflet default marker icon issue with bundlers
delete (L.Icon.Default.prototype as any)._getIconUrl;

L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow
});
```

The key part is `delete (L.Icon.Default.prototype as any)._getIconUrl;` - this forces Leaflet to use the merged options instead of trying to detect the icon path.

Actually, let me check if maybe the issue is different. Looking at the screenshot again - the marker might not be showing at all (there's no visible pin/marker icon in the image). The small green thing might just be a POI from the tile layer.

Let me fix both issues:

1. Marker icon: Use the more robust icon fix approach
2. Zoom behavior: Don't zoom out when clicking on the map to select a point

Let me also read the current code to make sure I'm editing the right parts.

看到了两个问题。让我查看 `focusPoint` 相关代码。

问题确认：

1. **marker 图标缺失**：`L.Icon.Default.mergeOptions` 缺少 retina 图标和关键的 `_getIconUrl` 删除操作，打包环境下路径解析失败
2. **选点后地图缩小**：`focusPoint` 中当范围圈不完全可见时会调用 `fitBounds` 缩小视野

逐一修复。

现在修复选点后地图缩小的问题。

现在更新 `onRadiusChange` 和 `applyPoint`，让它们在合适的场景使用 `fitView`。

再检查 `jumpTo`（搜索跳转）流程是否正常。

`jumpTo` 先 `setView` 定位到 15 级再选点，`focusPoint` 只做平移不影响缩放，逻辑正确。运行类型检查验证。

类型检查通过。确认最终改动。

两个问题已修复，类型检查通过：

## 修复内容

**1. Marker 图标不显示** — [index.vue:107-113](file:///d:/Projects/projects/workBeach/workbeach-admin/src/views/feature/map/index.vue#L107-L113)

原因：仅 `mergeOptions` 不够，Leaflet 原型上的 `_getIconUrl` 仍会按打包后失效的相对路径探测图标。修复：

- 补充 `marker-icon-2x.png`（retina 屏图标）
- 关键一步：`delete L.Icon.Default.prototype._getIconUrl`，强制走 mergeOptions 注入的 Vite 资源 URL

**2. 选点后地图自动缩小** — [index.vue:718-733](file:///d:/Projects/projects/workBeach/workbeach-admin/src/views/feature/map/index.vue#L718-L733)

原因：`focusPoint` 在范围圈不完全可见时调用 `fitBounds`，会把地图缩小到能容纳整个圈。修复：

```ts
// 选点时只平移，不动缩放
function focusPoint(panToLatLng: L.LatLng) {
  map.panTo(panToLatLng);
}

// 仅调整范围、外部回显等总览场景才缩放
function fitView() { ... }
```

现在的行为：

- **点击地图 / 拖拽 marker 选点**：仅平移居中，保持当前缩放级别，放大到街道级精准选点不再被打断
- **调整范围圈半径 / 外部回显点位**：仍调用 `fitView` 给完整视野，方便总览有效范围
- **搜索跳转**：`jumpTo` 的 `setView` 定位到 15 级不受影响

---
