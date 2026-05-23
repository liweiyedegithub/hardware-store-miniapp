/**
 * WeChat Cloud Adapter
 *
 * 通过微信云开发（wx.cloud）读写商品数据。
 * 需要在小程序 app.js 中配置 cloudEnvId 并开通云开发。
 */
const app = getApp()

function db() {
  return wx.cloud.database().collection(app.globalData.productCollection)
}

function list() {
  return db()
    .orderBy("updatedAt", "desc")
    .limit(100)
    .get()
    .then((res) => res.data)
}

function get(id) {
  return db()
    .doc(id)
    .get()
    .then((res) => res.data)
}

function create(product) {
  return wx.cloud.callFunction({
    name: "productAdmin",
    data: { action: "create", product }
  })
}

function update(id, product) {
  return wx.cloud.callFunction({
    name: "productAdmin",
    data: { action: "update", id, product }
  })
}

function remove(id) {
  return wx.cloud.callFunction({
    name: "productAdmin",
    data: { action: "delete", id }
  })
}

function uploadImage(tempFilePath) {
  const ext = tempFilePath.split(".").pop() || "png"
  const cloudPath = `products/${Date.now()}-${Math.random().toString(16).slice(2)}.${ext}`
  return wx.cloud.uploadFile({ cloudPath, filePath: tempFilePath }).then((res) => res.fileID)
}

/* ---------- 订单 ---------- */

function createOrder(order) {
  return wx.cloud
    .database()
    .collection("orders")
    .add({ data: order })
    .then((res) => ({ _id: res._id }))
}

function listOrders() {
  return wx.cloud
    .database()
    .collection("orders")
    .orderBy("createdAt", "desc")
    .limit(100)
    .get()
    .then((res) => res.data)
}

function getStore() {
  return Promise.resolve({
    shopName: app.globalData.shopName,
    phone: app.globalData.phone,
    wechat: app.globalData.wechat,
    address: app.globalData.address,
    pickupNotice: "已下单，请到店内提货。"
  })
}

module.exports = {
  list,
  get,
  create,
  update,
  remove,
  uploadImage,
  createOrder,
  listOrders,
  getStore
}
