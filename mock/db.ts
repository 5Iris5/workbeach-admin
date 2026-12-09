/**
 * 用户-角色-菜单统一数据源
 *
 * 注意：vite-plugin-fake-server 会把每个 mock 文件「独立打包」，普通模块级变量
 * 会在每个文件里各有一份副本，导致 login / sysUser / sysRole / asyncRoutes 之间
 * 数据不互通。因此这里把状态挂到 Node 进程的 globalThis 上做单例，所有 mock 文件
 * 读写同一份数据。dev server 运行期间数据常驻内存；重启 dev server 会恢复种子数据。
 * 可用 POST /mock/reset 恢复初始数据。
 */

export type MenuType = "dir" | "menu" | "button";

export interface SysMenu {
  id: number;
  parentId: number;
  type: MenuType;
  title: string;
  name?: string;
  path?: string;
  component?: string;
  icon?: string;
  sort: number;
  visible: boolean;
  permission?: string;
  /** 允许访问的角色 code，空数组表示所有角色 */
  roles: string[];
  remark?: string;
}

export interface SysRole {
  id: number;
  code: string;
  name: string;
  remark: string;
  status: 1 | 0;
  menuIds: number[];
}

export interface SysUser {
  id: number;
  username: string;
  nickname: string;
  avatar: string;
  password: string;
  status: 1 | 0;
  roleIds: number[];
  createdAt: string;
}

interface DbState {
  menus: SysMenu[];
  roles: SysRole[];
  users: SysUser[];
  nextMenuId: number;
  nextRoleId: number;
  nextUserId: number;
}

const GLOBAL_KEY = "__WORKBEACH_MOCK_DB__";

function seed(state: DbState) {
  state.menus = [
    {
      id: state.nextMenuId++,
      parentId: 0,
      type: "dir",
      title: "menus.pureSystem",
      path: "/system",
      icon: "ep:setting",
      sort: 10,
      visible: true,
      roles: []
    },
    {
      id: state.nextMenuId++,
      parentId: 1,
      type: "menu",
      title: "menus.pureSystemUser",
      name: "SystemUser",
      path: "/system/user",
      component: "system/user/index",
      icon: "ep:user",
      sort: 1,
      visible: true,
      roles: [],
      remark: "管理系统用户"
    },
    {
      id: state.nextMenuId++,
      parentId: 1,
      type: "menu",
      title: "menus.pureSystemRole",
      name: "SystemRole",
      path: "/system/role",
      component: "system/role/index",
      icon: "ep:user-filled",
      sort: 2,
      visible: true,
      roles: [],
      remark: "管理角色与菜单权限"
    },
    {
      id: state.nextMenuId++,
      parentId: 1,
      type: "menu",
      title: "menus.pureSystemMenu",
      name: "SystemMenu",
      path: "/system/menu",
      component: "system/menu/index",
      icon: "ep:menu",
      sort: 3,
      visible: true,
      roles: [],
      remark: "维护菜单树与按钮权限"
    }
  ];

  const buttonDefs: Array<[number, string, string]> = [
    [2, "menus.pureUserAdd", "system:user:add"],
    [2, "menus.pureUserEdit", "system:user:edit"],
    [2, "menus.pureUserDelete", "system:user:delete"],
    [2, "menus.pureUserAssignRole", "system:user:assignRole"],
    [3, "menus.pureRoleAdd", "system:role:add"],
    [3, "menus.pureRoleEdit", "system:role:edit"],
    [3, "menus.pureRoleDelete", "system:role:delete"],
    [4, "menus.pureMenuAdd", "system:menu:add"],
    [4, "menus.pureMenuEdit", "system:menu:edit"],
    [4, "menus.pureMenuDelete", "system:menu:delete"]
  ];
  buttonDefs.forEach(([parentId, title, permission], index) => {
    state.menus.push({
      id: state.nextMenuId++,
      parentId,
      type: "button",
      title,
      permission,
      sort: index + 1,
      visible: false,
      roles: []
    });
  });

  // 功能目录及子菜单（追加在按钮之后，避免影响已有菜单 id 及测试角色 menuIds）
  const featureDirId = state.nextMenuId++;
  state.menus.push(
    {
      id: featureDirId,
      parentId: 0,
      type: "dir",
      title: "menus.pureFeature",
      path: "/feature",
      icon: "ep:grid",
      sort: 5,
      visible: true,
      roles: []
    },
    {
      id: state.nextMenuId++,
      parentId: featureDirId,
      type: "menu",
      title: "menus.pureFeatureMap",
      name: "FeatureMap",
      path: "/feature/map",
      component: "feature/map/index",
      icon: "ep:map-location",
      sort: 1,
      visible: true,
      roles: [],
      remark: "地图功能演示页"
    },
    {
      id: state.nextMenuId++,
      parentId: featureDirId,
      type: "menu",
      title: "menus.pureFeatureTemplate",
      name: "FeatureTemplate",
      path: "/feature/template",
      component: "feature/template/index",
      icon: "ep:document",
      sort: 2,
      visible: true,
      roles: [],
      remark: "模板配置页"
    }
  );

  state.roles = [
    {
      id: state.nextRoleId++,
      code: "admin",
      name: "超级管理员",
      remark: "拥有全部权限，不可删除",
      status: 1,
      menuIds: state.menus.map(item => item.id)
    },
    {
      id: state.nextRoleId++,
      code: "test",
      name: "测试角色",
      remark: "只能看到用户管理，且只能新增/编辑",
      status: 1,
      menuIds: [1, 2, 5, 6]
    },
    {
      id: state.nextRoleId++,
      code: "guester",
      name: "普通用户",
      remark: "无任何系统管理权限",
      status: 1,
      menuIds: []
    }
  ];

  const now = new Date().toISOString();
  state.users = [
    {
      id: state.nextUserId++,
      username: "admin",
      nickname: "IrisLong",
      avatar: "",
      password: "admin123",
      status: 1,
      roleIds: [1],
      createdAt: now
    },
    {
      id: state.nextUserId++,
      username: "guester",
      nickname: "小林",
      avatar: "https://avatars.githubusercontent.com/u/52823142",
      password: "admin123",
      status: 1,
      roleIds: [3],
      createdAt: now
    },
    {
      id: state.nextUserId++,
      username: "tester",
      nickname: "小测",
      avatar: "https://avatars.githubusercontent.com/u/52823142",
      password: "admin123",
      status: 1,
      roleIds: [2],
      createdAt: now
    }
  ];
}

