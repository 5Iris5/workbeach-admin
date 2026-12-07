<template>
  <div class="map-page">
    <!-- 地图展示（免费瓦片：OpenStreetMap），检索与范围控件悬浮在左上角 -->
    <div class="map-wrap">
      <div ref="mapRef" class="leaflet-map" />
      <!-- 关键字检索（免费：Photon，基于 OpenStreetMap 数据）+ 有效范围选择 -->
      <div class="map-controls">
        <div class="search-box">
          <el-input
            v-model="keyword"
            class="search-input"
            :placeholder="t('feature.map.searchPlaceholder')"
            clearable
            @keyup.enter="doSearch"
          />
          <el-button type="primary" :loading="searching" @click="doSearch">
            {{ t("feature.map.search") }}
          </el-button>
          <div v-if="showResults" class="search-results">
            <div v-if="!searchResults.length" class="item">
              {{ t("feature.map.noResult") }}
            </div>
            <div
              v-for="(item, i) in searchResults"
              :key="i"
              class="item"
              @click="jumpTo(item)"
            >
              <div class="name">{{ i + 1 }}. {{ item.name }}</div>
              <div class="addr">
                {{ item.addr }}　[{{ item.lng.toFixed(4) }},
                {{ item.lat.toFixed(4) }}]
              </div>
            </div>
          </div>
        </div>
        <!-- 有效范围：以选点为圆心画圈，对应打卡点的 radius（米） -->
        <el-select
          v-model="radius"
          class="radius-select"
          @change="onRadiusChange"
        >
          <el-option
            v-for="r in radiusOptions"
            :key="r"
            :label="`${r} ${t('feature.map.meter')}`"
            :value="r"
          />
        </el-select>
      </div>
    </div>

    <!-- 选点信息 -->
    <div class="info-panel">
      <span>
        <span class="label">{{ t("feature.map.lng") }}</span>
        <span class="value">{{ lngText }}</span>
      </span>
      <span>
        <span class="label">{{ t("feature.map.lat") }}</span>
        <span class="value">{{ latText }}</span>
      </span>
      <!-- 实时显示当前生效瓦片源：排查"国内为什么不是天地图"时先看它，再看控制台的降级 warn -->
      <span>
        <span class="label">{{ t("feature.map.tileSource") }}</span>
        <span class="value">{{ tileSourceText }}</span>
      </span>
      <span class="addr-box">
        <span class="label">{{ t("feature.map.address") }}</span>
        <span class="addr-value">{{ addressText }}</span>
      </span>
      <el-button plain size="small" @click="copyCoordinate">
        {{ t("feature.map.copyCoordinate") }}
      </el-button>
      <el-button type="primary" size="small" @click="confirmPoint">
        {{ t("feature.map.confirmSelect") }}
      </el-button>
    </div>
  </div>
</template>

<script setup lang="ts" name="FeatureMap">
import { onBeforeUnmount, onMounted, ref } from "vue";
import { ElMessage } from "element-plus";
import { useI18n } from "vue-i18n";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
// 修正打包后 Leaflet 默认 marker 图标路径丢失的问题
import iconUrl2x from "leaflet/dist/images/marker-icon-2x.png";
import iconUrl from "leaflet/dist/images/marker-icon.png";
import iconShadow from "leaflet/dist/images/marker-shadow.png";

const emit = defineEmits<{
  confirm: [
    payload: {
      lat: number;
      lng: number;
      address: string;
      radius: number;
      name: string;
    }
  ];
}>();

const { t } = useI18n();

// 删除原型上的 _getIconUrl，强制走 mergeOptions 的图标配置（否则 Leaflet 仍按打包后失效的相对路径探测）
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: iconUrl2x,
  iconUrl,
  shadowUrl: iconShadow
});

// ==================== 模板状态 ====================
const mapRef = ref<HTMLDivElement>();
const keyword = ref("");
const searching = ref(false);
const showResults = ref(false);
const radius = ref(300);
const lngText = ref("-");
const latText = ref("-");
const tileSourceText = ref("-");
const addressText = ref(t("feature.map.addressPlaceholder"));

interface SearchResult {
  name: string;
  addr: string;
  lat: number;
  lng: number;
}
const searchResults = ref<SearchResult[]>([]);

const radiusOptions = Array.from({ length: 10 }, (_, i) => (i + 1) * 100);

// ★ 地图默认最大缩放级别（数值越小越不能继续放大），可按需调整：17 约为街道级，19 为建筑级；
//   单个瓦片源可在 tileSources 里用 maxZoom 字段覆盖该默认值（如 Mapbox 限到 19）
const MAX_ZOOM = 18;

