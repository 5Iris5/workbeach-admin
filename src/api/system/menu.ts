import { http } from "@/utils/http";
import type { Result, SysMenu } from "./types";

export type ComponentOption = { value: string; label: string };

export const getMenuTree = () =>
  http.request<Result<SysMenu[]>>("get", "/sysMenu/tree");

export const getComponentOptions = () =>
  http.request<Result<ComponentOption[]>>("get", "/sysMenu/componentOptions");

export const addMenu = (data: Partial<SysMenu>) =>
  http.request<Result<SysMenu>>("post", "/sysMenu/add", { data });

export const editMenu = (data: Partial<SysMenu>) =>
  http.request<Result<SysMenu>>("post", "/sysMenu/edit", { data });

export const deleteMenu = (id: number) =>
  http.request<Result<null>>("post", "/sysMenu/delete", { data: { id } });
