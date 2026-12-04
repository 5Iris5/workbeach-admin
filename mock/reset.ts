// 演示用：把用户/角色/菜单恢复为初始种子数据
import { defineFakeRoute } from "vite-plugin-fake-server/client";
import { db } from "./db";

export default defineFakeRoute([
  {
    url: "/mock/reset",
    method: "post",
    response: () => {
      db.resetDb();
      return { success: true, data: null, message: "已恢复初始数据" };
    }
  }
]);
