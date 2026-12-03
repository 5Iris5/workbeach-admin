// 模拟后端动态生成路由
import { defineFakeRoute } from "vite-plugin-fake-server/client";

/**
 * 系统管理：包含用户管理、角色管理、菜单管理三个子菜单
 * 子菜单暂未实现业务功能，仅挂载占位页面
 */
const systemRouter = {
  path: "/system",
  meta: {
    title: "系统管理",
    icon: "ep:setting",
    rank: 10
  },
  children: [
    {
      path: "/system/user",
      component: "system/user/index",
      name: "SystemUser",
      meta: {
        title: "用户管理",
        icon: "ep:user"
      }
    },
    {
      path: "/system/role",
      component: "system/role/index",
      name: "SystemRole",
      meta: {
        title: "角色管理",
        icon: "ep:user-filled"
      }
    },
    {
      path: "/system/menu",
      component: "system/menu/index",
      name: "SystemMenu",
      meta: {
        title: "菜单管理",
        icon: "ep:menu"
      }
    }
  ]
};

export default defineFakeRoute([
  {
    url: "/get-async-routes",
    method: "get",
    response: () => {
      return {
        success: true,
        data: [systemRouter]
      };
    }
  }
]);
