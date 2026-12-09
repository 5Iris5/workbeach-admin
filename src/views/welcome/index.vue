<template>
  <div class="welcome-page">
    <!-- 首页多根节点（后来包括顶层注释）→ 布局`<Transition mode="out-in">` 的离开动画钩子挂不上 →`afterLeave` 永不触发 → 新页面一直停在空白占位符 → 内容空白 -->
    <!-- 页面组件模板必须有且只有一个根元素，且顶层不能有注释 -->
    <el-card shadow="never" class="search-card m-2">
      <div class="user-row">
        <img :src="userAvatar" :style="avatarsStyle" />
        <div class="user-tips">
          <p class="username dark:text-white">
            {{ t("welcome.greeting") }}
          </p>
          <p class="date-text dark:text-white">
            {{ today }}
            <span class="ml-3">{{ quote || t("welcome.fallbackQuote") }}</span>
          </p>
        </div>
      </div>
    </el-card>

    <div class="info-row mx-2">
      <GithubCard class="info-left" />
      <ReleaseTimeline class="info-right" />
    </div>
  </div>
</template>

<script setup lang="ts" name="Welcome">
import { ref, computed, onMounted } from "vue";
import { useI18n } from "vue-i18n";
import dayjs from "dayjs";
import "dayjs/locale/zh-cn";
import { useNav } from "@/layout/hooks/useNav";
import GithubCard from "./components/GithubCard.vue";
import ReleaseTimeline from "./components/ReleaseTimeline.vue";

const { t, locale } = useI18n();
const { userAvatar, avatarsStyle } = useNav();
dayjs.locale("zh-cn");
const today = computed(() =>
  locale.value === "zh"
    ? dayjs().locale("zh-cn").format("YYYY年MM月DD日 dddd")
    : dayjs().locale("en").format("dddd, MMMM D, YYYY")
);

// 一言，请求失败时展示本地兜底名言
const quote = ref("");

const fetchQuote = async () => {
  try {
    const res = await fetch("https://v1.hitokoto.cn/?c=a&c=b&max_length=30");
    if (!res.ok) return;
    const data = await res.json();
    if (data?.hitokoto) {
      quote.value = `${data.hitokoto}${data.from ? ` —— ${data.from}` : ""}`;
    }
  } catch {
    quote.value = "";
  }
};

onMounted(() => {
  fetchQuote();
});
</script>

<style scoped lang="scss">
.info-row {
  display: flex;
  gap: 12px;
  align-items: stretch;

  .info-left {
    flex: 2;
  }

  .info-right {
    flex: 3;
  }
}

.user-row {
  display: flex;
  align-items: center;

  img {
    width: 50px;
    height: 50px;
    border-radius: 50%;
  }

  .user-tips {
    margin-left: 12px;

    .username {
      font-size: 16px;
    }

    .date-text {
      margin-top: 10px;
      font-size: 13px;
      color: var(--el-text-color-secondary);
    }
  }
}
</style>