/** 进程级单例：多个 mock 文件独立打包后依然共享同一份数据 */
function state(): DbState {
  const g = globalThis as unknown as Record<string, DbState | undefined>;
  if (!g[GLOBAL_KEY]) {
    const fresh: DbState = {
      menus: [],
      roles: [],
      users: [],
      nextMenuId: 1,
      nextRoleId: 1,
      nextUserId: 1
    };
    seed(fresh);
    g[GLOBAL_KEY] = fresh;
  }
  return g[GLOBAL_KEY]!;
}

// vite-plugin-fake-server 会扫描 mock/ 下所有文件；本文件只提供数据，不注册任何路由
export default [] as const;

export function resetDb() {
  const g = globalThis as unknown as Record<string, DbState | undefined>;
  delete g[GLOBAL_KEY];
  state();
}

export function listMenus(): SysMenu[] {
  return state().menus;
}

export function findMenu(id: number): SysMenu | undefined {
  return state().menus.find(item => item.id === id);
}

export function listRoles(): SysRole[] {
  return state().roles;
}

export function findRole(id: number): SysRole | undefined {
  return state().roles.find(item => item.id === id);
}

export function listUsers(): SysUser[] {
  return state().users;
}

export function findUser(id: number): SysUser | undefined {
  return state().users.find(item => item.id === id);
}

export function findUserByUsername(username: string): SysUser | undefined {
  return state().users.find(item => item.username === username);
}

/** 从请求头 Bearer fake-token-<username> 中解析当前用户 */
export function currentUser(
  headers: Record<string, any> = {}
): SysUser | undefined {
  const auth = headers.authorization || headers.Authorization || "";
  const token = String(auth).replace(/^Bearer\s+/i, "");
  const username = token.replace(/^fake-token-/, "").replace(/-refresh$/, "");
  return findUserByUsername(username);
}

