const { listCatalog } = require("../../utils/catalog")
const { readCart, updateQuantity, toggleChecked, removeItem } = require("../../data/cart")

function composeCart() {
  const raw = readCart()
  return listCatalog().then((products) => {
    const items = raw.map((cartItem) => {
      const product = products.find((item) => item.id === cartItem.id || item._id === cartItem.id)
      return Object.assign({}, product, cartItem, {
        subtotal: product ? Number((product.price * cartItem.quantity).toFixed(2)) : 0
      })
    }).filter((item) => item.id && item.name)

    const checkedItems = items.filter((item) => item.checked)
    const total = checkedItems.reduce((sum, item) => sum + item.subtotal, 0)
    const count = checkedItems.reduce((sum, item) => sum + item.quantity, 0)

    return {
      items,
      total: Number(total.toFixed(2)),
      count
    }
  })
}

Page({
  data: {
    items: [],
    total: 0,
    count: 0
  },

  onShow() {
    this.refresh()
  },

  refresh() {
    composeCart().then((data) => this.setData(data))
  },

  toggle(event) {
    toggleChecked(event.currentTarget.dataset.id)
    this.refresh()
  },

  decrease(event) {
    const { id, quantity } = event.currentTarget.dataset
    updateQuantity(id, Number(quantity) - 1)
    this.refresh()
  },

  increase(event) {
    const { id, quantity } = event.currentTarget.dataset
    updateQuantity(id, Number(quantity) + 1)
    this.refresh()
  },

  remove(event) {
    removeItem(event.currentTarget.dataset.id)
    this.refresh()
  },

  goDetail(event) {
    wx.navigateTo({
      url: `/pages/detail/detail?id=${event.currentTarget.dataset.id}`
    })
  },

  goCategory() {
    wx.switchTab({
      url: "/pages/category/category"
    })
  },

  requestQuote() {
    if (!this.data.count) {
      wx.showToast({
        title: "请先选择商品",
        icon: "none"
      })
      return
    }

    wx.navigateTo({
      url: "/pages/checkout/checkout"
    })
  },

  goOrders() {
    wx.navigateTo({
      url: "/pages/orders/orders"
    })
  }
})
