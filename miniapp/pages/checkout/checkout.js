const { readCart, writeCart, removeItem } = require("../../data/cart")
const { listCatalog } = require("../../utils/catalog")
const { createOrder, getStoreInfo, getSavedContact, loadStoreInfo } = require("../../data/order")

function composeCart() {
  const raw = readCart()
  return listCatalog().then((products) => {
    const items = raw
      .filter((item) => item.checked)
      .map((cartItem) => {
        const product = products.find((p) => p.id === cartItem.id || p._id === cartItem.id)
        return Object.assign({}, product, cartItem, {
          subtotal: product ? Number((product.price * cartItem.quantity).toFixed(2)) : 0
        })
      })
      .filter((item) => item.id && item.name)

    const count = items.reduce((sum, item) => sum + item.quantity, 0)
    const total = Number(items.reduce((sum, item) => sum + item.subtotal, 0).toFixed(2))

    return { items, total, count }
  })
}

Page({
  data: {
    items: [],
    total: 0,
    count: 0,
    store: {},
    contact: { name: "", phone: "" },
    submitting: false
  },

  onLoad() {
    this.setData({
      store: getStoreInfo(),
      contact: getSavedContact()
    })
    loadStoreInfo().then((store) => this.setData({ store }))
  },

  onShow() {
    composeCart().then((data) => {
      if (!data.items.length) {
        wx.showToast({ title: "请先选择商品", icon: "none" })
        setTimeout(() => wx.navigateBack(), 800)
        return
      }
      this.setData(data)
    })
  },

  bindName(event) {
    this.setData({ "contact.name": event.detail.value })
  },

  bindPhone(event) {
    this.setData({ "contact.phone": event.detail.value })
  },

  submit() {
    const { items, total, count, contact, submitting } = this.data
    if (submitting) return
    if (!contact.name || !contact.phone) {
      wx.showToast({ title: "请填写姓名和手机号", icon: "none" })
      return
    }

    this.setData({ submitting: true })

    createOrder(items, total, count, contact).then((res) => {
      this.setData({ submitting: false })

      if (res.blocked) {
        wx.showModal({
          title: "下单受限",
          content: "10 分钟内已有订单，如需多笔订单请联系店主。",
          confirmText: "联系店主",
          cancelText: "知道了",
          success(modal) {
            if (modal.confirm) {
              wx.switchTab({ url: "/pages/contact/contact" })
            }
          }
        })
        return
      }

      // 从预算车中移除已下单的商品
      const cart = readCart()
      const orderedIds = items.map((item) => item.id)
      writeCart(cart.filter((item) => !orderedIds.includes(item.id)))

      const store = this.data.store
      wx.showModal({
        title: "已下单",
        content: `${store.pickupNotice || "已下单，请到店内提货。"}\n地址：${store.address}\n电话：${store.phone}`,
        showCancel: false,
        confirmText: "查看订单",
        success() {
          wx.redirectTo({ url: "/pages/orders/orders" })
        }
      })
    }).catch(() => {
      this.setData({ submitting: false })
      wx.showToast({ title: "下单失败，请重试", icon: "none" })
    })
  }
})
