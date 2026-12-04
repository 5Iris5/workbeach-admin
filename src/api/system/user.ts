import { http } from "@/utils/http";
import type { Result, PageResult, SysUser } from "./types";

export type UserPageParams = {
  pageNum: number;
  pageSize: number;
  username?: string;
};

export const getUserPage = (params: UserPageParams) =>
  http.request<Result<PageResult<SysUser>>>("get", "/sysUser/page", { params });

export const addUser = (data: Partial<SysUser>) =>
  http.request<Result<SysUser>>("post", "/sysUser/add", { data });

export const editUser = (data: Partial<SysUser>) =>
  http.request<Result<SysUser>>("post", "/sysUser/edit", { data });

export const deleteUser = (id: number) =>
  http.request<Result<null>>("post", "/sysUser/delete", { data: { id } });

export const assignUserRoles = (userId: number, roleIds: number[]) =>
  http.request<Result<null>>("post", "/sysUser/assignRoles", {
    data: { userId, roleIds }
  });
