# 老王起重 - 架构设计与后端对接方案

## 项目概览

老王起重是一款微信小程序，用于五金起重商品的浏览、搜索、预算估算。当前支持本地存储和微信云开发两种模式。本次重构引入了 **API 适配器架构**，为将来接入自建后端服务器做好了准备。

## 当前架构

```
pages/                          # 小程序页面
├── home/                       # 首页（搜索、分类、推荐商品）
├── category/                   # 分类浏览页
├── detail/                     # 商品详情页
├── cart/                       # 预算车（仅估算，不下单）
├── contact/                    # 联系店主页
└── admin/                      # 后台管理页（5 连击进入）

utils/
├── api/                        # 【NEW】API 抽象层
│   ├── index.js                # 统一接口，自动选择适配器
│   ├── config.js               # 配置文件（切换模式只需改这里）
│   └── adapters/
│       ├── local.js            # 本地存储适配器
│       ├── cloud.js            # 微信云开发适配器
│       └── http.js             # 自建服务器适配器（将来使用）
├── productStore.js             # 商品持久化（委托到 api/）
└── catalog.js                  # 商品目录（聚合静态数据 + 后台数据）

data/
├── products.js                 # 静态商品数据（10 个硬编码商品）
└── cart.js                     # 购物车逻辑（localStorage）

cloudfunctions/
└── productAdmin/               # 云函数（仅 cloud 模式使用）
```

## API 适配器架构

### 设计思想

通过 **适配器模式（Adapter Pattern）** 将数据访问层与业务逻辑解耦。所有数据操作通过统一接口 `utils/api/index.js` 进行，底层实现可在三种适配器之间切换：

```
┌─────────────────────────────────────┐
│          Pages / Utils              │
│  (home, category, detail, cart...)  │
└────────────────┬────────────────────┘
                 │
    utils/api/index.js  (统一接口)
                 │
         ┌───────┼───────┐
         ▼       ▼       ▼
      local   cloud   http
     (本地)  (云开发) (自建服务器)
```

### 切换方式

只需修改 `utils/api/config.js` 中的一行：

```js
// 当前项目：自建 Express 后台
mode: "http"

// 切换到微信云开发
mode: "cloud"

// 切换到自建服务器（将来）
mode: "http"
```

### 统一接口

| 方法 | 说明 |
|------|------|
| `listProducts()` | 获取全部商品列表 |
| `getProduct(id)` | 获取单个商品详情 |
| `saveProduct(id, product)` | 新增或更新商品（id 为空则新增） |
| `deleteProduct(id)` | 删除商品 |
| `uploadImage(filePath)` | 上传图片 |

## 后端服务器 API 约定

将来搭建后端服务器时，需实现以下 REST API。服务器技术栈不限（Node.js / Python / Go / Java 均可）。

### 基础约定

- Base URL: `https://your-server.com/api`
- 请求头: `Content-Type: application/json`
- 响应格式: `{ code: 0, data: ... }` （code=0 表示成功）

### 接口列表

#### 获取商品列表
```
GET /api/products
Response: { code: 0, data: Product[] }
```

#### 获取商品详情
```
GET /api/products/:id
Response: { code: 0, data: Product }
```

#### 新增商品
```
POST /api/products
Body: { name, category, price, unit, ... }  (不含 _id)
Response: { code: 0, data: { _id: "..." } }
```

#### 更新商品
```
PUT /api/products/:id
Body: { name?, price?, status?, ... }  (部分字段)
Response: { code: 0, data: { _id: "..." } }
```

#### 删除商品
```
DELETE /api/products/:id
Response: { code: 0 }
```

#### 上传图片
```
POST /api/upload
Body: multipart/form-data { file: <图片文件> }
Response: { code: 0, data: { url: "https://..." } }
```

### Product 数据结构

```typescript
interface Product {
  _id: string;          // 服务端自动生成
  name: string;         // 商品名称
  category: string;     // 分类: 起重吊装 | 索具配件 | 五金工具 | 工业耗材
  price: number;        // 单价
  unit: string;         // 单位: 台 | 条 | 个 | 米 | 套 | 双
  sales: number;        // 查询次数
  model: string;        // 型号
  icon: string;         // 图标文字（1-2 个汉字）
  brandSource: string;  // 品牌/产地
  material: string;     // 材质描述
  spec: {
    length: string;     // 长
    width: string;      // 宽
    height: string;     // 高
  };
  load: string;         // 载荷/规格说明
  features: string[];   // 核心特点（最多 3 条）
  description: string;  // 详细介绍
  status: "on" | "off"; // 上架/下架
  isRecommended: boolean; // 是否推荐到首页
  images: string[];     // 图片 URL 列表
  createdAt: number;    // 创建时间戳
  updatedAt: number;    // 更新时间戳
}
```

