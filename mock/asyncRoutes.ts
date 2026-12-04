// 动态路由：按当前用户角色授权的菜单生成，用户-角色-菜单链路在此闭环
import { defineFakeRoute } from "vite-plugin-fake-server/client";
import { db } from "./db";

export default defineFakeRoute([
  {
    url: "/get-async-routes",
    method: "get",
    response: request => {
      const user = db.currentUser(request.headers || {});
      if (!user) return { success: true, data: [] };
      return {
        success: true,
        data: db.buildAsyncRoutes(user)
      };
    }
  }
]);
