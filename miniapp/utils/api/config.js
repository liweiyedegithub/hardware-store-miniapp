/**
 * API Configuration
 *
 * MODE options:
 *   'local'  - 本地存储（无需后端）
 *   'cloud'  - 微信云开发（已有云函数）
 *   'http'   - 自建后端服务器（将来迁移目标）
 *
 * 当前已接入本地 Express 后台。迁移到云服务器时，修改 env.js 的 activeProfile 和 production 域名。
 */
const { currentProfile } = require("./env")

module.exports = {
  mode: "http",

  http: {
    ...currentProfile,
    timeout: 10000
  }
}
