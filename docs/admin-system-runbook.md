# 后台管理系统运行手册

## 组成

后台管理系统由两部分组成：

- `server/`：Node.js + Express API 服务，负责登录、商品、分类、订单、联系设置、Excel 导入导出、图片上传和公开小程序接口。
- `admin/`：React + Vite 管理后台，负责商品、分类、订单、联系主页和 Excel 数据进出管理。

本地数据默认存放在：

- SQLite 数据库：`data/app.db`
- 上传图片：`data/uploads/`

`data/` 是运行数据目录，不提交到 Git。迁移服务器时要备份它。

## 首次安装

在项目根目录执行：

```bash
npm install
npm install --prefix server
npm install --prefix admin
```

如果 `better-sqlite3` 编译时遇到本机缓存权限问题，可以把 npm 和 node-gyp 缓存放到项目目录：

```bash
npm_config_devdir="$PWD/.cache/node-gyp" npm install --prefix server --cache "$PWD/.cache/npm"
```

## 环境变量

复制示例配置：

```bash
cp .env.example .env
```

本地默认值：

```text
SERVER_PORT=3001
DATABASE_URL=./data/app.db
UPLOAD_DIR=./data/uploads
PUBLIC_BASE_URL=http://localhost:3001
JWT_SECRET=replace-with-a-long-random-secret-before-cloud
ADMIN_USERNAME=admin
ADMIN_PASSWORD=replace-before-cloud
```

上云前必须修改：

- `JWT_SECRET`
- `ADMIN_USERNAME`
- `ADMIN_PASSWORD`
- `PUBLIC_BASE_URL`

后台前端也有单独的示例配置：

```bash
cp admin/.env.example admin/.env.production
```

生产环境构建前，把 `admin/.env.production` 修改为：

```text
VITE_API_BASE_URL=https://admin.example.com/api
```

## 本地启动

启动 API：

```bash
npm run dev:server
```

启动后台：

```bash
npm run dev:admin
```

默认后台地址：

```text
http://127.0.0.1:5173
```

默认 API 地址：

```text
http://localhost:3001/api
```

默认登录：

```text
用户名：admin
密码：admin123456-dev-only
```

## 常用验证

后端测试：

```bash
npm run test:server
```

后台构建：

```bash
npm run build:admin
```

API 健康检查：

```bash
curl http://localhost:3001/api/health
```

预期返回：

```json
{
  "ok": true,
  "service": "hardware-store-admin-server"
}
```

## 后台功能

当前后台支持：

- 管理员登录。
- 分类创建与编辑。
- 商品创建、编辑、删除。
- 商品搜索、分类筛选、上下架筛选。
- 商品上下架。
- 首页推荐开关。
- 商品图片上传。
- 商品图片从编辑表单移除。
- 订单。
- Excel 批量导入。
- 订单 Excel 导出。
- 商品 Excel 模板下载、全量导出、预览导入、确认导入。
- 联系主页设置。

当前暂不支持：

- 微信支付。
- 多管理员角色权限。
- 云对象存储。

## 小程序公开接口

小程序后续可读取这些公开接口：

```text
GET /api/public/categories
GET /api/public/products
GET /api/public/products/:id
GET /api/public/recommended-products
GET /api/public/store
GET /api/public/orders?q=<手机号或关键字>
POST /api/public/orders
```

公开接口只返回上架商品和启用分类。

## 数据备份

推荐使用脚本：

```bash
npm run backup:data
```

脚本会备份：

```text
data/app.db
data/uploads/
```

备份目录命名：

```text
backups/YYYY-MM-DDTHH-mm-ss-sssZ/app.db
backups/YYYY-MM-DDTHH-mm-ss-sssZ/uploads/
```

恢复时先停止 API 服务，再执行：

```bash
npm run restore:data -- backups/<timestamp>
```

恢复后重新启动 API 服务。

## 云服务器迁移

推荐服务器结构：

```text
/opt/hardware-store-miniapp/
├── server/
├── admin-dist/
├── data/
│   ├── app.db
│   └── uploads/
└── .env
```

迁移步骤：

1. 在服务器安装 Node.js。
2. 上传 `server/`。
3. 本地执行 `npm run build:admin`，上传 `admin/dist/` 到服务器的 `admin-dist/`。
4. 上传 `data/app.db` 和 `data/uploads/`。
5. 创建服务器 `.env`，修改生产密码、JWT 密钥和公网地址。
6. 在服务器执行 `npm install --prefix server --omit=dev`。
7. 用 PM2 或 systemd 启动 `server/src/index.js`。
8. 用 Nginx 托管 `admin-dist/` 并反向代理 `/api` 和 `/uploads` 到后端服务。
9. 配置 HTTPS。
10. 在微信小程序后台配置合法请求域名。
11. 修改 `miniapp/utils/api/env.js`：
    - `activeProfile` 改为 `production`
    - `production.baseURL` 改为 `https://admin.example.com/api/public`
    - `production.assetBaseURL` 改为 `https://admin.example.com`
12. 重新在微信开发者工具中预览/上传小程序。

## systemd 示例

```ini
[Unit]
Description=Hardware Store Admin API
After=network.target

[Service]
WorkingDirectory=/opt/hardware-store-miniapp
EnvironmentFile=/opt/hardware-store-miniapp/.env
ExecStart=/usr/bin/node /opt/hardware-store-miniapp/server/src/index.js
Restart=always
RestartSec=3
User=www-data

[Install]
WantedBy=multi-user.target
```

保存为：

```text
/etc/systemd/system/hardware-store-api.service
```

启动：

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now hardware-store-api
sudo systemctl status hardware-store-api
```

## Nginx 示例

```nginx
server {
  listen 443 ssl;
  server_name admin.example.com;

  root /opt/hardware-store-miniapp/admin-dist;
  index index.html;

  location / {
    try_files $uri /index.html;
  }

  location /api/ {
    proxy_pass http://127.0.0.1:3001/api/;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
  }

  location /uploads/ {
    proxy_pass http://127.0.0.1:3001/uploads/;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
  }
}
```

## 上线前检查

- `.env` 不使用默认密码。
- `JWT_SECRET` 已替换为强随机值。
- `admin/.env.production` 的 `VITE_API_BASE_URL` 指向公网 HTTPS API。
- `miniapp/utils/api/env.js` 已切到 `production` 并使用公网 HTTPS 域名。
- `data/app.db` 已备份。
- `data/uploads/` 已备份。
- `npm run test:server` 通过。
- `npm run build:admin` 通过。
- 后台能登录。
- 能新建分类。
- 能新建商品。
- 能上传图片。
- 公开接口能返回上架商品。
- 微信公众平台已配置 request 合法域名。
- Nginx `/api/` 和 `/uploads/` 均可通过 HTTPS 访问。