/** 用户拥有的角色 code 列表 */
export function rolesOfUser(user: SysUser): string[] {
  return user.roleIds
    .map(id => findRole(id))
    .filter((role): role is SysRole => !!role && role.status === 1)
    .map(role => role.code);
}

/** 用户拥有的按钮权限；超级管理员直接返回通配符 */
export function permissionsOfUser(user: SysUser): string[] {
  const codes = rolesOfUser(user);
  if (codes.includes("admin")) return ["*:*:*"];
  const permissions = new Set<string>();
  user.roleIds.forEach(roleId => {
    const role = findRole(roleId);
    if (!role || role.status !== 1) return;
    role.menuIds.forEach(menuId => {
      const menu = findMenu(menuId);
      if (menu?.type === "button" && menu.permission)
        permissions.add(menu.permission);
    });
  });
  return [...permissions];
}

/** 用户所有角色授权的菜单 id 并集（决定该用户能看到哪些菜单） */
export function menuIdsOfUser(user: SysUser): number[] {
  const ids = new Set<number>();
  user.roleIds.forEach(roleId => {
    const role = findRole(roleId);
    if (role && role.status === 1) role.menuIds.forEach(id => ids.add(id));
  });
  return [...ids];
}

/** 按用户角色授权的菜单生成动态路由 */
export function buildAsyncRoutes(user: SysUser): any[] {
  const allowed = new Set(menuIdsOfUser(user));
  const visibleMenus = listMenus()
    .filter(
      menu => menu.visible && menu.type !== "button" && allowed.has(menu.id)
    )
    .sort((a, b) => a.sort - b.sort || a.id - b.id);

  function toRoute(menu: SysMenu): any {
    const children = visibleMenus
      .filter(child => child.parentId === menu.id)
      .map(child => toRoute(child));
    const meta: Record<string, any> = { title: menu.title, rank: menu.sort };
    if (menu.icon) meta.icon = menu.icon;

    const route: Record<string, any> = {
      path: menu.path || `/menu-${menu.id}`
    };
    if (menu.type === "dir") {
      // 目录统一用 Layout 包裹；前端 addAsyncRoutes 会识别该标识
      route.component = "LAYOUT";
      meta.isDir = true;
    } else if (menu.type === "menu") {
      route.name = menu.name || `Menu${menu.id}`;
      if (menu.component) route.component = menu.component;
    }
    route.meta = meta;
    if (children.length) route.children = children;
    return route;
  }

  return visibleMenus
    .filter(menu => menu.parentId === 0)
    .map(menu => toRoute(menu));
}

/** 菜单树（含按钮节点），供 el-tree / el-table 使用 */
export function buildMenuTree(): any[] {
  function toNode(menu: SysMenu): any {
    const node: Record<string, any> = {
      id: menu.id,
      parentId: menu.parentId,
      type: menu.type,
      label: menu.title,
      title: menu.title,
      sort: menu.sort,
      visible: menu.visible,
      roles: menu.roles,
      permission: menu.permission,
      icon: menu.icon,
      path: menu.path,
      component: menu.component,
      name: menu.name,
      remark: menu.remark
    };
    const children = listMenus()
      .filter(child => child.parentId === menu.id)
      .sort((a, b) => a.sort - b.sort || a.id - b.id)
      .map(child => toNode(child));
    if (children.length) node.children = children;
    return node;
  }
  return listMenus()
    .filter(menu => menu.parentId === 0)
    .sort((a, b) => a.sort - b.sort || a.id - b.id)
    .map(menu => toNode(menu));
}

/** 可选组件白名单：必须是项目里真实存在的视图文件（label 为 i18n key，前端展示时转换） */
export const componentOptions = [
  { value: "system/user/index", label: "menus.pureComponentUser" },
  { value: "system/role/index", label: "menus.pureComponentRole" },
  { value: "system/menu/index", label: "menus.pureComponentMenu" },
  { value: "feature/map/index", label: "menus.pureComponentMap" },
  { value: "feature/template/index", label: "menus.pureComponentTemplate" }
];

function collectChildrenIds(id: number): number[] {
  const ids = [id];
  listMenus()
    .filter(menu => menu.parentId === id)
    .forEach(child => ids.push(...collectChildrenIds(child.id)));
  return ids;
}

