<template>
  <div class="perm-panel">
    <div class="perm-header">
      <div class="perm-header-actions">
        <el-tooltip :content="t('common.save')" placement="top">
          <el-button
            link
            type="primary"
            :icon="Check"
            :loading="saving"
            @click="submit"
          />
        </el-tooltip>
        <el-tooltip :content="t('common.close')" placement="top">
          <el-button link :icon="Close" @click="emit('close')" />
        </el-tooltip>
      </div>
      <span class="perm-title">
        {{ t("system.role.permPanel.title", { name: roleName }) }}
      </span>
    </div>

    <el-input
      v-model="keyword"
      :placeholder="t('system.role.permPanel.searchPlaceholder')"
      clearable
      :prefix-icon="Search"
      class="mb-2"
    />
    <div class="perm-toolbar mb-2">
      <el-checkbox v-model="expandAll">
        {{ t("system.role.permPanel.expandCollapse") }}
      </el-checkbox>
      <el-checkbox v-model="checkAll" @change="onCheckAllChange">
        {{ t("system.role.permPanel.checkAllLabel") }}
      </el-checkbox>
      <el-checkbox v-model="linkage">
        {{ t("system.role.permPanel.linkage") }}
      </el-checkbox>
    </div>

    <div class="perm-tree">
      <el-tree
        ref="treeRef"
        v-loading="loading"
        :data="menuTree"
        node-key="id"
        show-checkbox
        :check-strictly="!linkage"
        :filter-node-method="filterNode"
        :props="{ label: 'label', children: 'children' }"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, nextTick, onMounted } from "vue";
import { useI18n } from "vue-i18n";
import { ElMessage, ElTooltip } from "element-plus";
import { getMenuTree } from "@/api/system/menu";
import { getRoleMenus, assignRoleMenus } from "@/api/system/role";
import type { SysMenu } from "@/api/system/types";
import { transformI18n } from "@/plugins/i18n";
import Search from "~icons/ep/search";
import Close from "~icons/ep/close";
import Check from "~icons/ep/check";

defineOptions({ name: "RolePermPanel" });

const { t } = useI18n();

const props = defineProps<{
  roleId: number;
  roleName: string;
}>();
const emit = defineEmits<{
  (e: "close"): void;
  (e: "saved"): void;
}>();

const loading = ref(false);
const saving = ref(false);
const menuTree = ref<SysMenu[]>([]);
const treeRef = ref<any>(null);
const keyword = ref("");
const expandAll = ref(false);
const checkAll = ref(false);
const linkage = ref(true);

watch(keyword, val => treeRef.value?.filter(val));
watch(linkage, val => {
  if (treeRef.value) treeRef.value.store.checkStrictly = !val;
});
watch(expandAll, val => {
  const tree = treeRef.value;
  if (!tree) return;
  (tree.store._getAllNodes() || []).forEach((node: any) => {
    node.expanded = val;
  });
});

const filterNode = (value: string, data: any) => {
  if (!value) return true;
  return String(data.label ?? "").includes(value);
};

/** 菜单标题可能为 i18n key（如 menus.pureSystemUser），展示前转换为当前语言 */
const translateTree = (nodes: any[]): any[] =>
  nodes.map(node => ({
    ...node,
    label: transformI18n(node.label ?? node.title),
    children: node.children?.length ? translateTree(node.children) : undefined
  }));

const onCheckAllChange = (val: boolean | string | number) => {
  const tree = treeRef.value;
  if (!tree) return;
  if (!val) {
    tree.setCheckedKeys([]);
    return;
  }
  const keys: number[] = [];
  const walk = (nodes: SysMenu[]) => {
    nodes.forEach(n => {
      keys.push(n.id);
      if (n.children?.length) walk(n.children);
    });
  };
  walk(menuTree.value);
  tree.setCheckedKeys(keys);
};

const submit = async () => {
  saving.value = true;
  try {
    const keys = (treeRef.value?.getCheckedKeys() || []).map(Number);
    const res = await assignRoleMenus(props.roleId, keys);
    ElMessage({
      message: res.message || t("common.saveSuccess"),
      type: res.success ? "success" : "error"
    });
    if (res.success) emit("saved");
  } finally {
    saving.value = false;
  }
};

onMounted(async () => {
  loading.value = true;
  try {
    const [treeRes, checkedRes] = await Promise.all([
      getMenuTree(),
      getRoleMenus(props.roleId)
    ]);
    if (treeRes.success) {
      menuTree.value = translateTree(treeRes.data);
      await nextTick();
      treeRef.value?.setCheckedKeys(
        checkedRes.success ? checkedRes.data : [],
        false
      );
    }
  } finally {
    loading.value = false;
  }
});
</script>

<style scoped>
.perm-panel {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  width: 430px;
  min-height: 420px;
  padding: 16px;
  background-color: #fff;
  border-radius: 0;
  box-shadow: 0 1px 4px rgb(0 0 0 / 6%);
}

.perm-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}

.perm-title {
  font-size: 15px;
  font-weight: 600;
  color: #303133;
}

.perm-header-actions {
  display: flex;
  align-items: center;
}

.perm-header-actions :deep(.el-button) {
  width: 28px;
  height: 28px;
  padding: 0;
  font-size: 18px;
  border-radius: 4px;
}

.perm-header-actions :deep(.el-button:hover) {
  background-color: rgb(0 0 0 / 6%);
}

.perm-toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 16px;
  align-items: center;
}

.perm-tree {
  flex: 1;
  min-height: 0;
  overflow: auto;
}
</style>
