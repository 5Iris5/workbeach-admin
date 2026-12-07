/**
 * 表单设计器控件默认值定义（迁移自 xinhui_oa report/template/component/control.js）
 * 控件/模板名称与提示文案不在此维护，统一走 locales/<lang>/feature/template.yaml 的 controlNames 与 *Tip 词条
 */
export interface ControlTemplate {
  type: string;
  name?: string;
  [key: string]: any;
}

/** 单控件 */
const single: ControlTemplate[] = [
  {
    id: "",
    type: "input",
    label: "",
    tips: "",
    required: true,
    print: false,
    editable: true
  },
  {
    id: "",
    type: "textarea",
    label: "",
    tips: "",
    required: false,
    print: false,
    editable: true
  },
  {
    id: "",
    type: "number",
    label: "",
    tips: "",
    unit: "kg",
    decimal: 2,
    required: false,
    print: false,
    uppercase: false,
    editable: true
  },
  {
    id: "",
    type: "select",
    label: "",
    tips: "",
    option: [
      { id: "", label: "选项1" },
      { id: "", label: "选项2" },
      { id: "", label: "选项3" }
    ],
    required: false,
    print: false,
    editable: true
  },
  {
    id: "",
    type: "checkbox",
    label: "",
    tips: "",
    option: [
      { id: "", label: "选项1" },
      { id: "", label: "选项2" },
      { id: "", label: "选项3" }
    ],
    required: false,
    print: false,
    editable: true
  },
  {
    id: "",
    type: "date",
    label: "",
    tips: "",
    dateType: [
      { format: "YYYY-MM-DD", value: "年-月-日" },
      { format: "YYYY-MM-DD HH:mm", value: "年-月-日  时：分" },
      { format: "YYYY-MM", value: "年-月" },
      { format: "YYYY-MM-DD a", value: "年-月-日 上午/下午" }
    ],
    format: "YYYY-MM-DD",
    required: false,
    print: false,
    editable: true
  },
  {
    id: "",
    type: "dateRange",
    labels: ["", ""],
    tips: "",
    dateType: [
      { format: "YYYY-MM-DD", value: "年-月-日" },
      { format: "YYYY-MM-DD HH:mm", value: "年-月-日  时：分" },
      { format: "YYYY-MM", value: "年-月" },
      { format: "YYYY-MM-DD a", value: "年-月-日 上午/下午" }
    ],
    format: "YYYY-MM-DD",
    required: false,
    print: false,
    editable: true
  },
  {
    id: "",
    type: "note",
    // 说明文字无 label/required 属性
    tips: "",
    print: false,
    editable: true
  },
  {
    id: "",
    type: "picture",
    label: "",
    tips: "",
    limit: 9,
    required: false,
    print: false,
    editable: true
  },
  {
    id: "",
    type: "annex",
    label: "",
    tips: "",
    limit: 9,
    required: false,
    print: false,
    editable: true
  }
];

/** 模板组（内置子控件的组合控件，画布中同时只允许存在一个） */
const multi: ControlTemplate[] = [
  {
    id: "",
    type: "group_daily",
    groups: [
      {
        type: "date",
        key: "group_date_daily",
        label: "",
        tips: "",
        format: "YYYY-MM-DD",
        required: true,
        print: false,
        editable: true
      },
      {
        type: "textarea",
        key: "group_textarea_today",
        label: "",
        tips: "",
        required: true,
        print: false,
        editable: true
      },
      {
        type: "textarea",
        key: "group_textarea_tomorrow",
        label: "",
        tips: "",
        required: true,
        print: false,
        editable: true
      }
    ]
  },
  {
    id: "",
    type: "group_weekly",
    groups: [
      {
        type: "weekly_dateRange",
        key: "group_dateRange_weekly",
        label: "",
        labels: ["", ""],
        tips: "",
        format: "YYYY-MM-DD",
        required: true,
        print: false,
        editable: true
      },
      {
        type: "textarea",
        key: "group_textarea_weekly_plan",
        label: "",
        tips: "",
        required: true,
        print: false,
        editable: true
      },
      {
        type: "textarea",
        key: "group_textarea_weekly_summary",
        label: "",
        tips: "",
        required: true,
        print: false,
        editable: true
      },
      {
        type: "number",
        key: "group_number_rate",
        label: "",
        tips: "",
        unit: "%",
        decimal: 0,
        required: true,
        editable: true
      },
      {
        type: "weekly_date",
        key: "group_date_finish",
        label: "",
        tips: "",
        format: "YYYY-MM-DD",
        required: true,
        print: false,
        editable: true
      },
      {
        type: "textarea",
        key: "group_textarea_next_plan",
        label: "",
        tips: "",
        required: true,
        print: false,
        editable: true
      }
    ]
  }
];

export default { single, multi };
