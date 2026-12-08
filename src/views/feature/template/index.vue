<template>
  <div class="template-page">
    <!-- 左侧：控件/模板面板 -->
    <section class="palette-panel">
      <div class="panel-title">{{ t("feature.template.controls") }}</div>
      <div class="palette-grid">
        <div
          v-for="(item, index) in paletteList"
          :key="`${item.type}-${index}`"
          class="palette-item"
          draggable="true"
          @click="appendControl(item)"
          @dragstart="handlePaletteDragStart($event, index)"
          @dragend="resetDragState"
        >
          {{ item.name }}
        </div>
      </div>

      <div class="panel-title template-title">
        {{ t("feature.template.templates") }}
      </div>
      <div class="palette-grid">
        <div
          v-for="(item, index) in templateList"
          :key="`tpl-${item.type}-${index}`"
          :class="[
            'palette-item',
            'template-item',
            { disabled: hasTemplateOnCanvas }
          ]"
          :draggable="!hasTemplateOnCanvas"
          @click="appendControl(item, 'template')"
          @dragstart="handlePaletteDragStart($event, index, 'template')"
          @dragend="resetDragState"
        >
          {{ item.name }}
        </div>
      </div>
    </section>

    <!-- 中间：表单画布 -->
    <section
      class="canvas-panel"
      @dragover.prevent="handleCanvasDragOver"
      @drop.prevent="handleCanvasDrop"
    >
      <div v-if="!state.canvasItems.length" class="canvas-empty">
        <div class="empty-title">
          {{ t("feature.template.canvasEmptyTitle") }}
        </div>
        <div class="empty-desc">
          {{ t("feature.template.canvasEmptyDesc") }}
        </div>
      </div>

      <template v-for="(item, index) in state.canvasItems" :key="item.__id">
        <div v-if="shouldShowDropLine(index)" class="drop-indicator" />

        <div
          :class="[
            'canvas-item',
            {
              active: state.activeId === item.__id,
              dragging: isDraggingItem(item.__id)
            }
          ]"
          draggable="true"
          @click="setActive(item.__id)"
          @dragstart="handleCanvasDragStart($event, index)"
          @dragend="resetDragState"
          @dragover.prevent="handleCanvasItemDragOver($event, index)"
          @drop.prevent="handleCanvasDrop"
        >
          <div class="canvas-item__header">
            <span class="field-label">
              <span v-if="showRequired(item)" class="required-mark">*</span>
              {{ getCanvasTitle(item) }}
            </span>
            <div class="item-actions">
              <el-tooltip
                v-if="!isTemplate(item)"
                :content="t('feature.template.copy')"
                placement="top"
              >
                <el-button
                  text
                  size="small"
                  @click.stop="duplicateControl(item.__id)"
                >
                  <el-icon><DocumentCopy /></el-icon>
                </el-button>
              </el-tooltip>
              <el-tooltip
                :content="t('feature.template.delete')"
                placement="top"
              >
                <el-button
                  text
                  size="small"
                  @click.stop="removeControl(item.__id)"
                >
                  <el-icon><Delete /></el-icon>
                </el-button>
              </el-tooltip>
            </div>
          </div>

          <div class="canvas-item__body">
            <template v-if="item.type === 'input'">
              <div class="mock-input">
                <span class="placeholder">{{ getPlaceholder(item) }}</span>
              </div>
            </template>

            <template v-else-if="item.type === 'textarea'">
              <div class="mock-textarea">
                <span class="placeholder">{{ getPlaceholder(item) }}</span>
              </div>
            </template>

            <template v-else-if="item.type === 'number'">
              <div class="mock-input">
                <span class="placeholder">{{ getPlaceholder(item) }}</span>
                <span v-if="item.unit" class="suffix">{{ item.unit }}</span>
              </div>
            </template>

            <template
              v-else-if="item.type === 'select' || item.type === 'checkbox'"
            >
              <div class="option-preview">
                <div
                  v-for="(option, optionIndex) in item.option"
                  :key="optionIndex"
                  class="option-preview__row"
                >
                  <span
                    :class="[
                      'option-dot',
                      item.type === 'select' ? 'radio' : 'checkbox'
                    ]"
                  />
                  <span>{{ option.label }}</span>
                </div>
              </div>
            </template>

            <template v-else-if="item.type === 'date'">
              <div class="mock-input has-arrow">
                <span class="placeholder">{{ getPlaceholder(item) }}</span>
                <span class="arrow">▼</span>
              </div>
            </template>

            <template v-else-if="item.type === 'dateRange'">
              <div class="range-preview">
                <template
                  v-for="(rangeLabel, rangeIndex) in item.labels"
                  :key="rangeIndex"
                >
                  <div class="range-label">{{ rangeLabel }}</div>
                  <div class="mock-input has-arrow">
                    <span class="placeholder">{{ getPlaceholder(item) }}</span>
                    <span class="arrow">▼</span>
                  </div>
                </template>
              </div>
            </template>

            <template v-else-if="item.type === 'note'">
              <div class="note-preview">{{ item.tips }}</div>
            </template>

            <template
              v-else-if="item.type === 'picture' || item.type === 'annex'"
            >
              <div class="upload-preview">
                <span class="upload-icon">+</span>
                <span>{{ getPlaceholder(item) }}</span>
              </div>
            </template>

            <!-- 模板组：画布展示内置子控件属性（label 左 / tips 右） -->
            <template v-else-if="isTemplate(item)">
              <div class="group-body">
                <div
                  v-for="(groupItem, groupIndex) in item.groups"
                  :key="`${groupItem.type}-${groupItem.key || groupIndex}`"
                  class="group-row"
                >
                  <div class="group-row__label">
                    <span v-if="groupItem.required" class="required-mark"
                      >*</span
                    >
                    <span>{{ groupItem.label }}</span>
                    <template
                      v-if="
                        Array.isArray(groupItem.labels) &&
                        groupItem.labels.length
                      "
                    >
                      <template
                        v-for="(rangeLabel, rangeIndex) in groupItem.labels"
                        :key="rangeIndex"
                      >
                        <span v-if="rangeIndex > 0" class="group-row__sep" />
                        <span class="group-row__tag">{{ rangeLabel }}</span>
                      </template>
                    </template>
                  </div>
                  <div class="group-row__tips">{{ groupItem.tips }}</div>
                </div>
              </div>
            </template>
          </div>
        </div>
      </template>

      <div
        v-if="
          state.canvasItems.length &&
          shouldShowDropLine(state.canvasItems.length)
        "
        class="drop-indicator"
      />
    </section>

    <!-- 右侧：属性面板 -->
    <section class="prop-panel">
      <!-- 单控件：属性配置 -->
      <template v-if="selectedControl && !isTemplate(selectedControl)">
        <div class="config-header">
          <span>{{ getTypeName(selectedControl.type) }}</span>
        </div>

        <div class="config-body">
          <template v-if="selectedControl.type === 'input'">
            <div class="config-block">
              <div class="config-label">
                {{ t("feature.template.title") }}
              </div>
              <el-input
                v-model="selectedControl.label"
                maxlength="50"
                show-word-limit
              />
            </div>
            <div class="config-block">
              <div class="config-label">
                {{ t("feature.template.tipsText") }}
              </div>
              <el-input
                v-model="selectedControl.tips"
                maxlength="50"
                show-word-limit
              />
            </div>
          </template>

          <template v-else-if="selectedControl.type === 'textarea'">
            <div class="config-block">
              <div class="config-label">
                {{ t("feature.template.title") }}
              </div>
              <el-input
                v-model="selectedControl.label"
                maxlength="50"
                show-word-limit
              />
            </div>
            <div class="config-block">
              <div class="config-label">
                {{ t("feature.template.tipsText") }}
              </div>
              <el-input
                v-model="selectedControl.tips"
                type="textarea"
                :rows="4"
                maxlength="200"
                show-word-limit
              />
            </div>
          </template>

          <template v-else-if="selectedControl.type === 'number'">
            <div class="config-block">
              <div class="config-label">
                {{ t("feature.template.title") }}
              </div>
              <el-input
                v-model="selectedControl.label"
                maxlength="50"
                show-word-limit
              />
            </div>
            <div class="config-block">
              <div class="config-label">
                {{ t("feature.template.tipsText") }}
              </div>
              <el-input
                v-model="selectedControl.tips"
                maxlength="50"
                show-word-limit
              />
            </div>
            <div class="config-block">
              <div class="config-label">
                {{ t("feature.template.unit") }}
              </div>
              <el-input
                v-model="selectedControl.unit"
                maxlength="50"
                show-word-limit
              />
            </div>
            <div class="config-block">
              <div class="config-label">
                {{ t("feature.template.decimalPlaces") }}
              </div>
              <el-input-number
                v-model="selectedControl.decimal"
                :min="0"
                :max="10"
                controls-position="right"
              />
            </div>
          </template>

          <template
            v-else-if="
              selectedControl.type === 'select' ||
              selectedControl.type === 'checkbox'
            "
          >
            <div class="config-block">
              <div class="config-label">
                {{ t("feature.template.title") }}
              </div>
              <el-input
                v-model="selectedControl.label"
                maxlength="50"
                show-word-limit
              />
            </div>
            <div class="config-block">
              <div class="config-label">
                {{ t("feature.template.tipsText") }}
              </div>
              <el-input
                v-model="selectedControl.tips"
                maxlength="50"
                show-word-limit
              />
            </div>
            <div class="config-block">
              <div class="config-label">
                {{ t("feature.template.option") }}
              </div>
              <div class="option-editor">
                <div
                  v-for="(option, index) in selectedControl.option"
                  :key="option.id || index"
                  class="option-row"
                  draggable="true"
                  @dragstart="
                    handleOptionDragStart($event, selectedControl, index)
                  "
                  @dragover.prevent="handleOptionDragOver"
                  @drop.prevent="
                    handleOptionDrop($event, selectedControl, index)
                  "
                >
                  <span class="option-handle">⋮⋮</span>
                  <span
                    :class="[
                      'option-marker',
                      selectedControl.type === 'select' ? 'radio' : 'checkbox'
                    ]"
                  />
                  <el-input v-model="option.label" maxlength="50" />
                  <el-button
                    link
                    type="danger"
                    :disabled="selectedControl.option.length <= 1"
                    @click="removeOption(selectedControl, index)"
                  >
                    <el-icon><Delete /></el-icon>
                  </el-button>
                </div>
                <div class="option-actions">
                  <el-button
                    link
                    type="primary"
                    @click="addOption(selectedControl)"
                  >
                    {{ t("feature.template.addOption") }}
                  </el-button>
                  <el-button link type="primary" @click="openBatchEditDialog">
                    {{ t("feature.template.batchEdit") }}
                  </el-button>
                </div>
              </div>
            </div>
          </template>

          <template v-else-if="selectedControl.type === 'date'">
            <div class="config-block">
              <div class="config-label">
                {{ t("feature.template.title") }}
              </div>
              <el-input
                v-model="selectedControl.label"
                maxlength="50"
                show-word-limit
              />
            </div>
            <div class="config-block">
              <div class="config-label">
                {{ t("feature.template.dateType") }}
              </div>
              <el-select
                v-model="selectedDateType"
                style="width: 100%"
                :teleported="false"
                @change="syncSelectedDateType"
              >
                <el-option
                  v-for="option in selectedControl.dateType"
                  :key="option.format"
                  :label="option.value"
                  :value="option.format"
                />
              </el-select>
            </div>
            <div class="config-block">
              <div class="config-label">
                {{ t("feature.template.tipsText") }}
              </div>
              <el-input
                v-model="selectedControl.tips"
                maxlength="50"
                show-word-limit
              />
            </div>
          </template>

          <template v-else-if="selectedControl.type === 'dateRange'">
            <div class="config-block">
              <div class="config-label">
                {{ t("feature.template.title1") }}
              </div>
              <el-input
                v-model="selectedControl.labels[0]"
                maxlength="50"
                show-word-limit
              />
            </div>
            <div class="config-block">
              <div class="config-label">
                {{ t("feature.template.title2") }}
              </div>
              <el-input
                v-model="selectedControl.labels[1]"
                maxlength="50"
                show-word-limit
              />
            </div>
            <div class="config-block">
              <div class="config-label">
                {{ t("feature.template.dateType") }}
              </div>
              <el-select
                v-model="selectedDateType"
                style="width: 100%"
                :teleported="false"
                @change="syncSelectedDateType"
              >
                <el-option
                  v-for="option in selectedControl.dateType"
                  :key="option.format"
                  :label="option.value"
                  :value="option.format"
                />
              </el-select>
            </div>
            <div class="config-block">
              <div class="config-label">
                {{ t("feature.template.tipsText") }}
              </div>
              <el-input
                v-model="selectedControl.tips"
                maxlength="50"
                show-word-limit
              />
            </div>
          </template>

          <template v-else-if="selectedControl.type === 'note'">
            <div class="config-block">
              <div class="config-label">
                {{ t("feature.template.noteText") }}
              </div>
              <el-input
                v-model="selectedControl.tips"
                type="textarea"
                :rows="7"
                maxlength="200"
                show-word-limit
              />
            </div>
          </template>

          <template
            v-else-if="
              selectedControl.type === 'picture' ||
              selectedControl.type === 'annex'
            "
          >
            <div class="config-block">
              <div class="config-label">
                {{ t("feature.template.title") }}
              </div>
              <el-input
                v-model="selectedControl.label"
                maxlength="50"
                show-word-limit
              />
            </div>
            <div class="config-block">
              <div class="config-label">
                {{ t("feature.template.uploadLimit") }}
              </div>
              <el-input-number
                v-model="selectedControl.limit"
                :min="1"
                :max="9"
                controls-position="right"
              />
              <div class="config-helper">
                {{ t("feature.template.uploadLimitRange") }}
              </div>
            </div>
          </template>

          <div class="config-checks">
            <!-- 勾选项显隐由 control.ts 数据结构中是否存在对应属性决定，属性值作为初始勾选状态 -->
            <el-checkbox
              v-if="'required' in selectedControl"
              v-model="selectedControl.required"
            >
              {{ t("feature.template.required") }}
            </el-checkbox>
          </div>
        </div>
      </template>

      <!-- 模板组：顶部模板名 + 分割线，每行子控件名称（左）+ 是否必填（右） -->
      <template v-else-if="selectedControl">
        <div class="config-header">
          <span>{{ getTypeName(selectedControl.type) }}</span>
        </div>

        <div class="config-body">
          <div
            v-for="(groupItem, groupIndex) in selectedControl.groups"
            :key="groupItem.key || groupIndex"
            class="group-config-row"
          >
            <span class="group-config-row__label">{{ groupItem.label }}</span>
            <el-checkbox v-model="groupItem.required">
              {{ t("feature.template.required") }}
            </el-checkbox>
          </div>
        </div>
      </template>

      <div v-else class="prop-empty">
        <div class="prop-empty-title">
          {{ t("feature.template.noControlSelected") }}
        </div>
        <div class="prop-empty-desc">
          {{ t("feature.template.noControlSelectedDesc") }}
        </div>
      </div>
    </section>

    <!-- 批量编辑选项弹窗（单选框/多选框）：每行文本对应一个选项 -->
    <el-dialog
      v-model="batchEditState.visible"
      :title="batchEditState.title"
      width="420px"
      append-to-body
      :close-on-click-modal="false"
      class="batch-edit-dialog"
    >
      <div class="batch-edit-tip">
        {{ t("feature.template.batchEditTip") }}
      </div>
      <el-input
        v-model="batchEditState.content"
        type="textarea"
        :rows="6"
        resize="vertical"
        @input="handleBatchEditInput"
      />
      <template #footer>
        <el-button @click="batchEditState.visible = false">
          {{ t("feature.template.cancel") }}
        </el-button>
        <el-button type="primary" @click="confirmBatchEdit">
          {{ t("feature.template.ok") }}
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from "vue";
import { ElMessage } from "element-plus";
import { useI18n } from "vue-i18n";
import DocumentCopy from "~icons/ep/document-copy";
import Delete from "~icons/ep/delete";
import control from "./control";

