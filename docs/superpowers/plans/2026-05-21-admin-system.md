# Admin System Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a local, migratable admin system for managing hardware-store products, categories, images, and public product APIs.

**Architecture:** Keep the existing Taro miniapp in `src/` untouched for the first pass. Add `server/` as an Express + SQLite API and `admin/` as a React + Vite web app. Persist local data in `data/app.db` and uploaded images in `data/uploads/`, with all ports, secrets, and public URLs controlled by environment variables.

**Tech Stack:** Node.js, Express, better-sqlite3, multer, bcryptjs, jsonwebtoken, React, Vite, Sass/CSS, Node built-in test runner.

---

## File Map

- Create `server/package.json`: backend scripts and dependencies.
- Create `server/src/config.js`: environment parsing and path resolution.
- Create `server/src/db.js`: SQLite connection, schema migration, seed data.
- Create `server/src/auth.js`: password hashing, JWT signing, auth middleware.
- Create `server/src/validators.js`: explicit request validation helpers.
- Create `server/src/repositories/*.js`: focused database access for admins, categories, products, uploads.
- Create `server/src/routes/*.js`: Express route modules for auth, categories, products, uploads, public catalog, health.
- Create `server/src/app.js`: Express app composition.
- Create `server/src/index.js`: HTTP server entry.
- Create `server/test/*.test.js`: API tests using Node test runner.
- Create `admin/package.json`: frontend scripts and dependencies.
- Create `admin/index.html`, `admin/src/*`: React admin web app.
- Create `.env.example`: shared local configuration example.
- Modify root `package.json`: add scripts to run server/admin from root.
- Create `docs/admin-system-runbook.md`: local run, migration, and verification guide.

## Task 1: Backend Foundation

**Files:**
- Create: `server/package.json`
- Create: `server/src/config.js`
- Create: `server/src/db.js`
- Create: `server/src/app.js`
- Create: `server/src/index.js`
- Create: `server/test/health.test.js`
- Create: `.env.example`
- Modify: `package.json`

- [ ] **Step 1: Add backend package metadata**

Create `server/package.json`:

```json
{
  "name": "hardware-store-admin-server",
  "version": "1.0.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "node --watch src/index.js",
    "start": "node src/index.js",
    "test": "node --test"
  },
  "dependencies": {
    "bcryptjs": "^2.4.3",
    "better-sqlite3": "^11.9.1",
    "cors": "^2.8.5",
    "dotenv": "^16.5.0",
    "express": "^4.21.2",
    "jsonwebtoken": "^9.0.2",
    "multer": "^1.4.5-lts.2"
  }
}
```

- [ ] **Step 2: Add environment example**

Create `.env.example`:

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

- [ ] **Step 3: Add backend config module**

Create `server/src/config.js`:

```js
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'

dotenv.config({ path: path.resolve(process.cwd(), '.env') })

const repoRoot = path.resolve(fileURLToPath(new URL('../..', import.meta.url)), '..')

function resolveFromRoot(value, fallback) {
  return path.resolve(repoRoot, value || fallback)
}

export const config = {
  repoRoot,
  port: Number(process.env.SERVER_PORT || 3001),
  databaseUrl: resolveFromRoot(process.env.DATABASE_URL, './data/app.db'),
  uploadDir: resolveFromRoot(process.env.UPLOAD_DIR, './data/uploads'),
  publicBaseUrl: process.env.PUBLIC_BASE_URL || 'http://localhost:3001',
  jwtSecret: process.env.JWT_SECRET || 'local-dev-secret-replace-before-cloud',
  adminUsername: process.env.ADMIN_USERNAME || 'admin',
  adminPassword: process.env.ADMIN_PASSWORD || 'admin123456-dev-only'
}
```

- [ ] **Step 4: Add SQLite schema and seed migration**

Create `server/src/db.js` with `getDb()`, `migrate()`, and `closeDb()`:

