// 登录：从统一数据源校验用户，并实时计算角色与按钮权限
import { defineFakeRoute } from "vite-plugin-fake-server/client";
import { db } from "./db";

export default defineFakeRoute([
  {
    url: "/login",
    method: "post",
    response: ({ body }) => {
      const user = db.findUserByUsername(body?.username || "");
      if (!user || user.password !== body?.password || user.status !== 1) {
        return { success: false, message: "账号或密码错误" };
      }
      return {
        success: true,
        data: {
          avatar: user.avatar,
          username: user.username,
          nickname: user.nickname,
          roles: db.rolesOfUser(user),
          permissions: db.permissionsOfUser(user),
          accessToken: `fake-token-${user.username}`,
          refreshToken: `fake-token-${user.username}-refresh`,
          expires: "2030/10/30 00:00:00"
        }
      };
    }
  },
  {
    url: "/getUserInfo",
    method: "get",
    response: request => {
      const user = db.currentUser(request.headers || {});
      if (!user) return { success: false, message: "登录已失效" };
      return {
        success: true,
        data: {
          avatar: user.avatar,
          username: user.username,
          nickname: user.nickname,
          roles: db.rolesOfUser(user),
          permissions: db.permissionsOfUser(user)
        }
      };
    }
  }
]);