defineOptions({
  name: "FeatureTemplate"
});

const { t } = useI18n();

/** 画布控件运行时结构：control.ts 模板数据 + __id/__source 内部标记 */
interface CanvasItem {
  __id: string;
  __source?: string;
  [key: string]: any;
}

const state = reactive({
  canvasItems: [] as CanvasItem[],
  activeId: "",
  dragSource: "",
  dragSourceIndex: -1,
  insertionIndex: null as number | null
});

let seed = 0;

/** 生成唯一 id（控件/选项新增与复制时使用） */
const compact = () => `${Date.now().toString(36)}${(seed++).toString(36)}`;

// 控件/模板名称：locales/<lang>/feature/template.yaml 的 controlNames 与
// control.ts 的 type/key 一一对应，跟随系统语言实时刷新
function getTypeName(type: string, fallback = "") {
  const key = `feature.template.controlNames.${type}`;
  const name = t(key);
  return name === key ? fallback || type : name;
}

// 取语言包中通用提示文案（enterTip 请输入/selectTip 请选择/uploadTip 请上传）
function getLangText(key: string) {
  if (!key) return "";
  const path = `feature.template.${key}`;
  const text = t(path);
  return text === path ? "" : text;
}

// 控件类型与默认提示文案（语言包 *Tip 通用文案 key）的映射，tips 为空时使用
const TIPS_KEY_MAP: Record<string, string> = {
  input: "enterTip",
  textarea: "enterTip",
  number: "enterTip",
  select: "selectTip",
  checkbox: "selectTip",
  date: "selectTip",
  dateRange: "selectTip",
  picture: "uploadTip",
  annex: "uploadTip",
  note: "enterTip",
  // 模板组内部子控件类型
  weekly_date: "selectTip",
  weekly_dateRange: "selectTip"
};

