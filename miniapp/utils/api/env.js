/**
 * Miniapp API environment profiles.
 *
 * 本地联调用 local。迁移云服务器后，把 activeProfile 改为 production，
 * 并把 production 里的域名改成已备案、已配置 HTTPS、已加入微信合法域名的地址。
 */
const activeProfile = "local"

const profiles = {
  local: {
    baseURL: "http://192.168.0.152:3001/api/public",
    baseURLs: [
      "http://192.168.0.152:3001/api/public",
      "http://127.0.0.1:3001/api/public",
      "http://localhost:3001/api/public"
    ],
    assetBaseURL: "http://192.168.0.152:3001"
  },

  production: {
    baseURL: "https://admin.example.com/api/public",
    baseURLs: ["https://admin.example.com/api/public"],
    assetBaseURL: "https://admin.example.com"
  }
}

module.exports = {
  activeProfile,
  profiles,
  currentProfile: profiles[activeProfile]
}
