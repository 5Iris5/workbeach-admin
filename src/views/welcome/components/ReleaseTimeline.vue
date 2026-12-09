<template>
  <el-card shadow="never" class="release-card">
    <template #header>
      <div class="card-header">
        <span class="header-title">{{ t("welcome.releaseTitle") }}</span>
        <el-link
          type="primary"
          :href="releaseUrl"
          target="_blank"
          :underline="false"
        >
          <el-icon class="mr-1"><Bell /></el-icon>
          {{ t("welcome.allReleases") }}
        </el-link>
      </div>
    </template>

    <div v-loading="loading" class="timeline-wrap">
      <el-empty
        v-if="!loading && releases.length === 0"
        :description="emptyText"
        :image-size="80"
      />
      <el-timeline v-else class="release-timeline">
        <el-timeline-item
          v-for="item in releases"
          :key="item.id"
          :timestamp="item.time"
          placement="top"
          type="primary"
        >
          <div class="release-item">
            <div class="release-head">
              <span class="release-version">{{ item.version }}</span>
              <span class="release-name">{{ item.name }}</span>
            </div>
            <pre v-if="item.body" class="release-body">{{ item.body }}</pre>
          </div>
        </el-timeline-item>
      </el-timeline>
    </div>
  </el-card>
</template>

<script setup lang="ts" name="ReleaseTimeline">
import { ref, computed, onMounted } from "vue";
import { useI18n } from "vue-i18n";
import dayjs from "dayjs";
import Bell from "~icons/ep/bell";

const { t } = useI18n();

interface ReleaseItem {
  id: number;
  version: string;
  name: string;
  body: string;
  time: string;
}

const releaseUrl = "https://github.com/5Iris5/workbeach-admin/releases";
const releases = ref<ReleaseItem[]>([]);
const loading = ref(true);
const failed = ref(false);

const emptyText = computed(() =>
  failed.value ? t("welcome.releaseFailed") : t("welcome.releaseEmpty")
);

// GitHub 匿名接口限流 60 次/小时/IP，用 sessionStorage 缓存 30 分钟减少消耗
const CACHE_KEY = "release-timeline-cache";
const CACHE_TTL = 30 * 60 * 1000;

const fetchReleases = async () => {
  try {
    const cached = sessionStorage.getItem(CACHE_KEY);
    if (cached) {
      const { data, ts } = JSON.parse(cached);
      if (Date.now() - ts < CACHE_TTL) {
        releases.value = data;
        return;
      }
    }
    const res = await fetch(
      "https://api.github.com/repos/5Iris5/workbeach-admin/releases?per_page=10"
    );
    if (!res.ok) {
      failed.value = true;
      return;
    }
    const data = await res.json();
    releases.value = (Array.isArray(data) ? data : []).map(item => ({
      id: item.id,
      version: item.tag_name,
      name: item.name || "",
      body: (item.body || "").trim(),
      time: item.published_at
        ? dayjs(item.published_at).format("YYYY-MM-DD HH:mm")
        : "-"
    }));
    sessionStorage.setItem(
      CACHE_KEY,
      JSON.stringify({ data: releases.value, ts: Date.now() })
    );
  } catch {
    // 网络异常时展示空状态
    failed.value = true;
  } finally {
    loading.value = false;
  }
};

onMounted(() => {
  fetchReleases();
});
</script>

<style scoped lang="scss">
.release-card {
  border-radius: 0;
}

.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;

  .header-title {
    font-size: 14px;
    font-weight: 600;
  }
}

.timeline-wrap {
  min-height: 180px;
}

.release-timeline {
  padding-left: 4px;
}

.release-item {
  .release-head {
    display: flex;
    gap: 8px;
    align-items: center;

    .release-version {
      font-size: 14px;
      font-weight: 600;
      color: var(--el-color-primary);
    }

    .release-name {
      font-size: 13px;
      color: var(--el-text-color-secondary);
    }
  }

  .release-body {
    padding: 8px 10px;
    margin-top: 6px;
    font-family: inherit;
    font-size: 12px;
    line-height: 1.7;
    color: var(--el-text-color-regular);
    word-break: break-word;
    white-space: pre-wrap;
    background: var(--el-fill-color-light);
    border-radius: 4px;
  }
}
</style>
