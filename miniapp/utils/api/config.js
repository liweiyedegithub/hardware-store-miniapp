/**
 * API Configuration
 *
 * MODE options:
 *   'local'  - 本地存储（无需后端）
 *   'cloud'  - 微信云开发（已有云函数）
 *   'http'   - 自建后端服务器（将来迁移目标）
 *
 * 当前已接入本地 Express 后台。迁移到云服务器时，只需替换 baseURL 与 assetBaseURL。
 */
module.exports = {
  mode: "http",

  http: {
    baseURL: "http://192.168.0.152:3001/api/public",
    baseURLs: [
      "http://192.168.0.152:3001/api/public",
      "http://127.0.0.1:3001/api/public",
      "http://localhost:3001/api/public"
    ],
    assetBaseURL: "http://192.168.0.152:3001",
    timeout: 10000
  }
}
