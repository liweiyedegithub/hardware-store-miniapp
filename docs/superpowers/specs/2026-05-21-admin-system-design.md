# 五金商店后台管理系统设计

## 背景

当前仓库是 Taro 4 + React 微信小程序，主要代码在 `src/`。小程序仍处于基础脚手架阶段，暂未包含商品数据、后台服务、数据库或图片上传能力。

本阶段目标是先在本地开发一个可迁移的后台管理系统，用来管理五金商店商品资料。后台初期部署在本地，后续需要能迁移到云服务器，因此目录、配置、数据存储和上传文件都要保持清晰边界。

## 目标

第一版后台只覆盖商品资料管理，不做订单、支付、会员、复杂权限和多门店。

后台需要支持：

- 管理员登录。
- 商品列表、新增、编辑、删除。
- 商品上下架。
- 首页推荐开关。
- 分类管理。
- 商品图片上传与删除。
- 本地数据库持久化。
- 小程序后续读取商品 API。
- 本地部署到云服务器的平滑迁移。

## 非目标

本阶段暂不实现：

- 微信支付。
- 订单履约。
- 客户登录。
- 多管理员角色权限。
- ERP 或进销存。
- 云对象存储直连。
- 小程序端完整商品页重构。

这些能力可以在商品后台稳定后分阶段扩展。

## 推荐目录结构

```text
.
├── src/                         # 现有 Taro 小程序
├── admin/                       # React + Vite 后台管理前端
├── server/                      # Node.js API 服务
├── data/                        # 本地持久化数据，迁移时重点备份
│   ├── app.db                   # SQLite 数据库
│   └── uploads/                 # 商品图片
├── docs/                        # 设计、接口、部署与迁移文档
├── package.json                 # 根项目脚本，统一启动/构建
└── .env.example                 # 本地与服务器配置示例
```

`admin/`、`server/`、`data/` 保持互相独立。后续迁移云服务器时，主要迁移 `server/`、`admin` 构建产物、`data/app.db` 和 `data/uploads/`。

## 技术方案

### 后台前端

- React + Vite。
- 运行在本地开发端口，例如 `5173`。
- 通过环境变量配置 API 地址，例如 `VITE_API_BASE_URL=http://localhost:3001/api`。
- 使用简单、稳定的表单和表格布局，不引入复杂后台框架。

### 后端服务

- Node.js + Express。
- 运行在本地端口，例如 `3001`。
- 提供 REST API。
- 使用 JWT 或安全随机 session token 做管理员登录态。
- 所有写操作必须校验登录态。
- 静态托管 `data/uploads/`，让后台和小程序能访问商品图片。

### 数据库

第一版使用 SQLite，数据库文件为 `data/app.db`。

选择 SQLite 的原因：

- 本地开发成本低。
- 不需要额外数据库服务。
- 文件易备份和迁移。
- 商品展示型小程序早期数据量可控。

后续上云后可以继续用 SQLite，也可以迁移到 PostgreSQL/MySQL。数据库访问层需要集中封装，避免业务代码散落 SQL 细节。

### 图片存储

第一版使用本地目录 `data/uploads/`。

上传后返回相对 URL，例如：

```text
/uploads/2026/05/product-xxx.jpg
```

迁移云服务器时可继续使用本地磁盘。后续如需要对象存储，只需替换上传适配器和图片 URL 生成逻辑。

## 数据模型

### admins

用于保存管理员账号。

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | integer | 主键 |
| username | text | 登录账号 |
| password_hash | text | 密码哈希 |
| created_at | text | 创建时间 |
| updated_at | text | 更新时间 |

第一版可通过初始化脚本创建默认管理员，账号和密码从 `.env` 读取。

### categories

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | integer | 主键 |
| name | text | 分类名称 |
| sort_order | integer | 排序 |
| status | text | `active` 或 `inactive` |
| created_at | text | 创建时间 |
| updated_at | text | 更新时间 |

默认分类建议：

- 起重吊装
- 索具配件
- 五金工具
- 工业耗材

### products

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | integer | 主键 |
| name | text | 商品名称 |
| category_id | integer | 分类 ID |
| price | real | 价格 |
| unit | text | 单位 |
| model | text | 型号 |
| icon_text | text | 无图占位字 |
| brand_source | text | 品牌或来源 |
| material | text | 材质 |
| length | text | 长 |
| width | text | 宽 |
| height | text | 高 |
| load_spec | text | 载荷或规格说明 |
| feature_1 | text | 核心特点 1 |
| feature_2 | text | 核心特点 2 |
| feature_3 | text | 核心特点 3 |
| description | text | 详细介绍 |
| status | text | `on` 或 `off` |
| is_recommended | integer | 是否首页推荐 |
| sort_order | integer | 排序 |
| created_at | text | 创建时间 |
| updated_at | text | 更新时间 |

### product_images

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | integer | 主键 |
| product_id | integer | 商品 ID |
| url | text | 图片 URL |
| sort_order | integer | 排序 |
| created_at | text | 创建时间 |

