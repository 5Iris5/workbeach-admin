/**
 * 权限变更后的会话刷新工具
 * 角色/菜单改动后，localStorage 里的 roles/permissions 与动态路由都会过期，
 * 这里统一重新拉取用户信息并重建路由，避免"改了权限要重新登录才生效"。
 */
import { getUserInfoApi } from "@/api/user";
import { router, resetRouter } from "@/router";
import { initRouter } from "@/router/utils";
import { useUserStoreHook } from "@/store/modules/user";
import { userKey } from "@/utils/auth";
import { storageLocal } from "@pureadmin/utils";

export async function refreshUserPermission() {
  const res = await getUserInfoApi();
  if (!res?.success) return false;

  const { roles = [], permissions = [], nickname, avatar } = res.data;
  const userStore = useUserStoreHook();
  userStore.SET_ROLES(roles);
  userStore.SET_PERMS(permissions);
  if (nickname) userStore.SET_NICKNAME(nickname);
  if (avatar) userStore.SET_AVATAR(avatar);

  const oldInfo = storageLocal().getItem<any>(userKey) || {};
  storageLocal().setItem(userKey, {
    ...oldInfo,
    roles,
    permissions,
    nickname,
    avatar
  });
  return true;
}

/** 刷新权限并重建动态路由；成功后留在当前页，若当前页已无权限则回首页 */
export async function refreshAuthAndRoutes() {
  const success = await refreshUserPermission();
  if (!success) return false;
  // 若开启了动态路由缓存，先清空，确保重新拉取最新菜单
  storageLocal().setItem("async-routes", []);
  resetRouter();
  await initRouter();
  const allowed = router
    .getRoutes()
    .some(route => route.path === router.currentRoute.value.path);
  if (!allowed) router.replace("/");
  return true;
}