// ==================== 瓦片源降级链 ====================
// ★ 天地图 Key 申请：https://console.tianditu.gov.cn/api/key（免费，选"浏览器端"类型）
//   国内网络下唯一真正快的合规瓦片源（境内服务器），不填则自动回退到后面的海外源
const TIANDITU_TK = "4b5bba64daed63760280fd96e9279ef3"; // TODO: 填入天地图 Key
const CARTO_API_KEY = "cb1_2piz_1_2bf002b88340c426c95bc85d"; // TODO: 填入申请的 CARTO API Key
// ★ Mapbox token 申请：https://account.mapbox.com/access-tokens/（免费档约 5 万次地图加载/月）
//   IP 在境内且视野在境外时用它：api.mapbox.com 国内可达、全球数据完整到 18+ 级，替代天地图的境外空白瓦片
//   ⚠ 前端按官方建议使用 pk. 开头的 public token（只读 scopes），且不要提交到公开仓库
const MAPBOX_TOKEN =
  "pk.eyJ1IjoibmV3YnJpbGxpYW5jZSIsImEiOiJjbXRzOTI5MnIwMDdxMnpvbHc5YjI5M2Y3In0.Czp-vVqcNxYUPceq0TwdlQ";

interface TileSource {
  name: string;
  url: string;
  overlay?: string;
  subdomains?: string[];
  attribution: string;
  requireKey?: () => boolean;
  maxZoom?: number;
  isCarto?: boolean;
}

// 中国大致经纬度范围（仅用于判断视野是否优先用天地图，非精确国境线）
const CHINA_BOUNDS = L.latLngBounds([18, 73], [54, 136]);
const isInChina = (latlng: L.LatLng) => CHINA_BOUNDS.contains(latlng);

// 瓦片源列表：视野在中国境内时首选天地图（国内快），加载失败或超时自动降级到下一个。
// IP 在境内且视野在境外时走 Mapbox（需 token）；IP 在境外时海外视野走 OSM/CARTO/OpenTopo 链。
const tileSources: TileSource[] = [
  {
    name: "tianditu",
    // 天地图矢量底图，需叠加中文注记层（overlay）
    url:
      "https://t{s}.tianditu.gov.cn/DataServer?T=vec_w&x={x}&y={y}&l={z}&tk=" +
      TIANDITU_TK,
    overlay:
      "https://t{s}.tianditu.gov.cn/DataServer?T=cva_w&x={x}&y={y}&l={z}&tk=" +
      TIANDITU_TK,
    subdomains: ["0", "1", "2", "3", "4", "5", "6", "7"],
    attribution: '&copy; <a href="https://www.tianditu.gov.cn/">天地图</a>',
    requireKey: () => !!TIANDITU_TK
  },
  {
    name: "mapbox",
    // IP 在境内 + 视野在境外时的专用源：国内可达且全球数据完整，规避天地图境外高缩放的空白瓦片
    url:
      "https://api.mapbox.com/styles/v1/mapbox/streets-v12/tiles/{z}/{x}/{y}{r}?access_token=" +
      MAPBOX_TOKEN,
    attribution:
      '&copy; <a href="https://www.mapbox.com/about/maps/">Mapbox</a> &copy; <a href="http://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    requireKey: () => !!MAPBOX_TOKEN,
    // streets-v12 栅格瓦片最高可放到 22 级，此处限到 19：20+ 在偏远区域常无数据（空白/404）且瓦片请求量成倍上涨
    maxZoom: 19
  },
  {
    name: "osm",
    url: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
    attribution:
      '&copy; <a href="http://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
  },
  {
    name: "carto",
    // 备用：CARTO 免费瓦片（海外生产环境优选，需免费 API Key，参数名必须是 key）
    url:
      "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png" +
      (CARTO_API_KEY ? "?key=" + CARTO_API_KEY : ""),
    attribution:
      '&copy; OpenStreetMap contributors &copy; <a href="https://carto.com/">CARTO</a>',
    isCarto: true
  },
  {
    name: "opentopo",
    // 再备用：OpenTopoMap 地形图（无 Key，但风格偏地形图）
    url: "https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png",
    attribution:
      '&copy; OpenStreetMap contributors, SRTM | &copy; <a href="https://opentopomap.org">OpenTopoMap</a>'
  }
];

// 15 秒内没有任何瓦片加载成功视为该源不可用，主动降级（海外源在国内常是慢而不报错，必须超时兜底）
const LOAD_TIMEOUT_MS = 15000;

// 天地图境外数据实际可用的最高级别：超过后境外区域返回 HTTP 200 空白瓦片（不触发 tileerror、load 正常触发，
// 降级链感知不到）。故一旦 IP 境内的境外视野落到天地图上（Mapbox 不可用时的兜底），就把地图最大缩放压到该级别从根上避免空白
const TIANDITU_OVERSEAS_MAX_ZOOM = 10;

