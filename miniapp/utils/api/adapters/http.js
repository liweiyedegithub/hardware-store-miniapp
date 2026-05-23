/**
 * HTTP API Adapter
 *
 * 对接当前 Express 后台公开接口：
 *   GET /api/public/products
 *   GET /api/public/products/:id
 *
 * 商品新增、编辑、图片上传继续在独立 Web 管理后台中完成，小程序端只读取上架商品。
 */
const config = require("../config")

function joinUrl(baseURL, path) {
  return `${baseURL.replace(/\/$/, "")}/${path.replace(/^\//, "")}`
}

function normalizeTime(value) {
  if (!value) return Date.now()
  const parsed = Date.parse(value)
  return Number.isFinite(parsed) ? parsed : Date.now()
}

function normalizeImageUrl(url) {
  if (!url) return ""
  if (/^https?:\/\//i.test(url)) return url
  return joinUrl(config.http.assetBaseURL || config.http.baseURL, url)
}

function normalizeProduct(product) {
  const id = String(product.id || product._id || "")

  return {
    id,
    _id: id,
    name: product.name || "未命名商品",
    category: product.category_name || product.category || "未分类",
    price: Number(product.price || 0),
    unit: product.unit || "件",
    sales: Number(product.sales || 0),
    model: product.model || "",
    icon: product.icon_text || product.icon || "五",
    brandSource: product.brand_source || product.brandSource || "",
    material: product.material || "",
    spec: {
      length: product.length || product.spec?.length || "",
      width: product.width || product.spec?.width || "",
      height: product.height || product.spec?.height || ""
    },
    load: product.load_spec || product.load || "",
    features: [
      product.feature_1,
      product.feature_2,
      product.feature_3,
      ...(Array.isArray(product.features) ? product.features : [])
    ].filter(Boolean),
    description: product.description || "",
    status: product.status || "on",
    isRecommended: Boolean(product.is_recommended || product.isRecommended),
    images: (product.images || []).map(normalizeImageUrl).filter(Boolean),
    createdAt: normalizeTime(product.created_at || product.createdAt),
    updatedAt: normalizeTime(product.updated_at || product.updatedAt)
  }
}

function logRequestFailure(url, error) {
  console.warn("[laowang-api] request failed", {
    url,
    errMsg: error?.errMsg || error?.message || String(error || "")
  })
}

function request(path, options = {}) {
  const { baseURL, baseURLs, timeout } = config.http
  const urls = (Array.isArray(baseURLs) && baseURLs.length ? baseURLs : [baseURL])
    .filter(Boolean)
    .map((url) => joinUrl(url, path))

  return new Promise((resolve, reject) => {
    function tryRequest(index, lastError) {
      const url = urls[index]
      if (!url) {
        reject(lastError || new Error("没有可用的 API 地址"))
        return
      }

      wx.request({
        url,
        timeout,
        header: {
          "Content-Type": "application/json"
        },
        ...options,
        success(res) {
          if (res.statusCode >= 200 && res.statusCode < 300) {
            console.info("[laowang-api] request ok", {
              url,
              statusCode: res.statusCode
            })
            resolve(res.data || {})
            return
          }

          logRequestFailure(url, new Error(`HTTP ${res.statusCode}`))
          tryRequest(index + 1, new Error(`HTTP ${res.statusCode}`))
        },
        fail(error) {
          logRequestFailure(url, error)
          tryRequest(index + 1, error)
        }
      })
    }

    tryRequest(0)
  })
}

function list() {
  return request("/products").then((data) => (data.products || []).map(normalizeProduct))
}

function get(id) {
  return request(`/products/${id}`).then((data) => normalizeProduct(data.product || {}))
}

function readonlyWrite() {
  return Promise.reject(new Error("请在 Web 管理后台维护商品"))
}

function createOrder(order) {
  return request("/orders", {
    method: "POST",
    data: order
  }).then((data) => data.order || {})
}

function listOrders(filters = {}) {
  const q = filters.phone || filters.q
  const query = q ? `?q=${encodeURIComponent(q)}` : ""
  return request(`/orders${query}`).then((data) => data.orders || [])
}

function getStore() {
  return request("/store").then((data) => data.store || {})
}

module.exports = {
  list,
  get,
  create: readonlyWrite,
  update: readonlyWrite,
  remove: readonlyWrite,
  uploadImage: readonlyWrite,
  createOrder,
  listOrders,
  getStore
}
