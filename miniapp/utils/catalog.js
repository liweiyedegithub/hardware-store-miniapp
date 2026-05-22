/**
 * Product Catalog
 *
 * 统一商品目录，聚合静态数据和后台管理数据。
 *
 * ## 数据源模式
 *   设置 DATA_SOURCE 切换数据来源：
 *     'merged' - 静态商品 + 后台商品合并（当前默认，保证现有逻辑）
 *     'api'    - 仅从后端 API 读取（将来服务器就绪后切换）
 */
const base = require("../data/products")
const store = require("./productStore")

const DATA_SOURCE = "merged"

function normalize(item) {
  const id = item.id || item._id
  return Object.assign({}, item, {
    id,
    _id: item._id || id,
    sales: Number(item.sales || 0),
    price: Number(item.price || 0),
    unit: item.unit || "件",
    status: item.status || "on",
    features: item.features || [],
    spec: item.spec || { length: "", width: "", height: "" }
  })
}

function listCatalog() {
  return store
    .listProducts()
    .then((adminProducts) => {
      const activeAdmin = adminProducts
        .map(normalize)
        .filter((item) => item.status !== "off")

      if (DATA_SOURCE === "api") {
        return activeAdmin
      }

      const staticProducts = base.products.map(normalize)
      return activeAdmin.concat(staticProducts)
    })
    .catch((error) => {
      console.warn("[laowang-catalog] backend products unavailable, using built-in catalog", {
        errMsg: error?.errMsg || error?.message || String(error || "")
      })
      if (DATA_SOURCE === "api") return []
      return base.products.map(normalize)
    })
}

function searchCatalog(keyword, category = "全部") {
  const key = (keyword || "").trim().toLowerCase()
  return listCatalog().then((products) =>
    products.filter((item) => {
      const matchCategory = category === "全部" || item.category === category
      const text = `${item.name} ${item.model} ${item.material} ${item.brandSource}`.toLowerCase()
      return matchCategory && (!key || text.includes(key))
    })
  )
}

function getCatalogProduct(id) {
  return listCatalog().then((products) =>
    products.find((item) => item.id === id || item._id === id)
  )
}

module.exports = {
  categories: base.categories,
  listCatalog,
  searchCatalog,
  getCatalogProduct
}