// ==================== 地图内部状态（非响应式） ====================
let map: L.Map;
let tileLayer: L.TileLayer | null = null;
let overlayLayer: L.TileLayer | null = null;
let marker: L.Marker | null = null;
let radiusCircle: L.Circle | null = null;
let circleCenter: L.LatLng | null = null; // 圈心存原始坐标，保证与 marker 在同一份世界副本上视觉同心
let switching = false;
let tileLoadTimer: ReturnType<typeof setTimeout> | null = null;
// 瓦片源应用代次：每次 applyTileSource 自增，旧一轮的 tileerror/超时回调凭它失效，防止上一轮降级链的遗留回调把新源打断
let applyToken = 0;
let activeIndex = 0; // 当前生效的瓦片源下标
let tiandituRegionSkipped = false; // 天地图是否因"视野不在境内"被跳过（用于回境后切回）
const failedSources = new Set<string>(); // 本会话真正触发过降级的源名：降级与区域重评都跳过它们，避免 A→B→A 来回切
// IP 是否为中国大陆：null=未判定 true=是 false=否；为 true 时境内用天地图、境外优先 Mapbox
let ipIsChina: boolean | null = null;

let selectedLatLng: L.LatLng | null = null; // 始终保存归一化后的合法坐标（展示、复制、提交后端都用它）
let selectedAddress = ""; // 最近一次逆解析/外部回填的地址文本

// 当前生效源允许的最大缩放：源未声明 maxZoom 时用全局默认值
function currentSourceMaxZoom() {
  const src = tileSources[activeIndex];
  return (src && src.maxZoom) || MAX_ZOOM;
}

// IP 在中国大陆且视野在境外且当前源是天地图 → 最大缩放压到天地图境外上限（规避空白瓦片）
function applyMaxZoomLimit() {
  const onTianditu = tileSources[activeIndex]?.name === "tianditu";
  const limited =
    ipIsChina === true && onTianditu && !isInChina(map.getCenter());
  map.setMaxZoom(limited ? TIANDITU_OVERSEAS_MAX_ZOOM : currentSourceMaxZoom());
}

// Mapbox 本会话是否加载失败过：失败过则"IP 境内 + 境外视野"退回天地图，不再反复重试闪屏
const mapboxFailed = () => failedSources.has("mapbox");

// IP 在境内 + 视野在境外且天地图是当前唯一可用海外源时，才容忍天地图当海外源
const chinaIpStuckOnTianditu = () =>
  ipIsChina === true && (!MAPBOX_TOKEN || mapboxFailed());

// IP 在境内时按视野区域应使用的源：境内→天地图，境外→优先 Mapbox（无 token 或 Mapbox 已失败时退回天地图）
function wantedSourceForChinaIp() {
  return isInChina(map.getCenter()) || !MAPBOX_TOKEN || mapboxFailed()
    ? "tianditu"
    : "mapbox";
}

// 降级目标下标：
// ① "IP 境内 + 境外视野"下 Mapbox 加载不出来 → 直接回天地图（applyMaxZoomLimit 会把上限压到境外可用级别），
//    不走 OSM/CARTO 海外链（国内网络要连等几轮 15 秒超时、全程白屏）；
// ② 其余场景按数组顺序往后；两种情况都跳过已失败过的源，避免循环切换
function fallbackIndex(index: number, src: TileSource) {
  const rest = tileSources.map((_, i) => i).filter(i => i > index);
  const order =
    src.name === "mapbox" && ipIsChina === true ? [0, ...rest] : rest;
  const next = order.find(i => !failedSources.has(tileSources[i].name));
  // 返回越界下标：applyTileSource 会给出"所有瓦片源均不可用"提示
  return next === undefined ? tileSources.length : next;
}