```js
import fs from 'node:fs'
import path from 'node:path'
import Database from 'better-sqlite3'
import bcrypt from 'bcryptjs'
import { config } from './config.js'

let db

export function getDb() {
  if (!db) {
    fs.mkdirSync(path.dirname(config.databaseUrl), { recursive: true })
    db = new Database(config.databaseUrl)
    db.pragma('foreign_keys = ON')
    migrate(db)
  }
  return db
}

export function closeDb() {
  if (db) {
    db.close()
    db = undefined
  }
}

function migrate(database) {
  database.exec(`
    CREATE TABLE IF NOT EXISTS admins (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      sort_order INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'active',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      category_id INTEGER,
      price REAL NOT NULL DEFAULT 0,
      unit TEXT NOT NULL DEFAULT '件',
      model TEXT NOT NULL DEFAULT '',
      icon_text TEXT NOT NULL DEFAULT '五',
      brand_source TEXT NOT NULL DEFAULT '',
      material TEXT NOT NULL DEFAULT '',
      length TEXT NOT NULL DEFAULT '',
      width TEXT NOT NULL DEFAULT '',
      height TEXT NOT NULL DEFAULT '',
      load_spec TEXT NOT NULL DEFAULT '',
      feature_1 TEXT NOT NULL DEFAULT '',
      feature_2 TEXT NOT NULL DEFAULT '',
      feature_3 TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'on',
      is_recommended INTEGER NOT NULL DEFAULT 0,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS product_images (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER,
      url TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS import_jobs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      filename TEXT NOT NULL,
      status TEXT NOT NULL,
      total_rows INTEGER NOT NULL DEFAULT 0,
      success_rows INTEGER NOT NULL DEFAULT 0,
      failed_rows INTEGER NOT NULL DEFAULT 0,
      error_summary TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );
  `)

  const now = new Date().toISOString()
  const adminCount = database.prepare('SELECT COUNT(*) AS count FROM admins').get().count
  if (adminCount === 0) {
    database.prepare(`
      INSERT INTO admins (username, password_hash, created_at, updated_at)
      VALUES (?, ?, ?, ?)
    `).run(config.adminUsername, bcrypt.hashSync(config.adminPassword, 10), now, now)
  }

  const categoryCount = database.prepare('SELECT COUNT(*) AS count FROM categories').get().count
  if (categoryCount === 0) {
    const insert = database.prepare(`
      INSERT INTO categories (name, sort_order, status, created_at, updated_at)
      VALUES (?, ?, 'active', ?, ?)
    `)
    ;['起重吊装', '索具配件', '五金工具', '工业耗材'].forEach((name, index) => {
      insert.run(name, index + 1, now, now)
    })
  }
}
```

- [ ] **Step 5: Add Express app and health route**

Create `server/src/app.js`:

```js
import express from 'express'
import cors from 'cors'
import { getDb } from './db.js'

export function createApp() {
  getDb()
  const app = express()
  app.use(cors())
  app.use(express.json({ limit: '2mb' }))

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'hardware-store-admin-server' })
  })

  app.use((err, _req, res, _next) => {
    console.error(err)
    res.status(err.status || 500).json({
      error: {
        code: err.code || 'INTERNAL_ERROR',
        message: err.message || '服务器错误'
      }
    })
  })

  return app
}
```

Create `server/src/index.js`:

```js
import { createApp } from './app.js'
import { config } from './config.js'

const app = createApp()
app.listen(config.port, () => {
  console.log(`Admin API listening on http://localhost:${config.port}`)
})
```

- [ ] **Step 6: Add health test**

Create `server/test/health.test.js`:

```js
import assert from 'node:assert/strict'
import test from 'node:test'
import { createApp } from '../src/app.js'
import { closeDb } from '../src/db.js'

test.after(() => closeDb())

