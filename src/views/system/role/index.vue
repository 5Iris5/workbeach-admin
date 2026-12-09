<template>
  <div class="role-page">
    <el-card shadow="never" class="search-card mb-2">
      <el-form inline>
        <el-form-item :label="t('system.role.searchLabel')">
          <el-input
            v-model="query.name"
            :placeholder="t('common.pleaseEnter')"
            clearable
            @keyup.enter="loadData"
          />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" :icon="Search" @click="loadData">
            {{ t("common.query") }}
          </el-button>
          <el-button :icon="RefreshLeft" @click="resetQuery">
            {{ t("common.reset") }}
          </el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <div class="role-layout">
      <el-card shadow="never" class="table-card">
        <div class="table-header">
          <span class="table-title">{{ t("system.role.title") }}</span>
          <el-button
            v-perms="'system:role:add'"
            type="primary"
            :icon="Plus"
            @click="openAdd"
          >
            {{ t("system.role.addRole") }}
          </el-button>
        </div>

        <el-table
          v-loading="loading"
          :data="tableData"
          row-key="id"
          style="width: 100%"
        >
          <el-table-column prop="id" label="ID" width="70" />
          <el-table-column
            prop="code"
            :label="t('system.role.code')"
            min-width="120"
          />
          <el-table-column
            prop="name"
            :label="t('system.role.name')"
            min-width="140"
          />
          <el-table-column
            prop="remark"
            :label="t('common.remark')"
            min-width="200"
          />
          <el-table-column :label="t('common.status')" width="100">
            <template #default="{ row }">
              <el-tag
                :type="row.status === 1 ? 'success' : 'info'"
                size="small"
              >
                {{
                  row.status === 1 ? t("common.enabled") : t("common.disabled")
                }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column
            :label="t('common.actions')"
            width="360"
            fixed="right"
          >
            <template #default="{ row }">
              <el-button
                v-perms="'system:role:edit'"
                link
                type="primary"
                :icon="EditPen"
                :disabled="row.id === 1"
                @click="openEdit(row)"
              >
                {{ t("common.edit") }}
              </el-button>
              <el-button
                v-perms="'system:role:delete'"
                link
                type="danger"
                :icon="Delete"
                :disabled="row.id === 1"
                @click="handleDelete(row)"
              >
                {{ t("common.delete") }}
              </el-button>
              <el-button
                link
                type="primary"
                :icon="Key"
                :disabled="row.id === 1"
                @click="openPerm(row)"
              >
                {{ t("system.role.assignPerm") }}
              </el-button>
            </template>
          </el-table-column>
        </el-table>

        <div class="table-pagination">
          <el-pagination
            v-model:current-page="query.pageNum"
            v-model:page-size="query.pageSize"
            :page-sizes="[10, 20, 50]"
            :total="total"
            layout="total, sizes, prev, pager, next"
            @current-change="loadData"
            @size-change="loadData"
          />
        </div>
      </el-card>

      <transition name="perm">
        <PermPanel
          v-if="permVisible"
          :role-id="permRoleId"
          :role-name="permRoleName"
          @close="permVisible = false"
          @saved="handlePermSaved"
        />
      </transition>
    </div>

    <el-dialog v-model="dialogVisible" :title="dialogTitle" width="480px">
      <el-form
        ref="formRef"
        :model="form"
        :rules="rules"
        :label-width="t('system.role.labelWidth')"
      >
        <el-form-item :label="t('system.role.code')" prop="code">
          <el-input
            v-model="form.code"
            :disabled="!!form.id"
            :placeholder="t('system.role.codePlaceholder')"
          />
        </el-form-item>
        <el-form-item :label="t('system.role.name')" prop="name">
          <el-input
            v-model="form.name"
            :placeholder="t('system.role.namePlaceholder')"
          />
        </el-form-item>
        <el-form-item :label="t('common.remark')">
          <el-input v-model="form.remark" type="textarea" :rows="2" />
        </el-form-item>
        <el-form-item :label="t('common.status')">
          <el-switch
            v-model="form.status"
            :active-value="1"
            :inactive-value="0"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">
          {{ t("common.cancel") }}
        </el-button>
        <el-button type="primary" @click="submitForm">
          {{ t("common.confirm") }}
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts" name="SystemRole">
import { ref, reactive, computed, onMounted } from "vue";
import { useI18n } from "vue-i18n";
import { ElMessage, ElMessageBox, type FormInstance } from "element-plus";
import { getRolePage, addRole, editRole, deleteRole } from "@/api/system/role";
import type { SysRole } from "@/api/system/types";
import { refreshAuthAndRoutes } from "@/utils/permission";
import PermPanel from "./components/PermPanel.vue";
import Search from "~icons/ep/search";
import RefreshLeft from "~icons/ep/refresh-left";
import Plus from "~icons/ep/plus";
import EditPen from "~icons/ep/edit-pen";
import Key from "~icons/ep/key";
import Delete from "~icons/ep/delete";

const { t } = useI18n();

const loading = ref(false);
const tableData = ref<SysRole[]>([]);
const total = ref(0);
const query = reactive({ pageNum: 1, pageSize: 10, name: "" });

const loadData = async () => {
  loading.value = true;
  try {
    const res = await getRolePage(query);
    if (res.success) {
      tableData.value = res.data.list;
      total.value = res.data.total;
    }
  } finally {
    loading.value = false;
  }
};

const resetQuery = () => {
  query.name = "";
  query.pageNum = 1;
  loadData();
};

const dialogVisible = ref(false);
const formRef = ref<FormInstance>();
const form = reactive({
  id: undefined as number | undefined,
  code: "",
  name: "",
  remark: "",
  status: 1
});
const dialogTitle = computed(() =>
  form.id ? t("system.role.editRole") : t("system.role.addRole")
);
const rules = computed(() => ({
  code: [
    { required: true, message: t("system.role.codeRule"), trigger: "blur" }
  ],
  name: [
    { required: true, message: t("system.role.nameRule"), trigger: "blur" }
  ]
}));

const openAdd = () => {
  Object.assign(form, {
    id: undefined,
    code: "",
    name: "",
    remark: "",
    status: 1
  });
  dialogVisible.value = true;
};

const openEdit = (row: SysRole) => {
  Object.assign(form, {
    id: row.id,
    code: row.code,
    name: row.name,
    remark: row.remark,
    status: row.status
  });
  dialogVisible.value = true;
};

const submitForm = async () => {
  await formRef.value?.validate();
  const payload = { ...form };
  const res = form.id ? await editRole(payload) : await addRole(payload);
  ElMessage({
    message: res.message || t("common.operationSuccess"),
    type: res.success ? "success" : "error"
  });
  if (res.success) {
    dialogVisible.value = false;
    loadData();
  }
};

const handleDelete = async (row: SysRole) => {
  await ElMessageBox.confirm(
    t("system.role.deleteConfirm", { name: row.name }),
    t("common.tip"),
    {
      type: "warning"
    }
  );
  const res = await deleteRole(row.id);
  ElMessage({
    message: res.message || t("common.deleteSuccess"),
    type: res.success ? "success" : "error"
  });
  if (res.success) {
    loadData();
    await refreshAuthAndRoutes();
  }
};

const permVisible = ref(false);
const permRoleId = ref(0);
const permRoleName = ref("");

const openPerm = (row: SysRole) => {
  permRoleId.value = row.id;
  permRoleName.value = row.name;
  permVisible.value = true;
};

const handlePermSaved = () => {
  permVisible.value = false;
  loadData();
  refreshAuthAndRoutes();
};

onMounted(loadData);
</script>

<style scoped>
.role-page {
  box-sizing: border-box;
  min-height: 100%;
  padding: 12px;
  background-color: #f2f3f5;
}

.role-page :deep(.el-card) {
  border: none;
  border-radius: 0;
  box-shadow: 0 1px 4px rgb(0 0 0 / 6%);
}

.search-card :deep(.el-card__body) {
  padding-bottom: 2px;
}

.search-card :deep(.el-form-item) {
  margin-bottom: 16px;
}

.table-card :deep(.el-card__body) {
  padding: 16px;
}

.role-page :deep(.el-table th.el-table__cell) {
  background-color: #f5f7fa;
}

.table-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 14px;
}

.table-title {
  font-size: 15px;
  font-weight: 600;
  color: #303133;
}

.table-pagination {
  display: flex;
  justify-content: flex-end;
  margin-top: 14px;
}

.role-layout {
  display: flex;
  gap: 12px;
  align-items: stretch;
}

.role-layout .table-card {
  flex: 1;
  min-width: 0;
}

.perm-enter-active,
.perm-leave-active {
  transition:
    opacity 0.3s ease,
    transform 0.3s ease;
}

.perm-enter-from,
.perm-leave-to {
  opacity: 0;
  transform: translateX(24px);
}
</style>