function applyTileSource(index: number) {
  if (index >= tileSources.length) {
    ElMessage.error(t("feature.map.allSourcesFailed"));
    return;
  }
  // 新一次应用：作废上一轮所有遗留的超时回调，并清除挂起的定时器
  applyToken++;
  if (tileLoadTimer) {
    clearTimeout(tileLoadTimer);
    tileLoadTimer = null;
  }
  if (tileLayer) {
    map.removeLayer(tileLayer);
    tileLayer = null;
  }
  if (overlayLayer) {
    map.removeLayer(overlayLayer);
    overlayLayer = null;
  }
  const src = tileSources[index];
  // 视野不在中国境内时默认不用天地图（境外高缩放是 HTTP 200 空白瓦片，降级链感知不到）；
  // 唯一例外：IP 在境内且天地图是当前唯一可用海外源，此时仍用天地图并由 applyMaxZoomLimit 压低最大缩放兜底
  if (
    src.name === "tianditu" &&
    !isInChina(map.getCenter()) &&
    !chinaIpStuckOnTianditu()
  ) {
    tiandituRegionSkipped = !!TIANDITU_TK;
    console.warn("视野不在中国境内，跳过天地图");
    applyTileSource(index + 1);
    return;
  }
  // Mapbox 只服务"IP 在境内 + 视野在境外"这一组合；其余场景跳过，避免无谓消耗其免费配额
  if (
    src.name === "mapbox" &&
    !(ipIsChina === true && !isInChina(map.getCenter()))
  ) {
    applyTileSource(index + 1);
    return;
  }
  // 仅在应用天地图自身时清除"区域跳过"标记；其他源应用时不清除，
  // 否则从境外切回境内时标记已被清掉，moveend 里不会切回天地图
  if (src.name === "tianditu") {
    tiandituRegionSkipped = false;
  }
  // 需要 Key 但未配置时直接跳过该源（不依赖数组位置，防止源顺序调整后错位）
  if (
    (src.isCarto && !CARTO_API_KEY) ||
    (src.requireKey && !src.requireKey())
  ) {
    console.warn(`未配置 ${src.name} 的 Key，跳过该瓦片源`);
    applyTileSource(index + 1);
    return;
  }
  activeIndex = index;
  switching = false; // 复位切换标志，保证新源后续加载失败/超时时仍能继续降级
  // 底部面板实时显示当前生效瓦片源，便于确认降级链走到了哪一环
  const srcLabels: Record<string, string> = {
    tianditu: t("feature.map.sourceTianditu"),
    mapbox: "Mapbox",
    osm: t("feature.map.sourceOsm"),
    carto: "CARTO",
    opentopo: "OpenTopoMap"
  };
  tileSourceText.value = srcLabels[src.name] || src.name;
  // 瓦片层上限与地图上限保持一致：高于源原生级别会拉到模糊或 404
  const opts: L.TileLayerOptions = {
    maxZoom: src.maxZoom || MAX_ZOOM,
    attribution: src.attribution
  };
  if (src.subdomains) opts.subdomains = src.subdomains;
  tileLayer = L.tileLayer(src.url, opts).addTo(map);
  // 天地图等需要叠加注记层的源，同时创建注记层（注记层错误不触发降级）
  if (src.overlay) {
    overlayLayer = L.tileLayer(src.overlay, opts).addTo(map);
  }

  // 记录本源应用时的代次：后续若已切到别的源（token 自增），本源的回调一律作废
  const token = applyToken;
  let loaded = false;
  tileLayer.on("load", () => {
    if (token === applyToken) loaded = true;
  });
  tileLayer.on("tileerror", (e: L.TileErrorEvent) => {
    // 代次已过期（本源已被切换走）：忽略，禁止旧源的错误触发降级
    if (token !== applyToken) return;
    // 只在"一片都没成功"时才算该源失败：已加载成功后零星 404 不能把它踢下线
    if (!switching && !loaded) {
      switching = true;
      failedSources.add(src.name);
      const next = fallbackIndex(index, src);
      console.warn(
        `${src.name} 瓦片加载失败，切换到 ${tileSources[next]?.name ?? "无可用源"}`,
        e?.tile?.src,
        e?.error
      );
      applyTileSource(next);
    }
  });
  // 超时兜底：长时间一片都没出来，按同样的降级目标重试
  tileLoadTimer = setTimeout(() => {
    // 代次过期或定时器已被摘除：说明已切源，本回调直接作废
    if (token !== applyToken || tileLoadTimer === null) return;
    tileLoadTimer = null;
    if (!loaded && !switching) {
      switching = true;
      failedSources.add(src.name);
      const next = fallbackIndex(index, src);
      console.warn(
        `${src.name} 瓦片加载超时（${LOAD_TIMEOUT_MS / 1000}s），切换到 ${tileSources[next]?.name ?? "无可用源"}`
      );
      applyTileSource(next);
    }
  }, LOAD_TIMEOUT_MS);
  // 源切换后立刻按新生效源刷新缩放上限：若等到下次 moveend 才刷，会用切换前的旧源误判
  applyMaxZoomLimit();
}

