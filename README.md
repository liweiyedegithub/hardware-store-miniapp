# 五金商店小程序

本仓库现在包含三部分：

- `miniapp/`：老王起重原生微信小程序前端，来自 `liweiyedegithub/laowang-lifting-store`。
- `server/`：本地 Express + SQLite 后台 API。
- `admin/`：React + Vite Web 管理后台。

微信开发者工具请打开仓库根目录，`project.config.json` 已配置 `miniprogramRoot` 为 `miniapp/`。

## 本地开发

启动后台 API：

```bash
npm --prefix server start
```

启动 Web 管理后台：

```bash
npm run dev:admin
```

打开微信开发者工具：

```bash
npm run dev:weapp
```

原生小程序不需要 Taro 构建，`npm run build:weapp` 只会提示当前源码位置。

## 数据联动

当前数据链路是：Web 管理后台维护商品 -> Express/SQLite 保存数据 -> 小程序读取公开接口展示。

小程序通过 `miniapp/utils/catalog.js` 汇总商品，当前使用 `merged` 模式：后台接口商品排在前面，原生小程序内置商品作为兜底继续保留。HTTP 读取和字段转换在 `miniapp/utils/api/adapters/http.js`：

- `GET /api/public/products`
- `GET /api/public/products/:id`

本地联调地址配置在 `miniapp/utils/api/config.js`：

```js
mode: "http"
http.baseURL: "http://192.168.0.152:3001/api/public"
http.baseURLs: [
  "http://192.168.0.152:3001/api/public",
  "http://127.0.0.1:3001/api/public",
  "http://localhost:3001/api/public"
]
http.assetBaseURL: "http://192.168.0.152:3001"
```

后台商品维护继续使用 `admin/` Web 管理后台，小程序端只负责展示已上架商品。

## 验证

```bash
npm run test:miniapp
npm run test:server
```

后台运行、默认账号、数据备份和云服务器迁移说明见：

[docs/admin-system-runbook.md](docs/admin-system-runbook.md)
