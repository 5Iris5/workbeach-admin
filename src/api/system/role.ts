import { http } from "@/utils/http";
import type { Result, PageResult, SysRole } from "./types";

export type RolePageParams = {
  pageNum: number;
  pageSize: number;
  name?: string;
};

export const getRoleList = () =>
  http.request<Result<SysRole[]>>("get", "/sysRole/list");

export const getRolePage = (params: RolePageParams) =>
  http.request<Result<PageResult<SysRole>>>("get", "/sysRole/page", { params });

export const addRole = (data: Partial<SysRole>) =>
  http.request<Result<SysRole>>("post", "/sysRole/add", { data });

export const editRole = (data: Partial<SysRole>) =>
  http.request<Result<SysRole>>("post", "/sysRole/edit", { data });

export const deleteRole = (id: number) =>
  http.request<Result<null>>("post", "/sysRole/delete", { data: { id } });

export const getRoleMenus = (roleId: number) =>
  http.request<Result<number[]>>("get", "/sysRole/menus", {
    params: { roleId }
  });

export const assignRoleMenus = (roleId: number, menuIds: number[]) =>
  http.request<Result<null>>("post", "/sysRole/assignMenus", {
    data: { roleId, menuIds }
  });