// 视野移动后重新评估：离开中国境内→切离天地图；回到境内→切回天地图（仅当它之前是因区域被跳过）
function onMoveEnd() {
  // IP 在中国大陆：境内→天地图，境外→优先 Mapbox（无 token 或 Mapbox 失败时退回天地图+缩放上限）
  if (ipIsChina) {
    const want = wantedSourceForChinaIp();
    const active = tileSources[activeIndex];
    // 已失败过的源不再重试（否则每次拖图都切过去→失败→降级，持续闪屏）
    if (active && active.name !== want && !failedSources.has(want)) {
      console.warn(`IP 在境内，按视野区域切换到 ${want}`);
      applyTileSource(tileSources.findIndex(s => s.name === want));
    }
    // 未发生切源时（如未配 token 境外仍用天地图）也要刷新上限；切源场景由 applyTileSource 内部刷新
    applyMaxZoomLimit();
    return;
  }
  const inChina = isInChina(map.getCenter());
  const active = tileSources[activeIndex];
  if (!active) return;
  if (active.name === "tianditu" && !inChina) {
    console.warn("视野已离开中国境内，切换到海外瓦片源");
    applyTileSource(activeIndex + 1);
  } else if (tiandituRegionSkipped && inChina) {
    console.warn("视野回到中国境内，切回天地图");
    applyTileSource(0);
  }
  applyMaxZoomLimit();
}

// ==================== IP 定位检测 ====================
// IP 判定为中国大陆→境内用天地图、境外优先 Mapbox；检测失败则维持按视野切换的原规则（异步非阻塞）
async function detectIpCountry() {
  const endpoints = [
    // ipwho.is：免费无 Key、支持 CORS
    { url: "https://ipwho.is/", field: "country_code" },
    // 备用：ipapi.co（免费 1000 次/天）
    { url: "https://ipapi.co/json/", field: "country_code" },
    // 再备用：ip-api.com（免费 45 次/分钟，注意：免费档仅支持 http）
    { url: "http://ip-api.com/json/?fields=countryCode", field: "countryCode" }
  ];
  for (const ep of endpoints) {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 5000);
      const res = await fetch(ep.url, { signal: ctrl.signal });
      clearTimeout(timer);
      const data = await res.json();
      const code = String(data[ep.field] || "").toUpperCase();
      if (code) {
        ipIsChina = code === "CN";
        // 判定为大陆后按"境内→天地图 / 境外→优先 Mapbox"重新对齐瓦片源（失败过的源不重试）
        if (ipIsChina) {
          const want = wantedSourceForChinaIp();
          if (
            tileSources[activeIndex] &&
            tileSources[activeIndex].name !== want &&
            !failedSources.has(want)
          ) {
            applyTileSource(tileSources.findIndex(s => s.name === want));
          }
        }
        // 判定结果可能改变海外视野的最大缩放上限
        applyMaxZoomLimit();
        return;
      }
    } catch {
      // 当前接口失败，尝试下一个；全部失败则保持按视野切换
    }
  }
  console.warn("IP 定位检测失败，维持按视野切换瓦片源");
}

// ==================== 坐标归一化（WGS 84） ====================
// Leaflet 不对事件坐标做经度环绕：拖拽跨过 180° 经线后拿到的 lng 可能落在 [-180,180] 之外（如 185、-190），
// 直接拼给逆地理编码接口会报错
const LNG_RANGE = [-180, 180];
const LAT_RANGE = [-90, 90];

/** 经度环绕到 [-180, 180]：185 -> -175，-190 -> 170（同一地理位置的规范写法） */
function wrapLng(lng: number) {
  if (lng < LNG_RANGE[0] || lng > LNG_RANGE[1]) {
    lng = ((((lng + 180) % 360) + 360) % 360) - 180;
  }
  return lng;
}

/** 纬度夹取到 [-90, 90]：Web 墨卡托本身已限制在 ±85.05，此处仅兜底 */
function clampLat(lat: number) {
  return Math.min(Math.max(lat, LAT_RANGE[0]), LAT_RANGE[1]);
}

/** 归一化为合法 WGS 84 坐标；非数值坐标返回 null */
function normalizeLatLng(raw: { lat: number; lng: number } | null) {
  if (!raw) return null;
  const lat = clampLat(Number(raw.lat));
  const lng = wrapLng(Number(raw.lng));
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (lat !== Number(raw.lat) || lng !== Number(raw.lng)) {
    console.warn(
      `坐标越界已归一化：[${raw.lat}, ${raw.lng}] -> [${lat}, ${lng}]`
    );
  }
  return L.latLng(lat, lng);
}

// ==================== 地图选点 ====================
function placeMarker(rawLatLng: L.LatLng) {
  if (marker) {
    marker.setLatLng(rawLatLng);
  } else {
    marker = L.marker(rawLatLng, { draggable: true }).addTo(map);
    // 标记支持拖拽微调选点位置
    marker.on("dragend", () => selectPoint(marker!.getLatLng()));
  }
}

