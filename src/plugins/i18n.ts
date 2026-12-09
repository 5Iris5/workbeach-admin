// 多组件库的国际化和本地项目国际化兼容
import { type I18n, createI18n } from "vue-i18n";
import type { App, WritableComputedRef } from "vue";
import { responsiveStorageNameSpace } from "@/config";
import { storageLocal, isObject } from "@pureadmin/utils";

// element-plus国际化
import enLocale from "element-plus/es/locale/lang/en";
import zhLocale from "element-plus/es/locale/lang/zh-cn";

// 语言包目录：locales/<语言>/[目录/]*.yaml（与 i18n Ally 的 namespace: false 模式对齐）
// 目录与文件名仅作物理组织、均不参与 key；key 完全由 yaml 内容顶层的命名空间决定：
//   locales/zh/login.yaml 中 login: { pureUsername }            -> t("login.pureUsername")
//   locales/zh/layout.yaml 中 buttons: { pureLogin }           -> t("buttons.pureLogin")
//   locales/zh/system/user.yaml 中 system: { user: { title } } -> t("system.user.title")
// 新增词条只需在对应语言目录下新建/编辑 yaml 文件，无需改动本文件
const localeModules = import.meta.glob("../../locales/**/*.y(a)?ml", {
  eager: true
});

/** 深合并，避免不同文件中同名子对象相互覆盖 */
function deepMerge(target, source) {
  Object.keys(source).forEach(key => {
    if (source[key] && isObject(source[key]) && !Array.isArray(source[key])) {
      target[key] = target[key] || {};
      deepMerge(target[key], source[key]);
    } else {
      target[key] = source[key];
    }
  });
  return target;
}

/** 按语言聚合所有词条文件：{ zh: {...}, en: {...} }，仅初始化一次 */
const projectMessages = (() => {
  const messages = {};
  Object.entries(localeModules).forEach(([path, mod]: any) => {
    // '../../locales/zh/system/user.yaml' -> ['zh']，目录不参与 key，内容顶层即命名空间
    const matched = path.match(/locales\/([^/]+)\/.+\.ya?ml$/);
    if (!matched || !mod.default) return;
    const [, lang] = matched;
    messages[lang] = messages[lang] || {};
    deepMerge(messages[lang], mod.default);
  });
  return messages;
})();

/** 获取指定语言的项目词条（不含组件库词条） */
const siphonI18n = (lang = "zh") => projectMessages[lang] || {};

export const localesConfigs = {
  zh: {
    ...siphonI18n("zh"),
    ...zhLocale
  },
  en: {
    ...siphonI18n("en"),
    ...enLocale
  }
};

/** 获取对象中所有嵌套对象的key键，并将它们用点号分割组成字符串 */
function getObjectKeys(obj) {
  const stack = [];
  const keys: Set<string> = new Set();

  stack.push({ obj, key: "" });

  while (stack.length > 0) {
    const { obj, key } = stack.pop();

    for (const k in obj) {
      const newKey = key ? `${key}.${k}` : k;

      if (obj[k] && isObject(obj[k])) {
        stack.push({ obj: obj[k], key: newKey });
      } else {
        keys.add(key);
      }
    }
  }

  return keys;
}

/** 将展开的key缓存 */
const keysCache: Map<string, Set<string>> = new Map();
const flatI18n = (prefix = "zh") => {
  let cache = keysCache.get(prefix);
  if (!cache) {
    cache = getObjectKeys(siphonI18n(prefix));
    keysCache.set(prefix, cache);
  }
  return cache;
};

/**
 * 国际化转换工具函数（自动读取根目录locales文件夹下对应语言目录的yaml文件进行国际化匹配）
 * @param message message
 * @returns 转化后的message
 */
export function transformI18n(message: any = "") {
  if (!message) {
    return "";
  }

  // 处理存储动态路由的title,格式 {zh:"",en:""}
  if (typeof message === "object") {
    const locale: string | WritableComputedRef<string> | any =
      i18n.global.locale;
    return message[locale?.value];
  }

  const key = message.match(/(\S*)\./)?.input;

  if (key && flatI18n("zh").has(key)) {
    return i18n.global.t.call(i18n.global.locale, message);
  } else if (!key && Object.hasOwn(siphonI18n("zh"), message)) {
    // 兼容非嵌套形式的国际化写法
    return i18n.global.t.call(i18n.global.locale, message);
  } else {
    return message;
  }
}

/** 此函数只是配合i18n Ally插件来进行国际化智能提示，并无实际意义（只对提示起作用），如果不需要国际化可删除 */
export const $t = (key: string) => key;

export const i18n: I18n = createI18n({
  legacy: false,
  locale:
    storageLocal().getItem<StorageConfigs>(
      `${responsiveStorageNameSpace()}locale`
    )?.locale ?? "zh",
  fallbackLocale: "en",
  messages: localesConfigs
});

export function useI18n(app: App) {
  app.use(i18n);
}