### import_jobs

预留给 Excel 批量导入。

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | integer | 主键 |
| filename | text | 文件名 |
| status | text | 导入状态 |
| total_rows | integer | 总行数 |
| success_rows | integer | 成功行数 |
| failed_rows | integer | 失败行数 |
| error_summary | text | 错误摘要 |
| created_at | text | 创建时间 |

## API 设计

API 前缀统一为 `/api`。

### 系统

- `GET /api/health`：健康检查。

### 登录

- `POST /api/auth/login`：管理员登录。
- `POST /api/auth/logout`：退出登录。
- `GET /api/auth/me`：获取当前管理员信息。

### 分类

- `GET /api/categories`：分类列表。
- `POST /api/categories`：创建分类。
- `PUT /api/categories/:id`：更新分类。
- `DELETE /api/categories/:id`：删除分类或置为停用。

### 商品

- `GET /api/products`：商品列表，支持分类、关键词、上下架筛选。
- `GET /api/products/:id`：商品详情。
- `POST /api/products`：创建商品。
- `PUT /api/products/:id`：更新商品。
- `DELETE /api/products/:id`：删除商品。
- `PATCH /api/products/:id/status`：上下架。
- `PATCH /api/products/:id/recommended`：设置首页推荐。

### 图片

- `POST /api/uploads/images`：上传商品图片。
- `DELETE /api/uploads/images/:id`：删除商品图片记录，必要时删除文件。

### 小程序公开接口

后续小程序读取商品时使用公开接口，不要求管理员登录。

- `GET /api/public/categories`
- `GET /api/public/products`
- `GET /api/public/products/:id`
- `GET /api/public/recommended-products`

公开接口只返回 `status = on` 的商品。

## 后台页面

### 登录页

字段：

- 用户名。
- 密码。

登录成功后进入商品列表。

### 商品列表

能力：

- 搜索商品名称、型号、材质、来源。
- 按分类筛选。
- 按上下架状态筛选。
- 查看图片缩略图、价格、单位、型号、分类、推荐状态、更新时间。
- 快速上下架。
- 快速设置推荐。
- 编辑、删除。

### 商品编辑页

字段与 `products` 表保持一致。

图片区域支持：

- 上传多张图片。
- 预览。
- 删除。
- 调整排序可作为后续增强。

### 分类管理页

能力：

- 查看分类。
- 新增分类。
- 修改名称与排序。
- 停用分类。

## 配置

根目录提供 `.env.example`。

建议变量：

```text
SERVER_PORT=3001
ADMIN_WEB_PORT=5173
DATABASE_URL=./data/app.db
UPLOAD_DIR=./data/uploads
PUBLIC_BASE_URL=http://localhost:3001
JWT_SECRET=local-dev-secret-replace-before-cloud
ADMIN_USERNAME=admin
ADMIN_PASSWORD=admin123456-dev-only
```

本地和云服务器只替换环境变量，不改业务代码。

## 迁移策略

### 本地阶段

- `npm run dev:server` 启动 API。
- `npm run dev:admin` 启动后台。
- SQLite 和图片存放在 `data/`。

### 云服务器阶段

迁移内容：

- `server/` 后端代码。
- `admin` 构建产物。
- `data/app.db`。
- `data/uploads/`。
- `.env` 服务器配置。

部署方式：

- 后端用 PM2 或 systemd 常驻。
- Nginx 反向代理 API 和后台静态文件。
- HTTPS 证书由 Nginx 处理。
- 小程序后台配置合法 HTTPS 域名。

### 数据库升级

如果后续迁移到 PostgreSQL/MySQL，需要：

- 保留 repository/data-access 层接口。
- 编写 SQLite 导出脚本。
- 编写目标数据库导入脚本。
- 公开 API 和后台页面不变。

## 错误处理

后端统一返回：

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "商品名称不能为空"
  }
}
```

常见错误：

- `UNAUTHORIZED`：未登录。
- `FORBIDDEN`：无权限。
- `VALIDATION_ERROR`：参数不合法。
- `NOT_FOUND`：资源不存在。
- `UPLOAD_ERROR`：图片上传失败。
- `INTERNAL_ERROR`：服务器错误。

后台前端显示清晰 toast 或表单错误，不直接暴露堆栈。

## 测试与验证

第一版至少验证：

- 后端 `GET /api/health` 正常。
- 初始化数据库成功。
- 管理员登录成功和失败场景。
- 新增商品成功。
- 编辑商品后数据持久化。
- 上下架和推荐开关生效。
- 图片上传后文件存在且 URL 可访问。
- 重启服务后商品数据仍存在。
- 未登录时写接口被拒绝。

## 第一版交付范围

第一版交付以下内容：

- 设计与运行文档。
- `server/` API 服务。
- `admin/` 后台前端。
- `data/` 本地存储目录约定。
- `.env.example`。
- 根目录启动脚本。
- 商品管理、分类管理、图片上传、管理员登录。

小程序端只预留接口对接说明，暂不强行重构现有 Taro 首页。
