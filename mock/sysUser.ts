// 用户管理接口
import { defineFakeRoute } from "vite-plugin-fake-server/client";
import { db } from "./db";

const ok = (data: any, message?: string) => ({ success: true, data, message });
const fail = (message: string) => ({ success: false, data: null, message });

export default defineFakeRoute([
  {
    url: "/sysUser/page",
    method: "get",
    response: ({ query }) => {
      const pageNum = Number(query?.pageNum || 1);
      const pageSize = Number(query?.pageSize || 10);
      const keyword = String(query?.username || "").trim();
      const all = db
        .listUsers()
        .filter(
          user =>
            !keyword ||
            user.username.includes(keyword) ||
            user.nickname.includes(keyword)
        )
        .sort((a, b) => a.id - b.id);
      return ok({
        list: all.slice((pageNum - 1) * pageSize, pageNum * pageSize),
        total: all.length
      });
    }
  },
  {
    url: "/sysUser/add",
    method: "post",
    response: ({ body }) => {
      const user = db.addUser(body);
      return user ? ok(user, "新增成功") : fail("用户名已存在");
    }
  },
  {
    url: "/sysUser/edit",
    method: "post",
    response: ({ body }) => {
      const user = db.editUser(Number(body?.id), body);
      return user ? ok(user, "保存成功") : fail("用户不存在或用户名已存在");
    }
  },
  {
    url: "/sysUser/delete",
    method: "post",
    response: ({ body }) => {
      const id = Number(body?.id);
      if (id === 1) return fail("超级管理员不可删除");
      return db.deleteUser(id) ? ok(null, "删除成功") : fail("用户不存在");
    }
  },
  {
    url: "/sysUser/assignRoles",
    method: "post",
    response: ({ body }) => {
      const success = db.assignRoles(
        Number(body?.userId),
        (body?.roleIds || []).map(Number)
      );
      return success
        ? ok(null, "分配角色成功")
        : fail("超级管理员角色不可修改");
    }
  }
]);
