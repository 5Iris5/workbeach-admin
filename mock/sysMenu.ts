// 菜单管理接口
import { defineFakeRoute } from "vite-plugin-fake-server/client";
import { db } from "./db";

const ok = (data: any, message?: string) => ({ success: true, data, message });
const fail = (message: string) => ({ success: false, data: null, message });

export default defineFakeRoute([
  {
    url: "/sysMenu/tree",
    method: "get",
    response: () => ok(db.buildMenuTree())
  },
  {
    url: "/sysMenu/componentOptions",
    method: "get",
    response: () => ok(db.componentOptions)
  },
  {
    url: "/sysMenu/add",
    method: "post",
    response: ({ body }) => ok(db.addMenu(body), "新增成功")
  },
  {
    url: "/sysMenu/edit",
    method: "post",
    response: ({ body }) => {
      const menu = db.editMenu(Number(body?.id), body);
      return menu ? ok(menu, "保存成功") : fail("菜单不存在");
    }
  },
  {
    url: "/sysMenu/delete",
    method: "post",
    response: ({ body }) => ok(db.deleteMenu(Number(body?.id)), "删除成功")
  }
]);