// 画布标题：直接取 label（新增时已锁定当前语言初始值；属性面板清空后画布同步显示为空）
function getCanvasTitle(item: CanvasItem) {
  return item.label || "";
}

// 画布占位文字：新增时已按当前语言锁定为固定值（见 insertNewControl），直接取 tips
function getPlaceholder(item: CanvasItem) {
  return item.tips || "";
}

// 日期区间子标题默认值（新增控件时锁定，见 insertNewControl）
const dateRangeLabels = computed(() => [
  t("feature.template.dateRangeLabels.start"),
  t("feature.template.dateRangeLabels.end")
]);

// 单选框/多选框默认选项文字（control.ts 默认 3 个选项，按索引对应；
// 索引超出词条范围时回退 control.ts 自带 label）
const optionLabels = computed(() =>
  [1, 2, 3].map(i => t(`feature.template.optionLabels.option${i}`))
);

// 日期类型显示值（control.ts 每个日期控件默认 4 种类型，按索引对应）
const dateTypeValues = computed(() =>
  [1, 2, 3, 4].map(i => t(`feature.template.dateTypeValues.type${i}`))
);

// 左侧控件列表：名称取语言包 controlNames（key 为 control.ts 的 type）
const paletteList = computed(() =>
  control.single.map(item => ({
    type: item.type,
    name: getTypeName(item.type, item.name ?? "")
  }))
);

