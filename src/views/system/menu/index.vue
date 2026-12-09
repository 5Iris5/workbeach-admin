<template>
  <div class="menu-page">
    <el-card shadow="never" class="search-card mb-2">
      <el-form inline>
        <el-form-item :label="t('system.menu.searchLabel')">
          <el-input
            v-model="query.title"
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
        <div class="table-header-left">
          <span class="table-title">{{ t("system.menu.title") }}</span>
          <span class="table-tip">{{ t("system.menu.tip") }}</span>
        </div>
        <el-button
          v-perms="'system:menu:add'"
          type="primary"
          :icon="Plus"
          @click="openAdd()"
        >
          {{ t("system.menu.addMenu") }}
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
        <el-table-column
          prop="title"
          :label="t('system.menu.titleLabel')"
          min-width="200"
        >
          <template #default="{ row }">
            {{ transformI18n(row.title) }}
          </template>
        </el-table-column>
        <el-table-column :label="t('system.menu.type')" width="110">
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
                  ? t("system.menu.dir")
                  : row.type === "button"
                    ? t("system.menu.button")
                    : t("system.menu.menu")
              }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column
          prop="path"
          :label="t('system.menu.path')"
          min-width="150"
        />
        <el-table-column
          prop="component"
          :label="t('system.menu.component')"
          min-width="160"
        />
        <el-table-column
          prop="permission"
          :label="t('system.menu.permission')"
          min-width="170"
        />
        <el-table-column
          prop="sort"
          :label="t('system.menu.sort')"
          width="80"
        />
        <el-table-column :label="t('common.actions')" width="230" fixed="right">
          <template #default="{ row }">
            <el-button
              v-perms="'system:menu:add'"
              link
              type="primary"
              :icon="Plus"
              @click="openAdd(row.id)"
            >
              {{ t("common.add") }}
            </el-button>
            <el-button
              v-perms="'system:menu:edit'"
              link
              type="primary"
              :icon="EditPen"
              @click="openEdit(row)"
            >
              {{ t("common.edit") }}
            </el-button>
            <el-button
              v-perms="'system:menu:delete'"
              link
              type="danger"
              :icon="Delete"
              @click="handleDelete(row)"
            >
              {{ t("common.delete") }}
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-dialog v-model="dialogVisible" :title="dialogTitle" width="560px">
      <el-form
        ref="formRef"
        :model="form"
        :rules="rules"
        :label-width="t('system.menu.labelWidth')"
      >
        <el-form-item :label="t('system.menu.type')">
          <el-radio-group v-model="form.type">
            <el-radio-button value="dir">
              {{ t("system.menu.dir") }}
            </el-radio-button>
            <el-radio-button value="menu">
              {{ t("system.menu.menu") }}
            </el-radio-button>
            <el-radio-button value="button">
              {{ t("system.menu.button") }}
            </el-radio-button>
          </el-radio-group>
        </el-form-item>
        <el-form-item :label="t('system.menu.parentMenu')">
          <el-select
            v-model="form.parentId"
            :placeholder="t('system.menu.rootDir')"
            style="width: 100%"
          >
            <el-option :value="0" :label="t('system.menu.rootDir')" />
            <el-option
              v-for="item in parentOptions"
              :key="item.value"
              :value="item.value"
              :label="item.label"
            />
          </el-select>
        </el-form-item>
        <el-form-item :label="t('system.menu.titleLabel')" prop="title">
          <el-input
            v-model="form.title"
            :placeholder="t('system.menu.titlePlaceholder')"
          />
        </el-form-item>
        <template v-if="form.type !== 'button'">
          <el-form-item :label="t('system.menu.routePath')">
            <el-input
              v-model="form.path"
              :placeholder="t('system.menu.pathPlaceholder')"
            />
          </el-form-item>
          <el-form-item :label="t('system.menu.icon')">
            <el-input
              v-model="form.icon"
              :placeholder="t('system.menu.iconPlaceholder')"
            />
          </el-form-item>
        </template>
        <template v-if="form.type === 'menu'">
          <el-form-item :label="t('system.menu.routeName')">
            <el-input
              v-model="form.name"
              :placeholder="t('system.menu.namePlaceholder')"
            />
          </el-form-item>
          <el-form-item :label="t('system.menu.component')">
            <el-select
              v-model="form.component"
              :placeholder="t('system.menu.componentPlaceholder')"
              style="width: 100%"
            >
              <el-option
                v-for="item in componentOptions"
                :key="item.value"
                :value="item.value"
                :label="`${transformI18n(item.label)} (${item.value})`"
              />
            </el-select>
          </el-form-item>
        </template>
        <el-form-item
          v-if="form.type === 'button'"
          :label="t('system.menu.permission')"
        >
          <el-input
            v-model="form.permission"
            :placeholder="t('system.menu.permissionPlaceholder')"
          />
        </el-form-item>
        <el-form-item :label="t('system.menu.sort')">
          <el-input-number v-model="form.sort" :min="0" :max="999" />
        </el-form-item>
        <el-form-item
          v-if="form.type !== 'button'"
          :label="t('system.menu.visibleLabel')"
        >
          <el-radio-group v-model="form.visible">
            <el-radio-button :value="true">
              {{ t("system.menu.show") }}
            </el-radio-button>
            <el-radio-button :value="false">
              {{ t("system.menu.hide") }}
            </el-radio-button>
          </el-radio-group>
        </el-form-item>
        <el-form-item
          v-if="form.type === 'menu'"
          :label="t('system.menu.keepAliveLabel')"
        >
          <el-radio-group v-model="form.keepAlive">
            <el-radio-button :value="true">
              {{ t("system.menu.cache") }}
            </el-radio-button>
            <el-radio-button :value="false">
              {{ t("system.menu.noCache") }}
            </el-radio-button>
          </el-radio-group>
        </el-form-item>
        <el-form-item :label="t('system.menu.allowRoles')">
          <el-select
            v-model="form.roles"
            multiple
            :placeholder="t('system.menu.rolesPlaceholder')"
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
        <el-form-item :label="t('common.remark')">
          <el-input v-model="form.remark" type="textarea" :rows="2" />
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

