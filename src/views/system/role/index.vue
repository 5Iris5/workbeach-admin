<script setup lang="ts">
import { ref, reactive, onMounted } from "vue";
import { ElMessage, ElMessageBox, type FormInstance } from "element-plus";
import {
  getRolePage,
  addRole,
  editRole,
  deleteRole,
  getRoleMenus,
  assignRoleMenus
} from "@/api/system/role";
import { getMenuTree } from "@/api/system/menu";
import type { SysRole, SysMenu } from "@/api/system/types";
import { refreshAuthAndRoutes } from "@/utils/permission";

defineOptions({ name: "SystemRole" });

const loading = ref(false);
const tableData = ref<SysRole[]>([]);
const total = ref(0);
const query = reactive({ pageNum: 1, pageSize: 10, name: "" });

async function loadData() {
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
}

function resetQuery() {
  query.name = "";
  query.pageNum = 1;
  loadData();
}

const dialogVisible = ref(false);
const dialogTitle = ref("新增角色");
const formRef = ref<FormInstance>();
const form = reactive({
  id: undefined as number | undefined,
  code: "",
  name: "",
  remark: "",
  status: 1
});
const rules = {
  code: [{ required: true, message: "请输入角色标识", trigger: "blur" }],
  name: [{ required: true, message: "请输入角色名称", trigger: "blur" }]
};

function openAdd() {
  Object.assign(form, {
    id: undefined,
    code: "",
    name: "",
    remark: "",
    status: 1
  });
  dialogTitle.value = "新增角色";
  dialogVisible.value = true;
}

function openEdit(row: SysRole) {
  Object.assign(form, {
    id: row.id,
    code: row.code,
    name: row.name,
    remark: row.remark,
    status: row.status
  });
  dialogTitle.value = "编辑角色";
  dialogVisible.value = true;
}

async function submitForm() {
  await formRef.value?.validate();
  const payload = { ...form };
  const res = form.id ? await editRole(payload) : await addRole(payload);
  ElMessage({
    message: res.message || "操作成功",
    type: res.success ? "success" : "error"
  });
  if (res.success) {
    dialogVisible.value = false;
    loadData();
  }
}

async function handleDelete(row: SysRole) {
  await ElMessageBox.confirm(`确认删除角色「${row.name}」？`, "提示", {
    type: "warning"
  });
  const res = await deleteRole(row.id);
  ElMessage({
    message: res.message || "删除成功",
    type: res.success ? "success" : "error"
  });
  if (res.success) {
    loadData();
    await refreshAuthAndRoutes();
  }
}

const permVisible = ref(false);
const permRoleId = ref(0);
const permRoleName = ref("");
const menuTree = ref<SysMenu[]>([]);
const treeRef = ref<any>(null);

async function openPerm(row: SysRole) {
  permRoleId.value = row.id;
  permRoleName.value = row.name;
  const [treeRes, checkedRes] = await Promise.all([
    getMenuTree(),
    getRoleMenus(row.id)
  ]);
  if (treeRes.success) menuTree.value = treeRes.data;
  permVisible.value = true;
  setTimeout(() => {
    treeRef.value?.setCheckedKeys(
      checkedRes.success ? checkedRes.data : [],
      false
    );
  }, 0);
}

async function submitPerm() {
  const keys = (treeRef.value?.getCheckedKeys() || []).map(Number);
  const res = await assignRoleMenus(permRoleId.value, keys);
  ElMessage({
    message: res.message || "保存成功",
    type: res.success ? "success" : "error"
  });
  if (res.success) {
    permVisible.value = false;
    loadData();
    await refreshAuthAndRoutes();
  }
}

onMounted(loadData);
</script>

<template>
  <div class="p-4">
    <el-form inline class="mb-2">
      <el-form-item label="角色名称/标识">
        <el-input
          v-model="query.name"
          placeholder="请输入"
          clearable
          @keyup.enter="loadData"
        />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" @click="loadData">查询</el-button>
        <el-button @click="resetQuery">重置</el-button>
      </el-form-item>
    </el-form>

    <el-button
      v-perms="'system:role:add'"
      type="primary"
      class="mb-2"
      @click="openAdd"
    >
      新增角色
    </el-button>

    <el-table
      v-loading="loading"
      :data="tableData"
      row-key="id"
      border
      style="width: 100%"
    >
      <el-table-column prop="id" label="ID" width="70" />
      <el-table-column prop="code" label="角色标识" min-width="120" />
      <el-table-column prop="name" label="角色名称" min-width="140" />
      <el-table-column prop="remark" label="备注" min-width="200" />
      <el-table-column label="状态" width="100">
        <template #default="{ row }">
          <el-tag :type="row.status === 1 ? 'success' : 'info'" size="small">
            {{ row.status === 1 ? "启用" : "禁用" }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="240" fixed="right">
        <template #default="{ row }">
          <el-button
            v-perms="'system:role:edit'"
            link
            type="primary"
            :disabled="row.id === 1"
            @click="openEdit(row)"
          >
            编辑
          </el-button>
          <el-button
            link
            type="primary"
            :disabled="row.id === 1"
            @click="openPerm(row)"
          >
            分配权限
          </el-button>
          <el-button
            v-perms="'system:role:delete'"
            link
            type="danger"
            :disabled="row.id === 1"
            @click="handleDelete(row)"
          >
            删除
          </el-button>
        </template>
      </el-table-column>
    </el-table>

    <div class="flex justify-end mt-3">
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

    <el-dialog v-model="dialogVisible" :title="dialogTitle" width="480px">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="80px">
        <el-form-item label="角色标识" prop="code">
          <el-input
            v-model="form.code"
            :disabled="!!form.id"
            placeholder="如 admin"
          />
        </el-form-item>
        <el-form-item label="角色名称" prop="name">
          <el-input v-model="form.name" placeholder="如 超级管理员" />
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="form.remark" type="textarea" :rows="2" />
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

    <el-dialog
      v-model="permVisible"
      :title="`分配权限 - ${permRoleName}`"
      width="520px"
    >
      <el-tree
        ref="treeRef"
        :data="menuTree"
        node-key="id"
        show-checkbox
        default-expand-all
        :props="{ label: 'label', children: 'children' }"
      />
      <template #footer>
        <el-button @click="permVisible = false">取消</el-button>
        <el-button type="primary" @click="submitPerm">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>