// 左侧模板列表：名称取语言包 controlNames（key 为 control.ts 的 type）
const templateList = computed(() =>
  control.multi.map(item => ({
    type: item.type,
    name: getTypeName(item.type, item.name ?? "")
  }))
);

// 是否为模板组控件
function isTemplate(item: CanvasItem) {
  return (
    item.__source === "template" ||
    (!!item.type && item.type.startsWith("group_"))
  );
}

// 模板组在画布中同时只允许存在一个
const hasTemplateOnCanvas = computed(() =>
  state.canvasItems.some(item => isTemplate(item))
);

// 必填星号：模板组不展示，说明文字无必填概念
function showRequired(item: CanvasItem) {
  return !isTemplate(item) && item.type !== "note" && !!item.required;
}

// 当前选中的画布控件
const selectedControl = computed(
  () => state.canvasItems.find(item => item.__id === state.activeId) || null
);

// 日期类型选择值，跟随选中控件回显，变更时同步回控件的 format
const selectedDateType = ref("");
watch(
  selectedControl,
  value => {
    if (!value?.dateType?.length) {
      selectedDateType.value = "";
      return;
    }
    selectedDateType.value = value.format || value.dateType[0].format || "";
  },
  { immediate: true }
);

function syncSelectedDateType(format: string) {
  if (!selectedControl.value?.dateType?.length) {
    return;
  }
  selectedControl.value.format = format || "";
}