<script setup lang="ts" name="SystemMenu">
import { ref, reactive, computed, onMounted } from "vue";
import { useI18n } from "vue-i18n";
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
import { transformI18n } from "@/plugins/i18n";
import Search from "~icons/ep/search";
import RefreshLeft from "~icons/ep/refresh-left";
import Plus from "~icons/ep/plus";
import EditPen from "~icons/ep/edit-pen";
import Delete from "~icons/ep/delete";

const { t } = useI18n();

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
      if (transformI18n(node.title).includes(keyword)) {
        result.push({ ...node });
      } else if (children.length) {
        result.push({ ...node, children });
      }
    });
    return result;
  };
  return walk(menuTree.value);
});

const loadData = async () => {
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
};

const resetQuery = () => {
  query.title = "";
  loadData();
};

const flatten = (
  tree: SysMenu[],
  level = 0
): { value: number; label: string }[] => {
  const result: { value: number; label: string }[] = [];
  tree.forEach(item => {
    result.push({
      value: item.id,
      label: `${"— ".repeat(level)}${transformI18n(item.title)}`
    });
    if (item.children?.length)
      result.push(...flatten(item.children, level + 1));
  });
  return result;
};

const descendantIds = (menu: SysMenu): number[] => {
  const ids = [menu.id];
  menu.children?.forEach(child => ids.push(...descendantIds(child)));
  return ids;
};

const parentOptions = computed(() => {
  const all = flatten(menuTree.value);
  if (!form.id) return all;
  const excluded: number[] = [];
  const find = (list: SysMenu[]) => {
    list.forEach(item => {
      if (item.id === form.id) excluded.push(...descendantIds(item));
      else if (item.children?.length) find(item.children);
    });
  };
  find(menuTree.value);
  return all.filter(item => !excluded.includes(item.value));
});

const dialogVisible = ref(false);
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
const dialogTitle = computed(() =>
  form.id ? t("system.menu.editMenu") : t("system.menu.addMenu")
);
const rules = computed(() => ({
  title: [
    { required: true, message: t("system.menu.titleRule"), trigger: "blur" }
  ]
}));

const openAdd = (parentId = 0) => {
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
  dialogVisible.value = true;
};

const openEdit = (row: SysMenu) => {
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
  dialogVisible.value = true;
};

const submitForm = async () => {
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
    message: res.message || t("common.operationSuccess"),
    type: res.success ? "success" : "error"
  });
  if (res.success) {
    dialogVisible.value = false;
    await loadData();
    await refreshAuthAndRoutes();
  }
};

const handleDelete = async (row: SysMenu) => {
  await ElMessageBox.confirm(
    t("system.menu.deleteConfirm", { name: row.title }),
    t("common.tip"),
    { type: "warning" }
  );
  const res = await deleteMenu(row.id);
  ElMessage({
    message: res.message || t("common.deleteSuccess"),
    type: res.success ? "success" : "error"
  });
  if (res.success) {
    await loadData();
    await refreshAuthAndRoutes();
  }
};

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
