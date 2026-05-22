# Miniapp Admin Catalog Link Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Show categories and products created in the admin backend on the WeChat miniapp home page.

**Architecture:** Add a small catalog service in the miniapp that owns API base URL resolution, public endpoint calls, and upload image URL normalization. The index page consumes that service, renders loading/error/empty states, and filters loaded products by category on the client.

**Tech Stack:** Taro 4, React, JavaScript, Express public API.

---

### Task 1: Catalog Service

**Files:**
- Create: `src/services/catalog.js`
- Create: `src/services/catalog.test.mjs`
- Modify: `package.json`

- [ ] **Step 1: Write the failing test**

```js
import test from 'node:test'
import assert from 'node:assert/strict'
import {
  normalizeImageUrl,
  normalizeProduct,
  buildCatalogViewModel
} from './catalog.js'

test('normalizes backend upload paths into absolute image urls', () => {
  assert.equal(
    normalizeImageUrl('/uploads/a.png', 'http://localhost:3001'),
    'http://localhost:3001/uploads/a.png'
  )
  assert.equal(
    normalizeImageUrl('https://cdn.example.com/a.png', 'http://localhost:3001'),
    'https://cdn.example.com/a.png'
  )
})

test('builds category and product view data from public API payloads', () => {
  const view = buildCatalogViewModel({
    categories: [{ id: 2, name: '索具配件', sort_order: 2 }],
    products: [{
      id: 1,
      name: '测试商品 1',
      category_id: 2,
      category_name: '索具配件',
      price: 18,
      unit: '件',
      model: '1',
      material: '塑料',
      images: ['/uploads/a.png']
    }],
    baseUrl: 'http://localhost:3001'
  })

  assert.equal(view.categories[0].name, '全部')
  assert.equal(view.categories[1].name, '索具配件')
  assert.equal(view.products[0].coverUrl, 'http://localhost:3001/uploads/a.png')
  assert.equal(view.products[0].priceText, '¥18/件')
  assert.equal(view.products[0].metaText, '型号 1 · 塑料')
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test:miniapp`
Expected: FAIL because `src/services/catalog.js` does not exist.

- [ ] **Step 3: Implement the service**

Create `src/services/catalog.js` with:
- `API_BASE_URL`, defaulting to `http://localhost:3001` for local development.
- `normalizeImageUrl(url, baseUrl)`.
- `normalizeProduct(product, baseUrl)`.
- `buildCatalogViewModel({ categories, products, baseUrl })`.
- `fetchCatalog()` using `Taro.request` for `/api/public/categories` and `/api/public/products`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npm run test:miniapp`
Expected: PASS.

### Task 2: Miniapp Home Page

**Files:**
- Modify: `src/pages/index/index.jsx`
- Modify: `src/pages/index/index.scss`

- [ ] **Step 1: Replace the Hello World page**

Use `fetchCatalog()` from `src/services/catalog.js` on load. Render a home page with:
- page title and product count
- category tabs
- product cards
- loading text while fetching
- retry button on fetch failure
- empty state when no products are available

- [ ] **Step 2: Style the page**

Add compact, scan-friendly styles for WeChat miniapp:
- neutral background
- horizontal category row
- product image area with fallback icon text
- product details and price

- [ ] **Step 3: Build the miniapp**

Run: `npm run build:weapp`
Expected: build completes and outputs WeChat miniapp assets under `dist/`.

### Task 3: Verification

**Files:**
- No new files.

- [ ] **Step 1: Verify backend public API**

Run: `curl -s http://localhost:3001/api/public/products`
Expected: JSON includes the product added in the admin UI.

- [ ] **Step 2: Verify tests and builds**

Run:
```bash
npm run test:miniapp
npm run build:weapp
```

Expected: both commands pass.

- [ ] **Step 3: Commit**

```bash
git add docs/superpowers/plans/2026-05-22-miniapp-admin-catalog-link.md src/services/catalog.js src/services/catalog.test.mjs src/pages/index/index.jsx src/pages/index/index.scss package.json
git commit -m "feat: link miniapp catalog to admin api"
```