export const db = {
  listMenus,
  findMenu,
  listRoles,
  findRole,
  listUsers,
  findUser,
  findUserByUsername,
  currentUser,
  rolesOfUser,
  permissionsOfUser,
  menuIdsOfUser,
  buildAsyncRoutes,
  buildMenuTree,
  componentOptions,
  resetDb,

  addUser(data: Partial<SysUser>) {
    const s = state();
    if (s.users.some(item => item.username === data.username)) return null;
    const user: SysUser = {
      id: s.nextUserId++,
      username: data.username || "",
      nickname: data.nickname || data.username || "",
      avatar: data.avatar || "https://avatars.githubusercontent.com/u/52823142",
      password: data.password || "admin123",
      status: data.status ?? 1,
      roleIds: data.roleIds || [],
      createdAt: new Date().toISOString()
    };
    s.users.push(user);
    return user;
  },

  editUser(id: number, data: Partial<SysUser>) {
    const user = findUser(id);
    if (!user) return null;
    if (
      data.username &&
      data.username !== user.username &&
      state().users.some(item => item.username === data.username)
    )
      return null;
    Object.assign(user, {
      nickname: data.nickname ?? user.nickname,
      avatar: data.avatar ?? user.avatar,
      password: data.password ?? user.password,
      status: data.status ?? user.status,
      roleIds: data.roleIds ?? user.roleIds
    });
    return user;
  },

  deleteUser(id: number) {
    if (id === 1) return false;
    const users = state().users;
    const index = users.findIndex(item => item.id === id);
    if (index === -1) return false;
    users.splice(index, 1);
    return true;
  },

  assignRoles(userId: number, roleIds: number[]) {
    const user = findUser(userId);
    if (!user || userId === 1) return false;
    user.roleIds = roleIds;
    return true;
  },

  addRole(data: Partial<SysRole>) {
    const s = state();
    if (s.roles.some(item => item.code === data.code)) return null;
    const role: SysRole = {
      id: s.nextRoleId++,
      code: data.code || "",
      name: data.name || data.code || "",
      remark: data.remark || "",
      status: data.status ?? 1,
      menuIds: data.menuIds || []
    };
    s.roles.push(role);
    return role;
  },

  editRole(id: number, data: Partial<SysRole>) {
    const role = findRole(id);
    if (!role) return null;
    if (
      data.code &&
      data.code !== role.code &&
      state().roles.some(item => item.code === data.code)
    )
      return null;
    Object.assign(role, {
      name: data.name ?? role.name,
      remark: data.remark ?? role.remark,
      status: data.status ?? role.status,
      menuIds: data.menuIds ?? role.menuIds
    });
    return role;
  },

  deleteRole(id: number) {
    if (id === 1) return false;
    const s = state();
    const index = s.roles.findIndex(item => item.id === id);
    if (index === -1) return false;
    s.roles.splice(index, 1);
    s.users.forEach(user => {
      user.roleIds = user.roleIds.filter(roleId => roleId !== id);
    });
    return true;
  },

  assignMenus(roleId: number, menuIds: number[]) {
    const role = findRole(roleId);
    if (!role) return false;
    role.menuIds = menuIds;
    return true;
  },

  addMenu(data: Partial<SysMenu>) {
    const s = state();
    const menu: SysMenu = {
      id: s.nextMenuId++,
      parentId: data.parentId ?? 0,
      type: data.type || "menu",
      title: data.title || "",
      name: data.name,
      path: data.path,
      component: data.component,
      icon: data.icon,
      sort: data.sort ?? 99,
      visible: data.visible ?? true,
      permission: data.permission,
      roles: data.roles || [],
      remark: data.remark
    };
    s.menus.push(menu);
    return menu;
  },

  editMenu(id: number, data: Partial<SysMenu>) {
    const menu = findMenu(id);
    if (!menu) return null;
    Object.assign(menu, data);
    return menu;
  },

  deleteMenu(id: number) {
    const s = state();
    const ids = collectChildrenIds(id);
    s.menus = s.menus.filter(menu => !ids.includes(menu.id));
    s.roles.forEach(role => {
      role.menuIds = role.menuIds.filter(menuId => !ids.includes(menuId));
    });
    return true;
  }
};