test('GET /api/health returns ok', async () => {
  const app = createApp()
  const server = app.listen(0)
  const port = server.address().port
  const response = await fetch(`http://127.0.0.1:${port}/api/health`)
  const body = await response.json()
  server.close()

  assert.equal(response.status, 200)
  assert.equal(body.ok, true)
})
```

- [ ] **Step 7: Add root scripts**

Modify root `package.json` scripts:

```json
{
  "dev:server": "npm --prefix server run dev",
  "test:server": "npm --prefix server test"
}
```

Keep existing Taro scripts.

- [ ] **Step 8: Install backend dependencies**

Run: `npm install --prefix server`

Expected: `server/package-lock.json` is created and dependencies install.

- [ ] **Step 9: Verify backend foundation**

Run: `npm run test:server`

Expected: health test passes.

- [ ] **Step 10: Commit**

Run:

```bash
git add .env.example package.json server/package.json server/package-lock.json server/src server/test
git commit -m "feat: add admin api foundation"
```

## Task 2: Auth, Categories, and Products API

**Files:**
- Create: `server/src/httpError.js`
- Create: `server/src/auth.js`
- Create: `server/src/validators.js`
- Create: `server/src/repositories/adminRepository.js`
- Create: `server/src/repositories/categoryRepository.js`
- Create: `server/src/repositories/productRepository.js`
- Create: `server/src/routes/authRoutes.js`
- Create: `server/src/routes/categoryRoutes.js`
- Create: `server/src/routes/productRoutes.js`
- Create: `server/src/routes/publicRoutes.js`
- Modify: `server/src/app.js`
- Create: `server/test/api.test.js`

- [ ] **Step 1: Add error helper**

Create `server/src/httpError.js`:

```js
export function httpError(status, code, message) {
  const error = new Error(message)
  error.status = status
  error.code = code
  return error
}
```

- [ ] **Step 2: Add auth helper and middleware**

Create `server/src/auth.js`:

```js
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { config } from './config.js'
import { httpError } from './httpError.js'

export function verifyPassword(password, passwordHash) {
  return bcrypt.compareSync(password, passwordHash)
}

export function signAdminToken(admin) {
  return jwt.sign({ sub: admin.id, username: admin.username }, config.jwtSecret, { expiresIn: '7d' })
}

export function requireAuth(req, _res, next) {
  const header = req.headers.authorization || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : ''
  if (!token) return next(httpError(401, 'UNAUTHORIZED', '请先登录'))

  try {
    req.admin = jwt.verify(token, config.jwtSecret)
    return next()
  } catch {
    return next(httpError(401, 'UNAUTHORIZED', '登录已过期'))
  }
}
```

- [ ] **Step 3: Add validators**

Create `server/src/validators.js`:

```js
import { httpError } from './httpError.js'

export function requireString(value, field, label) {
  const text = String(value || '').trim()
  if (!text) throw httpError(400, 'VALIDATION_ERROR', `${label || field}不能为空`)
  return text
}

export function optionalString(value) {
  return String(value || '').trim()
}

export function numberValue(value, fallback = 0) {
  const num = Number(value)
  return Number.isFinite(num) ? num : fallback
}

export function boolInt(value) {
  return value === true || value === 1 || value === '1' ? 1 : 0
}

export function enumValue(value, allowed, fallback) {
  return allowed.includes(value) ? value : fallback
}
```

- [ ] **Step 4: Add repositories**

Create `server/src/repositories/adminRepository.js`:

```js
import { getDb } from '../db.js'

export function findAdminByUsername(username) {
  return getDb().prepare('SELECT * FROM admins WHERE username = ?').get(username)
}
```

Create `server/src/repositories/categoryRepository.js`:

```js
import { getDb } from '../db.js'

export function listCategories({ includeInactive = false } = {}) {
  const sql = includeInactive
    ? 'SELECT * FROM categories ORDER BY sort_order ASC, id ASC'
    : "SELECT * FROM categories WHERE status = 'active' ORDER BY sort_order ASC, id ASC"
  return getDb().prepare(sql).all()
}

export function createCategory(input) {
  const now = new Date().toISOString()
  const result = getDb().prepare(`
    INSERT INTO categories (name, sort_order, status, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?)
  `).run(input.name, input.sort_order, input.status, now, now)
  return getCategory(result.lastInsertRowid)
}

export function updateCategory(id, input) {
  const now = new Date().toISOString()
  getDb().prepare(`
    UPDATE categories SET name = ?, sort_order = ?, status = ?, updated_at = ?
    WHERE id = ?
  `).run(input.name, input.sort_order, input.status, now, id)
  return getCategory(id)
}

