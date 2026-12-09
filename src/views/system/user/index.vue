<template>
  <div class="user-page">
    <el-card shadow="never" class="search-card mb-2">
      <el-form inline>
        <el-form-item :label="t('system.user.searchLabel')">
          <el-input
            v-model="query.username"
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

    <el-card shadow="never" class="table-card">
      <div class="table-header">
        <span class="table-title">{{ t("system.user.title") }}</span>
        <el-button
          v-perms="'system:user:add'"
          type="primary"
          :icon="Plus"
          @click="openAdd"
        >
          {{ t("system.user.addUser") }}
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
          prop="username"
          :label="t('system.user.username')"
          min-width="120"
        />
        <el-table-column prop="nickname" :label="t('system.user.nickname')" />
        <el-table-column :label="t('common.role')" min-width="180">
          <template #default="{ row }">
            <el-tag
              v-for="id in row.roleIds"
              :key="id"
              size="small"
              class="mr-1"
            >
              {{ roleName[id] || id }}
            </el-tag>
            <span v-if="!row.roleIds.length">-</span>
          </template>
        </el-table-column>
        <el-table-column :label="t('common.status')">
          <template #default="{ row }">
            <el-tag :type="row.status === 1 ? 'success' : 'info'" size="small">
              {{
                row.status === 1 ? t("common.enabled") : t("common.disabled")
              }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column
          prop="createdAt"
          :label="t('system.user.createdAt')"
          min-width="180"
        />
        <el-table-column :label="t('common.actions')" width="360" fixed="right">
          <template #default="{ row }">
            <el-button
              v-perms="'system:user:edit'"
              link
              type="primary"
              :icon="EditPen"
              @click="openEdit(row)"
            >
              {{ t("common.edit") }}
            </el-button>
            <el-button
              v-perms="'system:user:delete'"
              link
              type="danger"
              :icon="Delete"
              :disabled="row.id === 1"
              @click="handleDelete(row)"
            >
              {{ t("common.delete") }}
            </el-button>
            <el-button
              v-perms="'system:user:assignRole'"
              link
              type="primary"
              :icon="User"
              @click="openAssign(row)"
            >
              {{ t("system.user.assignRole") }}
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

    <el-dialog v-model="dialogVisible" :title="dialogTitle" width="520px">
      <el-form
        ref="formRef"
        :model="form"
        :rules="rules"
        :label-width="t('system.user.labelWidth')"
      >
        <el-form-item :label="t('system.user.username')" prop="username">
          <el-input
            v-model="form.username"
            :disabled="!!form.id"
            :placeholder="t('system.user.loginAccount')"
          />
        </el-form-item>
        <el-form-item :label="t('system.user.nickname')" prop="nickname">
          <el-input
            v-model="form.nickname"
            :placeholder="t('system.user.displayName')"
          />
        </el-form-item>
        <el-form-item :label="t('system.user.password')">
          <el-input
            v-model="form.password"
            type="password"
            show-password
            :placeholder="
              form.id
                ? t('system.user.pwdKeepTip')
                : t('system.user.pwdDefaultTip')
            "
          />
        </el-form-item>
        <el-form-item :label="t('common.role')">
          <el-select
            v-model="form.roleIds"
            multiple
            :placeholder="t('system.user.selectRole')"
            style="width: 100%"
          >
            <el-option
              v-for="role in roleList"
              :key="role.id"
              :label="role.name"
              :value="role.id"
            />
          </el-select>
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

    <el-dialog
      v-model="assignVisible"
      :title="t('system.user.assignRoleTitle')"
      width="420px"
    >
      <el-form :label-width="t('system.user.labelWidth')">
        <el-form-item :label="t('system.user.userNickname')">
          <el-input v-model="assignNickname" disabled />
        </el-form-item>
        <el-form-item :label="t('system.user.roleList')">
          <el-select
            v-model="assignRoleIds"
            multiple
            :placeholder="t('system.user.selectRole')"
            style="width: 100%"
          >
            <el-option
              v-for="role in roleList"
              :key="role.id"
              :label="role.name"
              :value="role.id"
            />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="assignVisible = false">
          {{ t("common.cancel") }}
        </el-button>
        <el-button type="primary" @click="submitAssign">
          {{ t("common.save") }}
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts" name="SystemUser">
import { ref, reactive, computed, onMounted } from "vue";
import { useI18n } from "vue-i18n";
import { ElMessage, ElMessageBox, type FormInstance } from "element-plus";
import {
  getUserPage,
  addUser,
  editUser,
  deleteUser,
  assignUserRoles
} from "@/api/system/user";
import { getRoleList } from "@/api/system/role";
import type { SysUser, SysRole } from "@/api/system/types";
import Search from "~icons/ep/search";
import RefreshLeft from "~icons/ep/refresh-left";
import Plus from "~icons/ep/plus";
import EditPen from "~icons/ep/edit-pen";
import User from "~icons/ep/user";
import Delete from "~icons/ep/delete";

const { t } = useI18n();

const loading = ref(false);
const tableData = ref<SysUser[]>([]);
const total = ref(0);
const query = reactive({ pageNum: 1, pageSize: 10, username: "" });
const roleList = ref<SysRole[]>([]);
const roleName = computed<Record<number, string>>(() =>
  Object.fromEntries(roleList.value.map(role => [role.id, role.name]))
);

const loadData = async () => {
  loading.value = true;
  try {
    const res = await getUserPage(query);
    if (res.success) {
      tableData.value = res.data.list;
      total.value = res.data.total;
    }
  } finally {
    loading.value = false;
  }
};

const loadRoles = async () => {
  const res = await getRoleList();
  if (res.success) roleList.value = res.data;
};

const resetQuery = () => {
  query.username = "";
  query.pageNum = 1;
  loadData();
};

const dialogVisible = ref(false);
const formRef = ref<FormInstance>();
const form = reactive({
  id: undefined as number | undefined,
  username: "",
  nickname: "",
  password: "",
  status: 1,
  roleIds: [] as number[]
});
const dialogTitle = computed(() =>
  form.id ? t("system.user.editUser") : t("system.user.addUser")
);
const rules = computed(() => ({
  username: [
    { required: true, message: t("system.user.usernameRule"), trigger: "blur" }
  ],
  nickname: [
    { required: true, message: t("system.user.nicknameRule"), trigger: "blur" }
  ]
}));

const openAdd = () => {
  Object.assign(form, {
    id: undefined,
    username: "",
    nickname: "",
    password: "admin123",
    status: 1,
    roleIds: [] as number[]
  });
  dialogVisible.value = true;
};

const openEdit = (row: SysUser) => {
  Object.assign(form, {
    id: row.id,
    username: row.username,
    nickname: row.nickname,
    password: "",
    status: row.status,
    roleIds: [...row.roleIds]
  });
  dialogVisible.value = true;
};

const submitForm = async () => {
  await formRef.value?.validate();
  const payload: any = {
    nickname: form.nickname,
    status: form.status,
    roleIds: form.roleIds
  };
  if (!form.id) {
    payload.username = form.username;
    payload.password = form.password;
  } else {
    payload.id = form.id;
    if (form.password) payload.password = form.password;
  }
  const res = form.id ? await editUser(payload) : await addUser(payload);
  ElMessage({
    message: res.message || t("common.operationSuccess"),
    type: res.success ? "success" : "error"
  });
  if (res.success) {
    dialogVisible.value = false;
    loadData();
  }
};

const assignVisible = ref(false);
const assignUserId = ref(0);
const assignNickname = ref("");
const assignRoleIds = ref<number[]>([]);

const openAssign = (row: SysUser) => {
  assignUserId.value = row.id;
  assignNickname.value = row.nickname;
  assignRoleIds.value = [...row.roleIds];
  assignVisible.value = true;
};

const submitAssign = async () => {
  const res = await assignUserRoles(assignUserId.value, assignRoleIds.value);
  ElMessage({
    message: res.message || t("common.operationSuccess"),
    type: res.success ? "success" : "error"
  });
  if (res.success) {
    assignVisible.value = false;
    loadData();
  }
};

const handleDelete = async (row: SysUser) => {
  await ElMessageBox.confirm(
    t("system.user.deleteConfirm", { name: row.username }),
    t("common.tip"),
    {
      type: "warning"
    }
  );
  const res = await deleteUser(row.id);
  ElMessage({
    message: res.message || t("common.deleteSuccess"),
    type: res.success ? "success" : "error"
  });
  if (res.success) loadData();
};

onMounted(() => {
  loadData();
  loadRoles();
});
</script>

<style scoped>
.user-page {
  box-sizing: border-box;
  min-height: 100%;
  padding: 12px;
  background-color: #f2f3f5;
}

.user-page :deep(.el-card) {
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

.user-page :deep(.el-table th.el-table__cell) {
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
</style>
