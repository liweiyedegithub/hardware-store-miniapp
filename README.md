# 五金商店小程序

这是一个基于 Taro 4 + React 的商品展示类微信小程序项目。当前项目名为 `apple-style-shop`，工程已经配置为微信小程序构建模式，源码入口在 `src` 目录，构建产物默认输出到 `dist` 目录。

## 项目说明

本项目用于搭建一个小型商店展示小程序，可继续扩展商品列表、商品详情、分类导航、购物车、订单等功能。目前首页仍是基础页面结构，适合作为后续五金商店小程序的开发起点。

## 技术栈

- Taro 4.2.0
- React 18
- Sass
- Vite 编译器
- 微信小程序构建目标

## 目录结构

```text
.
├── config/                 # Taro 构建配置
├── src/                    # 小程序源码
│   ├── app.config.js       # 页面路由与窗口配置
│   ├── app.js              # 应用入口
│   ├── app.scss            # 全局样式
│   └── pages/index/        # 首页页面
├── project.config.json     # 微信开发者工具项目配置
├── package.json            # 依赖与脚本
└── README.md               # 项目说明文档
```

## 本地开发

先安装依赖：

```bash
npm install
```

启动微信小程序开发构建：

```bash
npm run dev:weapp
```

该命令会监听源码变化，并将微信小程序构建产物输出到 `dist` 目录。

## 后台管理系统

本项目已包含一个可本地运行、后续可迁移到云服务器的后台管理系统：

- `server/`：Node.js API 服务，使用 SQLite 保存商品、分类和图片记录。
- `admin/`：React + Vite 管理后台，用于商品、分类和图片管理。
- `data/`：本地运行数据目录，包含 `app.db` 和 `uploads/`，不提交到 Git。

本地启动后台 API：

```bash
npm run dev:server
```

本地启动后台页面：

```bash
npm run dev:admin
```

后台运行、默认账号、数据备份和云服务器迁移说明见：

[docs/admin-system-runbook.md](docs/admin-system-runbook.md)

## 生产构建

```bash
npm run build:weapp
```

构建完成后，可使用微信开发者工具打开本项目，并将 `dist` 目录作为小程序运行目录。

## 微信开发者工具导入

1. 打开微信开发者工具。
2. 选择“导入项目”。
3. 项目目录选择本仓库目录。
4. AppID 可先使用测试号或在 `.env.*` 文件中配置真实小程序 AppID。
5. 执行 `npm run dev:weapp` 或 `npm run build:weapp` 后预览 `dist` 目录中的构建结果。

## 后续可扩展方向

- 商品列表与商品分类
- 商品详情页
- 搜索与筛选
- 购物车
- 下单与订单管理
- 门店联系方式与地图导航
