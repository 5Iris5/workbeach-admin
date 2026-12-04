import { defineFakeRoute } from "vite-plugin-fake-server/client";
import { db } from "./db";

// 模拟刷新 token：从 refreshToken 中解析用户名并重新签发
export default defineFakeRoute([
  {
    url: "/refresh-token",
    method: "post",
    response: ({ body }) => {
      const token = String(body?.refreshToken || "");
      const username = token
        .replace(/^fake-token-/, "")
        .replace(/-refresh$/, "");
      if (!username || !db.findUserByUsername(username)) {
        return { success: false, data: {} };
      }
      return {
        success: true,
        data: {
          accessToken: `fake-token-${username}`,
          refreshToken: token,
          expires: "2030/10/30 23:59:59"
        }
      };
    }
  }
]);