// 新增选项：id 通过 compact() 生成唯一值，label 默认留空等待手动填写
function addOption(target: CanvasItem) {
  if (!Array.isArray(target.option)) {
    target.option = [];
  }
  target.option.push({ id: compact(), label: "" });
}

function removeOption(target: CanvasItem, index: number) {
  if (!Array.isArray(target.option) || target.option.length <= 1) {
    return;
  }
  target.option.splice(index, 1);
}

// 批量编辑选项弹窗（单选框/多选框）：textarea 每行文本对应一个选项
const batchEditState = reactive({
  visible: false,
  title: "",
  content: ""
});

// 批量编辑时每一项（每行）最多 50 个字符
const MAX_BATCH_EDIT_LINE_LENGTH = 50;

// 输入时逐行截断超长文本
function handleBatchEditInput(value: string) {
  batchEditState.content = String(value ?? "")
    .split("\n")
    .map(line => line.slice(0, MAX_BATCH_EDIT_LINE_LENGTH))
    .join("\n");
}

// 打开弹窗：标题取「控件类型名-批量编辑」，当前选项 label 按行拼接回显
function openBatchEditDialog() {
  const target = selectedControl.value;
  if (!target || !Array.isArray(target.option)) {
    return;
  }
  batchEditState.title = `${getTypeName(target.type)}-${t(
    "feature.template.batchEdit"
  )}`;
  batchEditState.content = target.option.map(option => option.label).join("\n");
  batchEditState.visible = true;
}

// 确定批量编辑：按行拆分并剔除空行，重建选项列表（id 重新生成唯一值，label 锁定文本）
function confirmBatchEdit() {
  const target = selectedControl.value;
  if (target && Array.isArray(target.option)) {
    const lines = batchEditState.content
      .split("\n")
      .map(line => line.trim())
      .filter(line => line !== "");
    target.option = lines.map(label => ({ id: compact(), label }));
  }
  batchEditState.visible = false;
}

// 选项拖拽排序
let optionDragSource = { target: null as CanvasItem | null, fromIndex: -1 };

function handleOptionDragStart(
  event: DragEvent,
  target: CanvasItem,
  index: number
) {
  optionDragSource = { target, fromIndex: index };
  event.dataTransfer.effectAllowed = "move";
}

function handleOptionDragOver(event: DragEvent) {
  event.dataTransfer.dropEffect = "move";
}

function handleOptionDrop(
  event: DragEvent,
  target: CanvasItem,
  toIndex: number
) {
  if (
    optionDragSource.target !== target ||
    optionDragSource.fromIndex === -1 ||
    optionDragSource.fromIndex === toIndex
  ) {
    return;
  }
  const [moved] = target.option.splice(optionDragSource.fromIndex, 1);
  target.option.splice(toIndex, 0, moved);
  optionDragSource = { target: null, fromIndex: -1 };
}

function setActive(id: string) {
  state.activeId = id;
}

// 深拷贝控件默认值，避免直接改动 control.ts 源数据
function hydrateControl(source: Record<string, any>): CanvasItem {
  return {
    ...JSON.parse(JSON.stringify(source)),
    __id: `${source.type}-${Date.now()}-${++seed}`
  };
}

// 去除 __id/__source 内部标记后的控件副本
function exportControl(item: CanvasItem): CanvasItem {
  const next = JSON.parse(JSON.stringify(item));
  delete next.__id;
  delete next.__source;
  return next;
}

function appendControl(
  source: { type: string; name?: string },
  sourceType = "palette"
) {
  if (sourceType === "template" && hasTemplateOnCanvas.value) {
    ElMessage.warning(t("feature.template.templateExists"));
    return;
  }
  insertNewControl(source, state.canvasItems.length, sourceType);
}

