<template>
  <div class="user-page">
    <el-card shadow="never" class="search-card mb-2">
      <el-form inline>
        <el-form-item label="用户名/昵称">
          <el-input
            v-model="query.username"
            placeholder="请输入"
            clearable
            @keyup.enter="loadData"
          />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" :icon="Search" @click="loadData">
            查询
          </el-button>
          <el-button :icon="RefreshLeft" @click="resetQuery">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <el-card shadow="never" class="table-card">
      <div class="table-header">
        <span class="table-title">用户管理</span>
        <el-button
          v-perms="'system:user:add'"
          type="primary"
          :icon="Plus"
          @click="openAdd"
        >
          新增用户
        </el-button>
      </div>

      <el-table
        v-loading="loading"
        :data="tableData"
        row-key="id"
        style="width: 100%"
      >
        <el-table-column prop="id" label="ID" width="70" />
        <el-table-column prop="username" label="用户名" min-width="120" />
        <el-table-column prop="nickname" label="昵称" min-width="120" />
        <el-table-column label="角色" min-width="180">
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
        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="row.status === 1 ? 'success' : 'info'" size="small">
              {{ row.status === 1 ? "启用" : "禁用" }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="createdAt" label="创建时间" min-width="180" />
        <el-table-column label="操作" width="240" fixed="right">
          <template #default="{ row }">
            <el-button
              v-perms="'system:user:edit'"
              link
              type="primary"
              :icon="EditPen"
              @click="openEdit(row)"
            >
              编辑
            </el-button>
            <el-button
              v-perms="'system:user:assignRole'"
              link
              type="primary"
              :icon="User"
              @click="openAssign(row)"
            >
              分配角色
            </el-button>
            <el-button
              v-perms="'system:user:delete'"
              link
              type="danger"
              :icon="Delete"
              :disabled="row.id === 1"
              @click="handleDelete(row)"
            >
              删除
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
      <el-form ref="formRef" :model="form" :rules="rules" label-width="80px">
        <el-form-item label="用户名" prop="username">
          <el-input
            v-model="form.username"
            :disabled="!!form.id"
            placeholder="登录账号"
          />
        </el-form-item>
        <el-form-item label="昵称" prop="nickname">
          <el-input v-model="form.nickname" placeholder="显示名称" />
        </el-form-item>
        <el-form-item label="密码">
          <el-input
            v-model="form.password"
            type="password"
            show-password
            :placeholder="form.id ? '不填则不修改' : '默认 admin123'"
          />
        </el-form-item>
        <el-form-item label="角色">
          <el-select
            v-model="form.roleIds"
            multiple
            placeholder="请选择角色"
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
        <el-form-item label="状态">
          <el-switch
            v-model="form.status"
            :active-value="1"
            :inactive-value="0"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submitForm">确定</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="assignVisible" title="分配角色" width="420px">
      <el-form label-width="80px">
        <el-form-item label="用户昵称">
          <el-input v-model="assignNickname" disabled />
        </el-form-item>
        <el-form-item label="角色列表">
          <el-select
            v-model="assignRoleIds"
            multiple
            placeholder="请选择角色"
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
        <el-button @click="assignVisible = false">取消</el-button>
        <el-button type="primary" @click="submitAssign">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts" name="SystemUser">
import { ref, reactive, computed, onMounted } from "vue";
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

const loading = ref(false);
const tableData = ref<SysUser[]>([]);
const total = ref(0);
const query = reactive({ pageNum: 1, pageSize: 10, username: "" });
const roleList = ref<SysRole[]>([]);
const roleName = computed<Record<number, string>>(() =>
  Object.fromEntries(roleList.value.map(role => [role.id, role.name]))
);

async function loadData() {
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
}

async function loadRoles() {
  const res = await getRoleList();
  if (res.success) roleList.value = res.data;
}

function resetQuery() {
  query.username = "";
  query.pageNum = 1;
  loadData();
}

const dialogVisible = ref(false);
const dialogTitle = ref("新增用户");
const formRef = ref<FormInstance>();
const form = reactive({
  id: undefined as number | undefined,
  username: "",
  nickname: "",
  password: "",
  status: 1,
  roleIds: [] as number[]
});
const rules = {
  username: [{ required: true, message: "请输入用户名", trigger: "blur" }],
  nickname: [{ required: true, message: "请输入昵称", trigger: "blur" }]
};

function openAdd() {
  Object.assign(form, {
    id: undefined,
    username: "",
    nickname: "",
    password: "admin123",
    status: 1,
    roleIds: [] as number[]
  });
  dialogTitle.value = "新增用户";
  dialogVisible.value = true;
}

function openEdit(row: SysUser) {
  Object.assign(form, {
    id: row.id,
    username: row.username,
    nickname: row.nickname,
    password: "",
    status: row.status,
    roleIds: [...row.roleIds]
  });
  dialogTitle.value = "编辑用户";
  dialogVisible.value = true;
}

async function submitForm() {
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
    message: res.message || "操作成功",
    type: res.success ? "success" : "error"
  });
  if (res.success) {
    dialogVisible.value = false;
    loadData();
  }
}

const assignVisible = ref(false);
const assignUserId = ref(0);
const assignNickname = ref("");
const assignRoleIds = ref<number[]>([]);

function openAssign(row: SysUser) {
  assignUserId.value = row.id;
  assignNickname.value = row.nickname;
  assignRoleIds.value = [...row.roleIds];
  assignVisible.value = true;
}

async function submitAssign() {
  const res = await assignUserRoles(assignUserId.value, assignRoleIds.value);
  ElMessage({
    message: res.message || "操作成功",
    type: res.success ? "success" : "error"
  });
  if (res.success) {
    assignVisible.value = false;
    loadData();
  }
}

async function handleDelete(row: SysUser) {
  await ElMessageBox.confirm(`确认删除用户「${row.username}」？`, "提示", {
    type: "warning"
  });
  const res = await deleteUser(row.id);
  ElMessage({
    message: res.message || "删除成功",
    type: res.success ? "success" : "error"
  });
  if (res.success) loadData();
}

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
  border-radius: 6px;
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