function selectPoint(rawLatLng: L.LatLng) {
  // 展示与逆解析统一用归一化坐标；marker 落点与地图平移仍用原始坐标，避免环绕后地图横跳 360°
  const latlng = normalizeLatLng(rawLatLng);
  if (!latlng) return ElMessage.warning(t("feature.map.invalidPoint"));
  selectedLatLng = latlng;
  // 放置/移动标记
  placeMarker(rawLatLng);
  // 以选点为圆心重绘范围圈（用原始坐标，保证与 marker 视觉同心）
  drawRadiusCircle(rawLatLng);
  // 展示坐标（合法 WGS 84：纬度 ∈ [-90,90]，经度 ∈ [-180,180]）
  latText.value = latlng.lat.toFixed(6);
  lngText.value = latlng.lng.toFixed(6);
  focusPoint(rawLatLng);
  // 逆解析地址（免费：Photon + BigDataCloud 客户端接口，无需 Key）
  reverseGeocode(latlng);
}

/** 外部直接应用选点：落点/画圈/展示坐标与地址，不再触发逆解析覆盖 */
function applyPoint(
  lat: number,
  lng: number,
  radiusVal?: number | string,
  fullAddress?: string,
  name?: string
) {
  const raw = L.latLng(Number(lat), Number(lng));
  const latlng = normalizeLatLng(raw);
  if (!latlng) {
    console.warn("applyPoint: invalid latlng");
    return;
  }
  selectedLatLng = latlng;
  placeMarker(raw);
  if (radiusVal != null && radiusVal !== "") {
    const r = Number(radiusVal);
    if (radiusOptions.includes(r)) {
      radius.value = r;
    }
  }
  drawRadiusCircle(raw);
  latText.value = latlng.lat.toFixed(6);
  lngText.value = latlng.lng.toFixed(6);
  selectedAddress = fullAddress || "";
  addressText.value = fullAddress || t("feature.map.noAddress");
  if (name) keyword.value = name;
  // 容器尺寸可能刚变化（如弹窗内初始化时是 0×0），
  // invalidateSize 强制 Leaflet 重算尺寸，再用 fitView 让范围圈完整可见
  setTimeout(() => {
    map.invalidateSize();
    fitView();
  }, 50);
}

async function reverseGeocode(latlng: L.LatLng) {
  const lat = Number(latlng.lat);
  const lng = Number(latlng.lng);
  // 接口硬性校验：纬度须 ∈ [-90,90]、经度须 ∈ [-180,180]（WGS 84），越界直接拦截，不浪费请求配额
  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    lat < LAT_RANGE[0] ||
    lat > LAT_RANGE[1] ||
    lng < LNG_RANGE[0] ||
    lng > LNG_RANGE[1]
  ) {
    addressText.value = t("feature.map.coordOutOfRange", { lat, lng });
    return;
  }
  addressText.value = t("feature.map.parsing");
  // 优先 Photon 逆解析：返回具体地名(name)、街道、门牌号等细粒度信息，而非仅区域
  // 失败再退回 BigDataCloud（仅区域级，兜底）
  const ok = await reverseByPhoton(lat, lng);
  if (ok) return;
  await reverseByBigDataCloud(lat, lng);
}

// Photon 逆解析：基于 OSM 数据，能返回具体地名/POI、街道、门牌号、区/县
async function reverseByPhoton(lat: number, lng: number) {
  try {
    const url = `https://photon.komoot.io/reverse?lon=${lng.toFixed(6)}&lat=${lat.toFixed(6)}&lang=default`;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 8000);
    const res = await fetch(url, { signal: ctrl.signal });
    clearTimeout(timer);
    const data = await res.json();
    const feat = data.features && data.features[0];
    if (!feat) {
      addressText.value = t("feature.map.noPlaceName");
      return true;
    }
    const p = feat.properties || {};
    // 优先展示具体地名(name)，再拼街道+门牌号，最后补齐区/市/省/国
    const parts = [
      p.name,
      [p.street, p.housenumber].filter(Boolean).join(" "),
      p.district,
      p.city,
      p.state,
      p.postcode,
      p.country
    ]
      .map((s: string) => (s == null ? "" : String(s).trim()))
      .filter((v, idx, arr) => v && arr.indexOf(v) === idx);
    selectedAddress = parts.length ? parts.join("，") : "";
    addressText.value = selectedAddress || t("feature.map.noPlaceNameSea");
    return true;
  } catch {
    // Photon 失败：交给 BigDataCloud 兜底
    return false;
  }
}

