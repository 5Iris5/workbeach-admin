<template>
  <el-card shadow="never" class="github-card">
    <template #header>
      <div class="card-header">
        <span class="header-title">{{ t("welcome.githubTitle") }}</span>
        <el-link
          type="primary"
          :href="repo.homepage"
          target="_blank"
          :underline="false"
        >
          <el-icon class="mr-1"><Link /></el-icon>
          {{ t("welcome.goRepo") }}
        </el-link>
      </div>
    </template>

    <div v-loading="loading" class="repo-info">
      <div class="repo-title">
        <el-icon class="repo-icon"><Platform /></el-icon>
        <div>
          <a class="repo-name" :href="repo.htmlUrl" target="_blank">
            {{ repo.fullName }}
          </a>
          <p class="repo-desc">{{ repo.description }}</p>
        </div>
      </div>

      <div class="stat-grid">
        <div class="stat-item">
          <el-icon><StarIcon /></el-icon>
          <span class="stat-num">{{ repo.stars }}</span>
          <span class="stat-label">Stars</span>
        </div>
        <div class="stat-item">
          <el-icon><Share /></el-icon>
          <span class="stat-num">{{ repo.forks }}</span>
          <span class="stat-label">Forks</span>
        </div>
        <div class="stat-item">
          <el-icon><View /></el-icon>
          <span class="stat-num">{{ repo.watchers }}</span>
          <span class="stat-label">Watchers</span>
        </div>
        <div class="stat-item">
          <el-icon><ChatDotRound /></el-icon>
          <span class="stat-num">{{ repo.issues }}</span>
          <span class="stat-label">Issues</span>
        </div>
      </div>

      <div class="meta-list">
        <div class="meta-item">
          <span class="meta-label">{{ t("welcome.defaultBranch") }}</span>
          <el-tag size="small">{{ repo.branch }}</el-tag>
        </div>
        <div class="meta-item">
          <span class="meta-label">{{ t("welcome.license") }}</span>
          <span>{{ repo.license }}</span>
        </div>
        <div class="meta-item">
          <span class="meta-label">{{ t("welcome.lastPush") }}</span>
          <span>{{ repo.pushedAt }}</span>
        </div>
      </div>
    </div>
  </el-card>
</template>

<script setup lang="ts" name="GithubCard">
import { reactive, ref, onMounted } from "vue";
import { useI18n } from "vue-i18n";
import dayjs from "dayjs";
import Link from "~icons/ep/link";
import Platform from "~icons/ep/platform";
import StarIcon from "~icons/ep/star";
import Share from "~icons/ep/share";
import View from "~icons/ep/view";
import ChatDotRound from "~icons/ep/chat-dot-round";

const { t } = useI18n();

// 请求失败时的兜底数据，保证卡片不空白
const repo = reactive({
  fullName: "5Iris5/workbeach-admin",
  htmlUrl: "https://github.com/5Iris5/workbeach-admin",
  homepage: "https://github.com/5Iris5/workbeach-admin/tree/dev",
  description: t("welcome.repoDesc"),
  stars: 0,
  forks: 0,
  watchers: 0,
  issues: 0,
  branch: "dev",
  license: "MIT",
  pushedAt: "-"
});

const loading = ref(true);

const formatTime = (time: string) =>
  time ? dayjs(time).format("YYYY-MM-DD HH:mm") : "-";

const fetchRepo = async () => {
  try {
    const res = await fetch(
      "https://api.github.com/repos/5Iris5/workbeach-admin"
    );
    if (!res.ok) return;
    const data = await res.json();
    repo.fullName = data.full_name;
    repo.htmlUrl = data.html_url;
    repo.homepage = data.homepage;
    repo.description = data.description || t("welcome.repoDesc");
    repo.stars = data.stargazers_count;
    repo.forks = data.forks_count;
    repo.watchers = data.watchers_count;
    repo.issues = data.open_issues_count;
    repo.branch = data.default_branch;
    repo.license = data.license?.spdx_id || "-";
    repo.pushedAt = formatTime(data.pushed_at);
  } catch {
    // 网络异常时保留兜底数据
  } finally {
    loading.value = false;
  }
};

onMounted(() => {
  fetchRepo();
});
</script>

<style scoped lang="scss">
.github-card {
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

.repo-info {
  min-height: 180px;
}

.repo-title {
  display: flex;
  gap: 10px;
  align-items: flex-start;

  .repo-icon {
    margin-top: 3px;
    font-size: 22px;
    color: var(--el-color-primary);
  }

  .repo-name {
    font-size: 15px;
    font-weight: 600;
    color: var(--el-color-primary);
    text-decoration: none;

    &:hover {
      text-decoration: underline;
    }
  }

  .repo-desc {
    margin-top: 4px;
    font-size: 13px;
    color: var(--el-text-color-secondary);
  }
}

.stat-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
  margin-top: 16px;

  .stat-item {
    display: flex;
    flex-direction: column;
    gap: 2px;
    align-items: center;
    padding: 10px 0;
    background: var(--el-fill-color-light);
    border-radius: 4px;

    .el-icon {
      font-size: 16px;
      color: var(--el-color-primary);
    }

    .stat-num {
      font-size: 15px;
      font-weight: 600;
    }

    .stat-label {
      font-size: 12px;
      color: var(--el-text-color-secondary);
    }
  }
}

.meta-list {
  margin-top: 16px;
  font-size: 13px;

  .meta-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 7px 0;

    & + .meta-item {
      border-top: 1px dashed var(--el-border-color-lighter);
    }

    .meta-label {
      color: var(--el-text-color-secondary);
    }
  }
}
</style>