function insertNewControl(
  source: { type: string; name?: string },
  index: number,
  sourceType = "palette"
) {
  // 左侧列表项仅含 type/name，需按 type 回源 control.ts 取完整默认控件对象（label/tips/option 等属性）
  const fullSource =
    (sourceType === "template" ? control.multi : control.single).find(
      item => item.type === source.type
    ) || source;
  const item = hydrateControl(fullSource);
  // 每次新增（拖入/点击添加）控件时自动生成唯一 id，随表单数据保存
  item.id = compact();
  if (sourceType === "template") {
    item.__source = "template";
  }
  // 新增动作结束时锁定当前语言：label/tips 为空则取语言包 controlNames / *Tip
  // 对应文案写入控件，之后不再跟随语言切换变化
  if (!item.label) {
    item.label = getTypeName(item.type, item.name ?? "");
  }
  if (typeof item.tips === "string" && !item.tips) {
    item.tips = getLangText(TIPS_KEY_MAP[item.type]);
  }
  // dateRange 子标题（labels 数组）同样在新增动作结束时锁定：为空的项取
  // 当前语言 dateRangeLabels 常量，之后不再跟随语言切换变化
  if (Array.isArray(item.labels)) {
    item.labels = item.labels.map(
      (label, labelIndex) => label || dateRangeLabels.value[labelIndex] || ""
    );
  }
  // 模板组子控件同样在新增动作结束时锁定语言：label 取语言包中与 groups 内
  // key 同名的词条；labels 为空项取当前语言 dateRangeLabels；tips 为空按类型取通用文案
  if (Array.isArray(item.groups)) {
    item.groups.forEach(sub => {
      if (!sub.label) {
        sub.label = getTypeName(sub.key, sub.name ?? "");
      }
      if (Array.isArray(sub.labels)) {
        sub.labels = sub.labels.map(
          (label, labelIndex) =>
            label || dateRangeLabels.value[labelIndex] || ""
        );
      }
      if (typeof sub.tips === "string" && !sub.tips) {
        sub.tips = getLangText(TIPS_KEY_MAP[sub.type]);
      }
    });
  }
  // 单控件：默认选项文字（option.label）与日期类型显示值（dateType.value）在新增动作
  // 结束时按索引锁定为当前语言常量，之后不再跟随语言切换变化
  if (sourceType !== "template") {
    // 单选框/多选框：option 每项生成唯一 id（与新增选项 addOption 一致），
    // label 按索引锁定为当前语言常量
    if (Array.isArray(item.option)) {
      item.option = item.option.map((option, optionIndex) => ({
        ...option,
        id: compact(),
        label: optionLabels.value[optionIndex] || option.label
      }));
    }
    if (Array.isArray(item.dateType)) {
      item.dateType = item.dateType.map((dateItem, typeIndex) => ({
        ...dateItem,
        value: dateTypeValues.value[typeIndex] || dateItem.value
      }));
    }
  }
  state.canvasItems.splice(index, 0, item);
  state.activeId = item.__id;
}

function duplicateControl(id: string) {
  const index = state.canvasItems.findIndex(item => item.__id === id);
  if (index < 0) {
    return;
  }
  const item = state.canvasItems[index];
  if (isTemplate(item)) {
    ElMessage.warning(t("feature.template.templateNoCopy"));
    return;
  }
  const clone = hydrateControl(exportControl(item));
  // 复制本质是新增控件，重新生成 id，避免与原控件 id 重复
  clone.id = compact();
  // 单选框/多选框：option 每项 id 同样重新生成，保证同表单内选项 id 唯一
  if (Array.isArray(clone.option)) {
    clone.option = clone.option.map(option => ({
      ...option,
      id: compact()
    }));
  }
  state.canvasItems.splice(index + 1, 0, clone);
  state.activeId = clone.__id;
}

function removeControl(id: string) {
  const index = state.canvasItems.findIndex(item => item.__id === id);
  if (index < 0) {
    return;
  }
  state.canvasItems.splice(index, 1);
  if (state.activeId === id) {
    const fallback = state.canvasItems[index] || state.canvasItems[index - 1];
    state.activeId = fallback?.__id || "";
  }
}

function handlePaletteDragStart(
  event: DragEvent,
  index: number,
  sourceType = "palette"
) {
  state.dragSource = sourceType;
  state.dragSourceIndex = index;
  state.insertionIndex = state.canvasItems.length;
  event.dataTransfer.effectAllowed = "copy";
}

function handleCanvasDragStart(event: DragEvent, index: number) {
  state.dragSource = "canvas";
  state.dragSourceIndex = index;
  state.insertionIndex = index;
  event.dataTransfer.effectAllowed = "move";
}

function handleCanvasDragOver() {
  if (!state.canvasItems.length) {
    state.insertionIndex = 0;
    return;
  }
  if (state.insertionIndex === null) {
    state.insertionIndex = state.canvasItems.length;
  }
}

function handleCanvasItemDragOver(event: DragEvent, index: number) {
  const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
  const isUpperHalf = event.clientY < rect.top + rect.height / 2;
  state.insertionIndex = isUpperHalf ? index : index + 1;
}