// BigDataCloud 兜底：仅区域级（国/省/市/区/邮编），无街道门牌
async function reverseByBigDataCloud(lat: number, lng: number) {
  try {
    const url = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat.toFixed(6)}&longitude=${lng.toFixed(6)}&localityLanguage=zh`;
    const res = await fetch(url);
    const data = await res.json();
    const parts = [
      data.countryName,
      data.principalSubdivision,
      data.city,
      data.locality,
      data.postcode
    ].filter(Boolean);
    selectedAddress = parts.length ? parts.join(" / ") : "";
    addressText.value = selectedAddress || t("feature.map.noAddress");
  } catch (err) {
    selectedAddress = "";
    addressText.value = t("feature.map.addressParseFail", { msg: err.message });
  }
}

function copyText(text: string, successMsg: string) {
  // navigator.clipboard 仅在安全上下文（HTTPS/localhost）可用，非安全环境降级为 execCommand
  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard
      .writeText(text)
      .then(() => ElMessage.success(successMsg))
      .catch(() => fallbackCopy(text, successMsg));
  } else {
    fallbackCopy(text, successMsg);
  }
}

function fallbackCopy(text: string, successMsg: string) {
  const textarea = document.createElement("textarea");
  textarea.value = text;
  // 移出可视区域，避免页面滚动跳动
  textarea.style.position = "fixed";
  textarea.style.top = "-9999px";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.focus();
  textarea.select();
  try {
    const ok = document.execCommand("copy");
    if (ok) {
      ElMessage.success(successMsg);
    } else {
      ElMessage.warning(t("feature.map.copyFail", { text }));
    }
  } catch {
    ElMessage.warning(t("feature.map.copyFail", { text }));
  }
  document.body.removeChild(textarea);
}

function copyCoordinate() {
  if (!selectedLatLng) return ElMessage.warning(t("feature.map.clickMapFirst"));
  const text = `${selectedLatLng.lng.toFixed(6)}, ${selectedLatLng.lat.toFixed(6)}`;
  copyText(text, t("feature.map.copied", { text }));
}

// ==================== 选点范围圈 ====================
function currentRadius() {
  return radius.value || 0;
}

function drawRadiusCircle(center?: L.LatLng) {
  if (center) circleCenter = center;
  if (radiusCircle) {
    map.removeLayer(radiusCircle);
    radiusCircle = null;
  }
  const r = currentRadius();
  if (!r || !circleCenter) return;
  radiusCircle = L.circle(circleCenter, {
    radius: r, // 单位：米，Leaflet 按测地线半径绘制
    color: "#409eff",
    weight: 2,
    opacity: 0.8,
    fillColor: "#409eff",
    fillOpacity: 0.12,
    interactive: false // 不拦截鼠标事件，圈内仍可继续点击选点
  }).addTo(map);
}

// 视野对准：仅平移保持选点居中，不改变缩放级别
// （用户放大到具体位置精准选点时，不因范围圈装不下而被 fitBounds 缩小打断；
//   范围圈超出视野可自行缩小查看，需要完整视野时由 onRadiusChange / applyPoint 单独处理）
function focusPoint(panToLatLng: L.LatLng) {
  map.panTo(panToLatLng);
}

// 完整视野：确保范围圈完整可见（仅在调整范围、外部回显等需要总览的场景调用）
function fitView() {
  if (radiusCircle) {
    map.fitBounds(radiusCircle.getBounds(), {
      padding: [40, 40],
      maxZoom: currentSourceMaxZoom()
    });
  }
}

function onRadiusChange() {
  const r = currentRadius();
  if (r && !circleCenter)
    return ElMessage.warning(t("feature.map.clickMapFirst"));
  drawRadiusCircle();
  // 调整范围后给完整视野，让用户看清新的有效范围
  if (r && circleCenter) fitView();
}

// ==================== 关键字检索（Photon，免费） ====================
async function doSearch() {
  const q = keyword.value.trim();
  if (!q) return;
  searching.value = true;
  showResults.value = true;
  searchResults.value = [];
  try {
    const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=20&lang=default`;
    const res = await fetch(url);
    const data = await res.json();
    const feats = data.features || [];
    if (!feats.length) {
      showResults.value = false;
      ElMessage.warning(t("feature.map.noResult"));
      return;
    }
    searchResults.value = feats.map((f: any) => {
      const p = f.properties;
      const name = [p.name, p.city, p.state, p.country]
        .filter(
          (v: string, idx: number, arr: string[]) => v && arr.indexOf(v) === idx
        )
        .join("，");
      const addr = [p.postcode, p.street, p.housenumber]
        .filter(Boolean)
        .join(" ");
      const [lng, lat] = f.geometry.coordinates;
      return { name, addr, lat, lng };
    });
  } catch (err: any) {
    showResults.value = false;
    ElMessage.error(t("feature.map.searchFail", { msg: err.message }));
  } finally {
    searching.value = false;
  }
}