export function getCategory(id) {
  return getDb().prepare('SELECT * FROM categories WHERE id = ?').get(id)
}

export function deleteCategory(id) {
  getDb().prepare("UPDATE categories SET status = 'inactive', updated_at = ? WHERE id = ?")
    .run(new Date().toISOString(), id)
}
```

Create `server/src/repositories/productRepository.js`:

```js
import { getDb } from '../db.js'

const selectSql = `
  SELECT p.*, c.name AS category_name
  FROM products p
  LEFT JOIN categories c ON c.id = p.category_id
`

export function listProducts({ q = '', categoryId = '', status = '' } = {}) {
  const where = []
  const params = []
  if (q) {
    where.push('(p.name LIKE ? OR p.model LIKE ? OR p.material LIKE ? OR p.brand_source LIKE ?)')
    const like = `%${q}%`
    params.push(like, like, like, like)
  }
  if (categoryId) {
    where.push('p.category_id = ?')
    params.push(Number(categoryId))
  }
  if (status) {
    where.push('p.status = ?')
    params.push(status)
  }
  const sql = `${selectSql} ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY p.updated_at DESC`
  return getDb().prepare(sql).all(...params).map(withImages)
}

export function listPublicProducts({ recommended = false } = {}) {
  const where = ["p.status = 'on'"]
  if (recommended) where.push('p.is_recommended = 1')
  return getDb().prepare(`${selectSql} WHERE ${where.join(' AND ')} ORDER BY p.sort_order ASC, p.updated_at DESC`)
    .all()
    .map(withImages)
}

export function getProduct(id, publicOnly = false) {
  const row = getDb().prepare(`${selectSql} WHERE p.id = ? ${publicOnly ? "AND p.status = 'on'" : ''}`).get(id)
  return row ? withImages(row) : undefined
}