## 迁移路线

### 第一阶段：本地存储

- `config.mode = "local"`
- 后台商品存储在微信本地缓存中
- 静态商品数据 + 后台商品合并展示
- 适合开发测试阶段

### 第二阶段：微信云开发

- `config.mode = "cloud"`
- 配置 `app.js` 中的 `cloudEnvId`
- 部署 `cloudfunctions/productAdmin` 云函数
- 后台商品存储在云数据库中
- 适合小规模使用，无需自建服务器

### 第三阶段（当前）：自建服务器

- `config.mode = "http"`
- 配置 `config.http.baseURL` 指向当前 Express 后台公开接口
- 后台服务器已由项目根目录 `server/` 提供，Web 管理后台由 `admin/` 提供
- 推荐技术栈：Node.js (Express/Koa) + MongoDB/PostgreSQL
- 后台管理界面可以作为独立的 Web 应用部署在同一服务器上

### 切换到纯 API 模式

当后端服务器就绪且所有商品都由后台管理后，在 `utils/catalog.js` 中将：

```js
const DATA_SOURCE = "merged"  // → 改为
const DATA_SOURCE = "api"
```

这样前端只展示后台管理的商品，不再合并静态数据。

## 后台管理 Web 应用（将来计划）

建议使用独立的前端框架（React / Vue）搭建，部署在同一服务器上：

1. **管理功能**：商品 CRUD、上下架、图片管理
2. **权限控制**：登录认证，防止未授权操作
3. **数据统计**：商品查询量、预算车热门商品等

管理后台通过同一套 REST API 操作数据，与小程序共享数据源。

## 文件变更清单

| 文件 | 变更类型 | 说明 |
|------|----------|------|
| `utils/api/config.js` | 新增 | API 配置文件 |
| `utils/api/index.js` | 新增 | 统一 API 接口 |
| `utils/api/adapters/local.js` | 新增 | 本地存储适配器 |
| `utils/api/adapters/cloud.js` | 新增 | 微信云开发适配器 |
| `utils/api/adapters/http.js` | 新增 | HTTP 适配器 + API 文档 |
| `utils/productStore.js` | 重构 | 委托到 API 层，移除直接调用 |
| `utils/catalog.js` | 更新 | 增加 `DATA_SOURCE` 开关 |
| `pages/admin/admin.js` | 更新 | 增加 `apiMode` 状态 |
| `pages/admin/admin.wxml` | 更新 | 根据模式显示不同状态信息 |

---

## 下单功能（2026-05-19 新增）

### 功能概述

- **下单确认页** — 展示勾选商品、填写联系人信息、确认下单
- **订单历史页** — 按时间倒序展示，点击展开商品明细
- **频率限制** — 10 分钟内禁止重复下单，提示联系店主处理多笔订单
- **店主通知** — 通过微信订阅消息通知店主新订单（方案 A）

### 新增文件

| 文件 | 说明 |
|------|------|
| `data/order.js` | 订单数据模块（CRUD + 限频 + 订阅消息） |
| `pages/checkout/*` | 下单确认页 |
| `pages/orders/*` | 订单历史页 |
| `cloudfunctions/orderNotify/` | 订单通知云函数 |

### 修改文件

| 文件 | 变更 |
|------|------|
| `app.js` | 新增 `address`、`orderNotifyTmplId` 全局配置 |
| `app.json` | 注册 checkout、orders 页面 |
| `utils/api/index.js` | 暴露 `createOrder`、`listOrders` 接口 |
| `utils/api/adapters/local.js` | 本地存储适配器增加订单方法 |
| `utils/api/adapters/cloud.js` | 云开发适配器增加订单方法 |
| `utils/api/adapters/http.js` | HTTP 适配器增加订单方法 + API 约定 |
| `pages/cart/cart.js` | 「联系店主确认」→「去下单」跳转 checkout |
| `pages/cart/cart.wxml` | 底部按钮文案 + 空态增加订单入口 |
| `pages/cart/cart.wxss` | 增加 orders-link 样式 |
| `pages/contact/contact.js` | 增加 goOrders、subscribeNotify 方法 |
| `pages/contact/contact.wxml` | 增加「我的订单」和「订阅通知」卡片 |

### 订单后端 API 约定（http 模式）

```
POST   /api/orders         创建订单  → { code: 0, data: { _id: "..." } }
GET    /api/orders         订单列表  → { code: 0, data: Order[] }
```

### 订阅消息配置

1. 在微信公众平台开通订阅消息能力
2. 选用「新订单提醒」模板
3. 将模板 ID 填入 `app.js` 的 `orderNotifyTmplId`
4. 在云开发控制台配置环境变量 `ADMIN_OPENID` 和 `NOTIFY_TMPL_ID`
5. 店主在联系页面点击「订阅通知」
