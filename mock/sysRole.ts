// 角色管理接口
import { defineFakeRoute } from "vite-plugin-fake-server/client";
import { db } from "./db";

const ok = (data: any, message?: string) => ({ success: true, data, message });
const fail = (message: string) => ({ success: false, data: null, message });

export default defineFakeRoute([
  {
    url: "/sysRole/list",
    method: "get",
    response: () => ok(db.listRoles().filter(role => role.status === 1))
  },
  {
    url: "/sysRole/page",
    method: "get",
    response: ({ query }) => {
      const pageNum = Number(query?.pageNum || 1);
      const pageSize = Number(query?.pageSize || 10);
      const keyword = String(query?.name || "").trim();
      const all = db
        .listRoles()
        .filter(
          role =>
            !keyword ||
            role.name.includes(keyword) ||
            role.code.includes(keyword)
        )
        .sort((a, b) => a.id - b.id);
      return ok({
        list: all.slice((pageNum - 1) * pageSize, pageNum * pageSize),
        total: all.length
      });
    }
  },
  {
    url: "/sysRole/add",
    method: "post",
    response: ({ body }) => {
      const role = db.addRole(body);
      return role ? ok(role, "新增成功") : fail("角色标识已存在");
    }
  },
  {
    url: "/sysRole/edit",
    method: "post",
    response: ({ body }) => {
      const role = db.editRole(Number(body?.id), body);
      return role ? ok(role, "保存成功") : fail("角色不存在或标识已存在");
    }
  },
  {
    url: "/sysRole/delete",
    method: "post",
    response: ({ body }) => {
      const id = Number(body?.id);
      if (id === 1) return fail("超级管理员角色不可删除");
      return db.deleteRole(id) ? ok(null, "删除成功") : fail("角色不存在");
    }
  },
  {
    url: "/sysRole/menus",
    method: "get",
    response: ({ query }) => {
      const role = db.findRole(Number(query?.roleId));
      return role ? ok(role.menuIds) : fail("角色不存在");
    }
  },
  {
    url: "/sysRole/assignMenus",
    method: "post",
    response: ({ body }) => {
      const success = db.assignMenus(
        Number(body?.roleId),
        (body?.menuIds || []).map(Number)
      );
      return success ? ok(null, "分配权限成功") : fail("角色不存在");
    }
  }
]);