function handleCanvasDrop() {
  if (state.dragSource === "") {
    return;
  }

  if (state.dragSource === "palette" || state.dragSource === "template") {
    const sourceList =
      state.dragSource === "template" ? templateList.value : paletteList.value;
    if (state.dragSource === "template" && hasTemplateOnCanvas.value) {
      ElMessage.warning(t("feature.template.templateExists"));
      resetDragState();
      return;
    }
    const source = sourceList[state.dragSourceIndex];
    const index = state.insertionIndex ?? state.canvasItems.length;
    insertNewControl(source, index, state.dragSource);
    resetDragState();
    return;
  }

  const fromIndex = state.dragSourceIndex;
  const targetIndex = state.insertionIndex ?? state.canvasItems.length;
  if (fromIndex < 0 || fromIndex >= state.canvasItems.length) {
    resetDragState();
    return;
  }

  const movedItem = state.canvasItems[fromIndex];
  let nextIndex = targetIndex;
  if (nextIndex > fromIndex) {
    nextIndex -= 1;
  }
  if (nextIndex === fromIndex) {
    resetDragState();
    return;
  }

  state.canvasItems.splice(fromIndex, 1);
  state.canvasItems.splice(nextIndex, 0, movedItem);
  state.activeId = movedItem.__id;
  resetDragState();
}

function resetDragState() {
  state.dragSource = "";
  state.dragSourceIndex = -1;
  state.insertionIndex = null;
}

function shouldShowDropLine(index: number) {
  return state.insertionIndex === index && state.dragSource !== "";
}

function isDraggingItem(id: string) {
  return (
    state.dragSource === "canvas" &&
    state.canvasItems[state.dragSourceIndex]?.__id === id
  );
}
</script>

