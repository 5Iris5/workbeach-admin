<template>
  <div class="menu-page">
    <el-card shadow="never" class="search-card mb-2">
      <el-form inline>
        <el-form-item label="菜单名称">
          <el-input
            v-model="query.title"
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
        <div class="table-header-left">
          <span class="table-title">菜单管理</span>
          <span class="table-tip"
            >菜单类型分为目录、菜单和按钮权限；按钮权限勾选后由角色分配</span
          >
        </div>
        <el-button
          v-perms="'system:menu:add'"
          type="primary"
          :icon="Plus"
          @click="openAdd()"
        >
          新增菜单
        </el-button>
      </div>

      <el-table
        v-loading="loading"
        :data="filteredMenuTree"
        row-key="id"
        default-expand-all
        :tree-props="{ children: 'children' }"
        style="width: 100%"
      >
        <el-table-column prop="title" label="菜单标题" min-width="200" />
        <el-table-column label="类型" width="110">
          <template #default="{ row }">
            <el-tag
              size="small"
              :type="
                row.type === 'dir'
                  ? 'warning'
                  : row.type === 'button'
                    ? 'info'
                    : 'success'
              "
            >
              {{
                row.type === "dir"
                  ? "目录"
                  : row.type === "button"
                    ? "按钮"
                    : "菜单"
              }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="path" label="路径" min-width="150" />
        <el-table-column prop="component" label="组件" min-width="160" />
        <el-table-column prop="permission" label="权限标识" min-width="170" />
        <el-table-column prop="sort" label="排序" width="80" />
        <el-table-column label="操作" width="230" fixed="right">
          <template #default="{ row }">
            <el-button
              v-perms="'system:menu:add'"
              link
              type="primary"
              :icon="Plus"
              @click="openAdd(row.id)"
            >
              新增
            </el-button>
            <el-button
              v-perms="'system:menu:edit'"
              link
              type="primary"
              :icon="EditPen"
              @click="openEdit(row)"
            >
              编辑
            </el-button>
            <el-button
              v-perms="'system:menu:delete'"
              link
              type="danger"
              :icon="Delete"
              @click="handleDelete(row)"
            >
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-dialog v-model="dialogVisible" :title="dialogTitle" width="560px">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="90px">
        <el-form-item label="类型">
          <el-radio-group v-model="form.type">
            <el-radio-button value="dir">目录</el-radio-button>
            <el-radio-button value="menu">菜单</el-radio-button>
            <el-radio-button value="button">按钮</el-radio-button>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="上级菜单">
          <el-select
            v-model="form.parentId"
            placeholder="根目录"
            style="width: 100%"
          >
            <el-option :value="0" label="根目录" />
            <el-option
              v-for="item in parentOptions"
              :key="item.value"
              :value="item.value"
              :label="item.label"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="标题" prop="title">
          <el-input v-model="form.title" placeholder="菜单显示名称" />
        </el-form-item>
        <template v-if="form.type !== 'button'">
          <el-form-item label="路由路径">
            <el-input v-model="form.path" placeholder="如 /system/user" />
          </el-form-item>
          <el-form-item label="图标">
            <el-input v-model="form.icon" placeholder="如 ep:user" />
          </el-form-item>
        </template>
        <template v-if="form.type === 'menu'">
          <el-form-item label="路由名称">
            <el-input v-model="form.name" placeholder="如 SystemUser" />
          </el-form-item>
          <el-form-item label="前端组件">
            <el-select
              v-model="form.component"
              placeholder="请选择已存在的页面"
              style="width: 100%"
            >
              <el-option
                v-for="item in componentOptions"
                :key="item.value"
                :value="item.value"
                :label="`${item.label} (${item.value})`"
              />
            </el-select>
          </el-form-item>
        </template>
        <el-form-item v-if="form.type === 'button'" label="权限标识">
          <el-input
            v-model="form.permission"
            placeholder="如 system:user:add"
          />
        </el-form-item>
        <el-form-item label="排序">
          <el-input-number v-model="form.sort" :min="0" :max="999" />
        </el-form-item>
        <el-form-item v-if="form.type !== 'button'" label="菜单">
          <el-radio-group v-model="form.visible">
            <el-radio-button :value="true">显示</el-radio-button>
            <el-radio-button :value="false">隐藏</el-radio-button>
          </el-radio-group>
        </el-form-item>
        <el-form-item v-if="form.type === 'menu'" label="缓存页面">
          <el-radio-group v-model="form.keepAlive">
            <el-radio-button :value="true">缓存</el-radio-button>
            <el-radio-button :value="false">不缓存</el-radio-button>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="允许角色">
          <el-select
            v-model="form.roles"
            multiple
            placeholder="不选表示所有角色可见"
            style="width: 100%"
          >
            <el-option
              v-for="role in roleList"
              :key="role.code"
              :value="role.code"
              :label="role.name"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="form.remark" type="textarea" :rows="2" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submitForm">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts" name="SystemMenu">
import { ref, reactive, computed, onMounted } from "vue";
import { ElMessage, ElMessageBox, type FormInstance } from "element-plus";
import {
  getMenuTree,
  getComponentOptions,
  addMenu,
  editMenu,
  deleteMenu,
  type ComponentOption
} from "@/api/system/menu";
import { getRoleList } from "@/api/system/role";
import type { SysMenu, SysRole } from "@/api/system/types";
import { refreshAuthAndRoutes } from "@/utils/permission";
import Search from "~icons/ep/search";
import RefreshLeft from "~icons/ep/refresh-left";
import Plus from "~icons/ep/plus";
import EditPen from "~icons/ep/edit-pen";
import Delete from "~icons/ep/delete";

const loading = ref(false);
const menuTree = ref<SysMenu[]>([]);
const componentOptions = ref<ComponentOption[]>([]);
const roleList = ref<SysRole[]>([]);
const query = reactive({ title: "" });

const filteredMenuTree = computed(() => {
  const keyword = query.title.trim();
  if (!keyword) return menuTree.value;
  const walk = (nodes: SysMenu[]): SysMenu[] => {
    const result: SysMenu[] = [];
    nodes.forEach(node => {
      const children = node.children?.length ? walk(node.children) : [];
      if (node.title.includes(keyword)) {
        result.push({ ...node });
      } else if (children.length) {
        result.push({ ...node, children });
      }
    });
    return result;
  };
  return walk(menuTree.value);
});

async function loadData() {
  loading.value = true;
  try {
    const [treeRes, componentRes, roleRes] = await Promise.all([
      getMenuTree(),
      getComponentOptions(),
      getRoleList()
    ]);
    if (treeRes.success) menuTree.value = treeRes.data;
    if (componentRes.success) componentOptions.value = componentRes.data;
    if (roleRes.success) roleList.value = roleRes.data;
  } finally {
    loading.value = false;
  }
}

function resetQuery() {
  query.title = "";
  loadData();
}

function flatten(
  tree: SysMenu[],
  level = 0
): { value: number; label: string }[] {
  const result: { value: number; label: string }[] = [];
  tree.forEach(item => {
    result.push({
      value: item.id,
      label: `${"— ".repeat(level)}${item.title}`
    });
    if (item.children?.length)
      result.push(...flatten(item.children, level + 1));
  });
  return result;
}

function descendantIds(menu: SysMenu): number[] {
  const ids = [menu.id];
  menu.children?.forEach(child => ids.push(...descendantIds(child)));
  return ids;
}

const parentOptions = computed(() => {
  const all = flatten(menuTree.value);
  if (!form.id) return all;
  const excluded: number[] = [];
  function find(list: SysMenu[]) {
    list.forEach(item => {
      if (item.id === form.id) excluded.push(...descendantIds(item));
      else if (item.children?.length) find(item.children);
    });
  }
  find(menuTree.value);
  return all.filter(item => !excluded.includes(item.value));
});

const dialogVisible = ref(false);
const dialogTitle = ref("新增菜单");
const formRef = ref<FormInstance>();
const form = reactive<{
  id: number | undefined;
  parentId: number;
  type: "dir" | "menu" | "button";
  title: string;
  name: string;
  path: string;
  component: string;
  icon: string;
  sort: number;
  visible: boolean;
  keepAlive: boolean;
  permission: string;
  roles: string[];
  remark: string;
}>({
  id: undefined,
  parentId: 0,
  type: "menu",
  title: "",
  name: "",
  path: "",
  component: "",
  icon: "",
  sort: 99,
  visible: true,
  keepAlive: false,
  permission: "",
  roles: [],
  remark: ""
});
const rules = {
  title: [{ required: true, message: "请输入菜单标题", trigger: "blur" }]
};

function openAdd(parentId = 0) {
  Object.assign(form, {
    id: undefined,
    parentId,
    type: parentId ? "menu" : "dir",
    title: "",
    name: "",
    path: "",
    component: "",
    icon: "",
    sort: 99,
    visible: true,
    keepAlive: false,
    permission: "",
    roles: [],
    remark: ""
  });
  dialogTitle.value = "新增菜单";
  dialogVisible.value = true;
}

function openEdit(row: SysMenu) {
  Object.assign(form, {
    id: row.id,
    parentId: row.parentId,
    type: row.type,
    title: row.title,
    name: row.name || "",
    path: row.path || "",
    component: row.component || "",
    icon: row.icon || "",
    sort: row.sort,
    visible: row.visible,
    keepAlive: !!row.keepAlive,
    permission: row.permission || "",
    roles: [...(row.roles || [])],
    remark: row.remark || ""
  });
  dialogTitle.value = "编辑菜单";
  dialogVisible.value = true;
}

async function submitForm() {
  await formRef.value?.validate();
  const payload: any = {
    id: form.id,
    parentId: form.parentId,
    type: form.type,
    title: form.title,
    sort: form.sort,
    visible: form.type === "button" ? false : form.visible,
    roles: form.roles,
    remark: form.remark
  };
  if (form.type === "menu") {
    payload.path = form.path;
    payload.name = form.name;
    payload.component = form.component;
    payload.icon = form.icon;
    payload.keepAlive = form.keepAlive;
  } else if (form.type === "dir") {
    payload.path = form.path;
    payload.icon = form.icon;
  } else {
    payload.permission = form.permission;
  }
  const res = form.id ? await editMenu(payload) : await addMenu(payload);
  ElMessage({
    message: res.message || "操作成功",
    type: res.success ? "success" : "error"
  });
  if (res.success) {
    dialogVisible.value = false;
    await loadData();
    await refreshAuthAndRoutes();
  }
}

async function handleDelete(row: SysMenu) {
  await ElMessageBox.confirm(
    `确认删除「${row.title}」及其所有子菜单？该操作会同步清理角色的菜单权限。`,
    "提示",
    { type: "warning" }
  );
  const res = await deleteMenu(row.id);
  ElMessage({ message: "删除成功", type: res.success ? "success" : "error" });
  if (res.success) {
    await loadData();
    await refreshAuthAndRoutes();
  }
}

onMounted(loadData);
</script>

<style scoped>
.menu-page {
  box-sizing: border-box;
  min-height: 100%;
  padding: 12px;
  background-color: #f2f3f5;
}

.menu-page :deep(.el-card) {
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

.menu-page :deep(.el-table th.el-table__cell) {
  background-color: #f5f7fa;
}

.table-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 14px;
}

.table-header-left {
  display: flex;
  gap: 10px;
  align-items: center;
}

.table-title {
  font-size: 15px;
  font-weight: 600;
  color: #303133;
}

.table-tip {
  font-size: 12px;
  color: #909399;
}
</style>
