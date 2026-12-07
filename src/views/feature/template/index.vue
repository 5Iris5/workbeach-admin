<template>
  <div class="template-page">
    <el-card shadow="never">
      <div class="placeholder">
        <el-icon :size="56" color="#909399">
          <Document />
        </el-icon>
        <h3>模板配置</h3>
        <p>模板配置占位页，后续可在此实现模板列表与管理功能。</p>
      </div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import Document from "~icons/ep/document";

defineOptions({
  name: "FeatureTemplate"
});
</script>

<style scoped>
.template-page {
  min-height: calc(100vh - 120px);
  padding: 12px;
  background-color: #f2f3f5;
}

.template-page :deep(.el-card) {
  border-radius: 0;
}

.placeholder {
  display: flex;
  flex-direction: column;
  gap: 12px;
  align-items: center;
  padding: 80px 0;
}

.placeholder h3 {
  margin: 0;
  font-size: 18px;
  color: #303133;
}

.placeholder p {
  margin: 0;
  font-size: 14px;
  color: #909399;
}
</style>