<style scoped lang="scss">
.template-page {
  display: flex;
  gap: 16px;
  height: calc(100vh - 120px);
  min-height: 480px;
  padding: 12px;
  background-color: #f2f3f5;

  // 左侧控件/模板面板
  .palette-panel {
    flex-shrink: 0;
    width: 21.5%;
    padding: 16px 12px;
    overflow-y: auto;
    background: #fff;
    // border-radius: 8px;

    .panel-title {
      margin-bottom: 12px;
      font-size: 14px;
      font-weight: 600;
      color: #171a1d;
    }

    .template-title {
      margin-top: 24px;
    }

    .palette-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 10px;
    }

    .palette-item {
      display: flex;
      align-items: center;
      justify-content: center;
      height: 32px;
      padding: 0 4px;
      overflow: hidden;
      font-size: 13px;
      color: #171a1d;
      white-space: nowrap;
      cursor: grab;
      user-select: none;
      background: #fff;
      border: 1px solid #dcdfe6;
      border-radius: 4px;

      &:hover {
        color: #007fff;
        border-color: #007fff;
      }

      &.disabled,
      &.disabled:hover {
        color: #c0c4cc;
        cursor: not-allowed;
        background: #f5f7fa;
        border-color: #e4e7ed;
      }
    }
  }

  // 中间画布
  .canvas-panel {
    flex: 1;
    min-width: 0;
    padding: 16px;
    overflow-y: auto;
    background: #fff;
    // border-radius: 8px;

    // 模板组内置子控件的展示样式（浅色容器 + label 左 / tips 右 行式布局）
    .group-body {
      padding: 8px;
      background: #f7f8fa;
      border-radius: 8px;

      .group-row {
        display: flex;
        gap: 12px;
        align-items: center;
        justify-content: space-between;
        padding: 9px 12px;
        font-size: 13px;

        .group-row__label {
          display: inline-flex;
          gap: 8px;
          align-items: center;
          min-width: 0;
          color: #171a1d;

          .required-mark {
            color: #f56c6c;
          }
          // 周次（日期区间）的开始/结束时间标签
          .group-row__tag {
            padding: 1px 8px;
            font-size: 12px;
            color: #4e5969;
            background: #eef1f6;
            border-radius: 4px;
          }

          .group-row__sep {
            width: 1px;
            height: 12px;
            margin: 0 -4px;
            background: #dcdfe6;
          }
        }

        .group-row__tips {
          flex-shrink: 0;
          font-size: 12px;
          color: #8c8c8c;
        }
      }
    }

    .canvas-empty {
      padding: 32px 24px;
      background: #fafbfd;
      border: 1px dashed #dcdfe6;
      border-radius: 8px;

      .empty-title {
        margin-bottom: 8px;
        font-size: 14px;
        font-weight: 600;
        color: #171a1d;
      }

      .empty-desc {
        font-size: 12px;
        color: #8c8c8c;
      }
    }

    .drop-indicator {
      height: 3px;
      margin: 6px 0;
      background: #007fff;
      border-radius: 999px;
      box-shadow: 0 0 0 3px rgb(0 127 255 / 12%);
    }

    .canvas-item {
      padding: 16px;
      margin-bottom: 12px;
      cursor: pointer;
      background: #fff;
      border: 1px solid #e4e7ed;
      border-radius: 8px;
      transition: border-color 0.2s ease;

      &:hover {
        border-color: #9ccbff;
      }

      &.active {
        border-color: #007fff;
        box-shadow: 0 0 0 2px rgb(0 127 255 / 10%);
      }

      &.dragging {
        opacity: 0.45;
      }

      .canvas-item__header {
        display: flex;
        gap: 12px;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 12px;

        .field-label {
          font-size: 14px;
          font-weight: 500;
          color: #171a1d;
        }

        .required-mark {
          margin-right: 2px;
          color: #f56c6c;
        }

        .item-actions {
          display: inline-flex;
          gap: 2px;
          align-items: center;
          opacity: 0;
          transition: opacity 0.2s ease;
        }
      }

      &:hover .item-actions,
      &.active .item-actions {
        opacity: 1;
      }
    }

    .mock-input,
    .mock-textarea,
    .note-preview,
    .upload-preview,
    .option-preview {
      background: #f5f7fa;
      border-radius: 6px;
    }

    .mock-input {
      display: flex;
      align-items: center;
      justify-content: space-between;
      min-height: 40px;
      padding: 0 12px;
      border: 1px solid #ebeef5;

      &.has-arrow .arrow {
        font-size: 12px;
        color: #a8abb2;
      }
    }

    .mock-textarea {
      min-height: 80px;
      padding: 12px;
      border: 1px solid #ebeef5;
    }

    .placeholder {
      color: #b4b7bf;
    }

    .suffix {
      font-size: 13px;
      color: #909399;
    }

    .option-preview {
      padding: 10px 12px;
      border: 1px solid #ebeef5;
    }

    .option-preview__row {
      display: flex;
      gap: 8px;
      align-items: center;
      min-height: 26px;
      font-size: 13px;
      color: #606266;
    }

    .option-dot {
      flex: 0 0 auto;
      width: 14px;
      height: 14px;
      background: #fff;
      border: 1px solid #c0c4cc;

      &.radio {
        border-radius: 50%;
      }

      &.checkbox {
        border-radius: 3px;
      }
    }

    .range-preview {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .range-label {
      font-size: 13px;
      color: #606266;
    }

    .note-preview {
      min-height: 40px;
      padding: 12px;
      font-size: 13px;
      line-height: 1.7;
      color: #606266;
      white-space: pre-wrap;
      border: 1px solid #ebeef5;
    }

    .upload-preview {
      display: flex;
      gap: 8px;
      align-items: center;
      justify-content: center;
      min-height: 80px;
      font-size: 13px;
      color: #606266;
      border: 1px dashed #dcdfe6;
    }

    .upload-icon {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 24px;
      height: 24px;
      font-size: 18px;
      color: #007fff;
      background: rgb(0 127 255 / 8%);
      border-radius: 50%;
    }
  }

  // 右侧属性面板
  .prop-panel {
    display: flex;
    flex-shrink: 0;
    flex-direction: column;
    width: 23.5%;
    overflow: hidden;
    background: #fff;
    // border-radius: 8px;

    .config-header {
      display: flex;
      gap: 12px;
      align-items: center;
      justify-content: space-between;
      padding: 14px 16px;
      font-size: 15px;
      font-weight: 600;
      color: #171a1d;
      border-bottom: 1px solid #ebeef5;
    }

    .config-body {
      flex: 1;
      padding: 16px;
      overflow-y: auto;

      .config-block {
        margin-bottom: 18px;

        .config-label {
          margin-bottom: 8px;
          font-size: 14px;
          font-weight: 600;
          color: #171a1d;
        }

        .config-helper {
          margin-top: 8px;
          font-size: 12px;
          color: #909399;
        }
      }

      .option-editor {
        display: flex;
        flex-direction: column;
        gap: 10px;

        .option-row {
          display: grid;
          grid-template-columns: 20px 16px minmax(0, 1fr) auto;
          gap: 8px;
          align-items: center;

          .option-handle {
            font-size: 14px;
            color: #909399;
            text-align: center;
            cursor: move;
          }

          .option-marker {
            width: 14px;
            height: 14px;
            background: #fff;
            border: 1px solid #c0c4cc;

            &.radio {
              border-radius: 50%;
            }

            &.checkbox {
              border-radius: 3px;
            }
          }
        }

        .option-actions {
          display: flex;
          gap: 16px;
          align-items: center;
          align-self: flex-start;
          padding-left: 28px;
        }
      }

      .config-checks {
        display: flex;
        flex-direction: column;
        gap: 14px;
        padding-top: 8px;
        border-top: 1px solid #f0f2f5;
      }

      /* 模板组属性行：子控件名称（左）+ 是否必填勾选（右） */
      .group-config-row {
        display: flex;
        gap: 12px;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 18px;

        .group-config-row__label {
          font-size: 14px;
          color: #171a1d;
        }
      }

      :deep(.el-input-number) {
        width: 100%;
      }
    }

    .prop-empty {
      padding: 16px;
      margin: 16px;
      background: #f5f7fa;
      border-radius: 8px;

      .prop-empty-title {
        margin-bottom: 8px;
        font-size: 14px;
        font-weight: 600;
        color: #171a1d;
      }

      .prop-empty-desc {
        font-size: 12px;
        line-height: 1.6;
        color: #8c8c8c;
      }
    }
  }
}
</style>

<style lang="scss">
// 批量编辑选项弹窗（append-to-body 挂载到 body，需非 scoped 样式才能生效）
.batch-edit-dialog {
  .batch-edit-tip {
    margin-bottom: 8px;
    font-size: 12px;
    line-height: 1.6;
    color: #8c8c8c;
  }
}
</style>
