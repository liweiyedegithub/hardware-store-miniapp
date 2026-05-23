/**
 * Unified API Interface
 *
 * 根据 config.mode 自动选择适配器，对外暴露统一接口。
 * 所有页面和工具模块应通过此模块访问数据，而不是直接调用 wx.cloud 或 wx.setStorage。
 *
 * 用法:
 *   const api = require("../../utils/api")
 *   api.listProducts().then(products => ...)
 *   api.saveProduct(id, form).then(result => ...)
 */
const config = require("./config")

function getAdapter() {
  switch (config.mode) {
    case "cloud":
      return require("./adapters/cloud")
    case "http":
      return require("./adapters/http")
    default:
      return require("./adapters/local")
  }
}

function listProducts() {
  return getAdapter().list()
}

function getProduct(id) {
  return getAdapter().get(id)
}

function saveProduct(id, product) {
  if (id) return getAdapter().update(id, product)
  return getAdapter().create(product)
}

function deleteProduct(id) {
  return getAdapter().remove(id)
}

function uploadImage(tempFilePath) {
  return getAdapter().uploadImage(tempFilePath)
}

/* ---------- 订单 ---------- */

function createOrder(order) {
  return getAdapter().createOrder(order)
}

function listOrders(filters) {
  return getAdapter().listOrders(filters)
}

function getStore() {
  return getAdapter().getStore()
}

module.exports = {
  mode: config.mode,
  listProducts,
  getProduct,
  saveProduct,
  deleteProduct,
  uploadImage,
  createOrder,
  listOrders,
  getStore
}