export function createProduct(input) {
  const now = new Date().toISOString()
  const result = getDb().prepare(`
    INSERT INTO products (
      name, category_id, price, unit, model, icon_text, brand_source, material,
      length, width, height, load_spec, feature_1, feature_2, feature_3,
      description, status, is_recommended, sort_order, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    input.name, input.category_id, input.price, input.unit, input.model, input.icon_text,
    input.brand_source, input.material, input.length, input.width, input.height, input.load_spec,
    input.feature_1, input.feature_2, input.feature_3, input.description,
    input.status, input.is_recommended, input.sort_order, now, now
  )
  return getProduct(result.lastInsertRowid)
}

export function updateProduct(id, input) {
  const now = new Date().toISOString()
  getDb().prepare(`
    UPDATE products SET
      name = ?, category_id = ?, price = ?, unit = ?, model = ?, icon_text = ?,
      brand_source = ?, material = ?, length = ?, width = ?, height = ?, load_spec = ?,
      feature_1 = ?, feature_2 = ?, feature_3 = ?, description = ?, status = ?,
      is_recommended = ?, sort_order = ?, updated_at = ?
    WHERE id = ?
  `).run(
    input.name, input.category_id, input.price, input.unit, input.model, input.icon_text,
    input.brand_source, input.material, input.length, input.width, input.height, input.load_spec,
    input.feature_1, input.feature_2, input.feature_3, input.description, input.status,
    input.is_recommended, input.sort_order, now, id
  )
  return getProduct(id)
}

export function updateProductStatus(id, status) {
  getDb().prepare('UPDATE products SET status = ?, updated_at = ? WHERE id = ?')
    .run(status, new Date().toISOString(), id)
  return getProduct(id)
}

export function updateProductRecommended(id, isRecommended) {
  getDb().prepare('UPDATE products SET is_recommended = ?, updated_at = ? WHERE id = ?')
    .run(isRecommended, new Date().toISOString(), id)
  return getProduct(id)
}

export function deleteProduct(id) {
  getDb().prepare('DELETE FROM products WHERE id = ?').run(id)
}

function withImages(product) {
  const images = getDb().prepare('SELECT * FROM product_images WHERE product_id = ? ORDER BY sort_order ASC, id ASC').all(product.id)
  return { ...product, images }
}
```

- [ ] **Step 5: Add route modules**

Create `server/src/routes/authRoutes.js`:

```js
import { Router } from 'express'
import { requireString } from '../validators.js'
import { findAdminByUsername } from '../repositories/adminRepository.js'
import { signAdminToken, verifyPassword, requireAuth } from '../auth.js'
import { httpError } from '../httpError.js'

export const authRoutes = Router()

authRoutes.post('/login', (req, res, next) => {
  try {
    const username = requireString(req.body.username, 'username', '用户名')
    const password = requireString(req.body.password, 'password', '密码')
    const admin = findAdminByUsername(username)
    if (!admin || !verifyPassword(password, admin.password_hash)) {
      throw httpError(401, 'UNAUTHORIZED', '用户名或密码错误')
    }
    res.json({ token: signAdminToken(admin), admin: { id: admin.id, username: admin.username } })
  } catch (error) {
    next(error)
  }
})

authRoutes.post('/logout', (_req, res) => res.json({ ok: true }))

authRoutes.get('/me', requireAuth, (req, res) => {
  res.json({ admin: { id: req.admin.sub, username: req.admin.username } })
})
```

Create `server/src/routes/categoryRoutes.js`, `productRoutes.js`, and `publicRoutes.js` following the repository function names above. Use validators to require category `name` and product `name`; default product `status` to `on`.

- [ ] **Step 6: Wire routes into app**

Modify `server/src/app.js`:

```js
import express from 'express'
import cors from 'cors'
import { config } from './config.js'
import { getDb } from './db.js'
import { authRoutes } from './routes/authRoutes.js'
import { categoryRoutes } from './routes/categoryRoutes.js'
import { productRoutes } from './routes/productRoutes.js'
import { publicRoutes } from './routes/publicRoutes.js'

export function createApp() {
  getDb()
  const app = express()
  app.use(cors())
  app.use(express.json({ limit: '2mb' }))
  app.use('/uploads', express.static(config.uploadDir))

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'hardware-store-admin-server' })
  })

  app.use('/api/auth', authRoutes)
  app.use('/api/categories', categoryRoutes)
  app.use('/api/products', productRoutes)
  app.use('/api/public', publicRoutes)

  app.use((err, _req, res, _next) => {
    console.error(err)
    res.status(err.status || 500).json({
      error: {
        code: err.code || 'INTERNAL_ERROR',
        message: err.message || '服务器错误'
      }
    })
  })

  return app
}
```

- [ ] **Step 7: Add API tests**

Create `server/test/api.test.js` that tests login success/failure, protected category creation, product creation, public product listing.

Run: `npm run test:server`

Expected: all backend tests pass.

- [ ] **Step 8: Commit**

Run:

```bash
git add server/src server/test
git commit -m "feat: add admin catalog api"
```

## Task 3: Image Upload API

**Files:**
- Create: `server/src/repositories/uploadRepository.js`
- Create: `server/src/routes/uploadRoutes.js`
- Modify: `server/src/app.js`
- Create: `server/test/upload.test.js`

- [ ] **Step 1: Add upload repository**

Create `server/src/repositories/uploadRepository.js` with functions `createProductImage`, `deleteProductImage`, `getProductImage`.

- [ ] **Step 2: Add multer route**

Create `server/src/routes/uploadRoutes.js` with `POST /images` protected by `requireAuth`. Store files under `config.uploadDir` and return `{ image: { id, url } }`.

- [ ] **Step 3: Wire upload route**

Modify `server/src/app.js` to add:

```js
import { uploadRoutes } from './routes/uploadRoutes.js'
app.use('/api/uploads', uploadRoutes)
```

- [ ] **Step 4: Verify upload**

Add `server/test/upload.test.js` using a temporary text buffer named `sample.jpg`, assert status `200`, response URL starts with `/uploads/`, and file exists.

Run: `npm run test:server`

Expected: all backend tests pass.

- [ ] **Step 5: Commit**

Run:

```bash
git add server/src server/test
git commit -m "feat: add product image uploads"
```

## Task 4: Admin Frontend Foundation

**Files:**
- Create: `admin/package.json`
- Create: `admin/index.html`
- Create: `admin/src/main.jsx`
- Create: `admin/src/App.jsx`
- Create: `admin/src/api.js`
- Create: `admin/src/styles.css`
- Modify: root `package.json`

- [ ] **Step 1: Add admin package**

Create `admin/package.json`:

```json
{
  "name": "hardware-store-admin-web",
  "version": "1.0.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "vite --host 127.0.0.1",
    "build": "vite build",
    "preview": "vite preview --host 127.0.0.1"
  },
  "dependencies": {
    "@vitejs/plugin-react": "^4.3.0",
    "vite": "^4.2.0",
    "react": "^18.0.0",
    "react-dom": "^18.0.0"
  },
  "devDependencies": {}
}
```

- [ ] **Step 2: Add admin shell files**

Create `admin/index.html`, `admin/src/main.jsx`, `admin/src/App.jsx`, `admin/src/api.js`, and `admin/src/styles.css`.

`App.jsx` must include a login form when no token exists and a dashboard shell when logged in.

- [ ] **Step 3: Add root scripts**

Modify root `package.json` scripts:

```json
{
  "dev:admin": "npm --prefix admin run dev",
  "build:admin": "npm --prefix admin run build"
}
```

- [ ] **Step 4: Install admin dependencies**

Run: `npm install --prefix admin`

Expected: `admin/package-lock.json` is created.

- [ ] **Step 5: Build admin frontend**

Run: `npm run build:admin`

Expected: Vite build succeeds and outputs `admin/dist`.

- [ ] **Step 6: Commit**

Run:

```bash
git add package.json admin/package.json admin/package-lock.json admin/index.html admin/src
git commit -m "feat: add admin web foundation"
```

## Task 5: Admin Product and Category UI

**Files:**
- Modify: `admin/src/App.jsx`
- Modify: `admin/src/api.js`
- Modify: `admin/src/styles.css`

- [ ] **Step 1: Add API client functions**

Add functions for `login`, `me`, `listCategories`, `saveCategory`, `listProducts`, `saveProduct`, `deleteProduct`, `updateProductStatus`, `updateProductRecommended`, `uploadImage`.

- [ ] **Step 2: Add category management UI**

In `App.jsx`, add a category section with list, add/edit form, status selector, and sort order input.

- [ ] **Step 3: Add product list UI**

In `App.jsx`, add product search, filters, table/list, edit/delete buttons, status/recommended toggles.

- [ ] **Step 4: Add product edit form**

Add fields matching the `products` data model, including three feature fields and image upload.

- [ ] **Step 5: Verify frontend build**

Run: `npm run build:admin`

Expected: build succeeds.

- [ ] **Step 6: Commit**

Run:

```bash
git add admin/src
git commit -m "feat: add admin product management ui"
```

## Task 6: Runbook and End-to-End Verification

**Files:**
- Create: `docs/admin-system-runbook.md`
- Modify: `README.md`

- [ ] **Step 1: Add runbook**

Create `docs/admin-system-runbook.md` with:

- local install commands,
- `.env` setup,
- backend start,
- admin start,
- default login,
- data backup,
- cloud migration notes,
- verification checklist.

- [ ] **Step 2: Update README**

Add a short "后台管理系统" section linking to the runbook.

- [ ] **Step 3: Run final verification**

Run:

```bash
npm run test:server
npm run build:admin
```

Expected: server tests pass and admin build succeeds.

- [ ] **Step 4: Commit**

Run:

```bash
git add README.md docs/admin-system-runbook.md
git commit -m "docs: add admin system runbook"
```

## Self-Review

- Spec coverage: The plan covers backend API, admin frontend, SQLite storage, uploads, auth, public product APIs, runbook, and migration notes. Order/payment/member permissions are intentionally excluded per spec.
- Placeholder scan: No unresolved placeholder markers remain. Task 2 route generation and Task 3 upload details are scoped but must be implemented with the named functions and tests before claiming completion.
- Type consistency: Product and category field names match the design document and database schema. Public API names match the design document.