function jumpTo(item: SearchResult) {
  showResults.value = false;
  map.setView([item.lat, item.lng], Math.min(15, MAX_ZOOM));
  selectPoint(L.latLng(item.lat, item.lng));
  ElMessage.success(t("feature.map.located", { name: item.name }));
}

// ==================== 确认选点 ====================
function confirmPoint() {
  if (!selectedLatLng) return ElMessage.warning(t("feature.map.clickMapFirst"));
  const name = keyword.value.trim();
  console.log("address: ", selectedAddress || addressText.value || "");
  emit("confirm", {
    lat: Number(selectedLatLng.lat.toFixed(6)),
    lng: Number(selectedLatLng.lng.toFixed(6)),
    address: selectedAddress || addressText.value || "",
    radius: currentRadius(),
    name: name || ""
  });
}

defineExpose({ applyPoint });

// ==================== 生命周期 ====================
onMounted(() => {
  // 初始视野：长沙市中心（五一广场附近），放大级别 15；其他城市按需修改 center/zoom
  // worldCopyJump：拖拽跨过 180° 经线时自动回绕到同一份世界副本，避免地图中心经度越界
  // zoomControl:false + 手动挂到右下角：左上角让给悬浮的检索/范围控件，避免与缩放按钮互相遮挡
  map = L.map(mapRef.value!, {
    center: [28.2282, 112.9388],
    zoom: 15,
    minZoom: 2,
    maxZoom: MAX_ZOOM,
    worldCopyJump: true,
    zoomControl: false
  });
  L.control.zoom({ position: "bottomright" }).addTo(map);
  map.on("click", e => {
    // 点击地图时收起检索下拉
    showResults.value = false;
    selectPoint(e.latlng);
  });
  map.on("moveend", onMoveEnd);
  applyTileSource(0);
  detectIpCountry();
});

onBeforeUnmount(() => {
  if (tileLoadTimer) {
    clearTimeout(tileLoadTimer);
    tileLoadTimer = null;
  }
  map?.remove();
});
</script>

<style scoped>
.map-page {
  display: flex;
  flex-direction: column;
  height: calc(100vh - 120px);
  min-height: 480px;
  padding: 12px;
  background-color: #f2f3f5;
}

/* 地图容器：占满剩余高度，悬浮控件叠在其上 */
.map-wrap {
  position: relative;
  flex: 1;
  min-height: 0;
  overflow: hidden;
  border-radius: 4px;
}

.leaflet-map {
  width: 100%;
  height: 100%;
}

/* 左上角悬浮控件：检索 + 有效范围（叠在地图上，仿 Leaflet 控件样式） */
.map-controls {
  position: absolute;
  top: 10px;
  left: 10px;
  z-index: 1000;
  display: flex;
  gap: 8px;
  align-items: center;
}

.search-box {
  position: relative;
  display: flex;
  gap: 8px;
}

.search-input {
  width: 240px;
}

.radius-select {
  width: 120px;
}

/* 检索结果下拉：挂在检索框下方，宽度与"输入框+按钮"对齐 */
.search-results {
  position: absolute;
  top: calc(100% + 6px);
  left: 0;
  width: 100%;
  max-height: 300px;
  overflow-y: auto;
  background: #fff;
  border: 1px solid #e5e5e5;
  border-radius: 4px;
  box-shadow: 0 4px 12px rgb(0 0 0 / 15%);
}

.search-results .item {
  padding: 10px 12px;
  font-size: 13px;
  cursor: pointer;
  border-bottom: 1px solid #f0f0f0;
}

.search-results .item:last-child {
  border-bottom: none;
}

.search-results .item:hover {
  background: #f5f7fa;
}

.search-results .item .name {
  font-weight: 600;
  color: #333;
}

.search-results .item .addr {
  margin-top: 2px;
  font-size: 12px;
  color: #999;
}

/* 底部选点信息面板 */
.info-panel {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  align-items: center;
  padding: 10px 16px;
  margin-top: 8px;
  font-size: 13px;
  background: #fff;
  border-radius: 4px;
}

.info-panel .label {
  color: #999;
}

.info-panel .value {
  font-weight: 600;
  color: #333;
  user-select: all;
}

.info-panel .addr-box {
  display: flex;
  flex: 1;
  gap: 8px;
  align-items: center;
  min-width: 200px;
}

.info-panel .addr-value {
  color: #333;
}

/* 避免悬浮控件被 Leaflet 控件层遮住 */
.map-controls :deep(.el-input__wrapper),
.map-controls :deep(.el-select__wrapper) {
  box-shadow: 0 1px 5px rgb(0 0 0 / 25%);
}
</style>
