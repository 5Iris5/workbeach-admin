export interface Result<T> {
  success: boolean;
  data: T;
  message?: string;
}

export interface PageResult<T> {
  list: T[];
  total: number;
}

export interface SysUser {
  id: number;
  username: string;
  nickname: string;
  avatar: string;
  status: number;
  roleIds: number[];
  createdAt: string;
}

export interface SysRole {
  id: number;
  code: string;
  name: string;
  remark: string;
  status: number;
  menuIds: number[];
}

export type MenuType = "dir" | "menu" | "button";

export interface SysMenu {
  id: number;
  parentId: number;
  type: MenuType;
  title: string;
  label?: string;
  name?: string;
  path?: string;
  component?: string;
  icon?: string;
  sort: number;
  visible: boolean;
  keepAlive?: boolean | number;
  permission?: string;
  roles: string[];
  remark?: string;
  children?: SysMenu[];
}
