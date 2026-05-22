const { getCatalogProduct } = require("../../utils/catalog")
const { addToCart } = require("../../data/cart")

Page({
  data: {
    product: null,
    quantity: 1
  },

  onLoad(options) {
    getCatalogProduct(options.id).then((product) => {
      if (!product) {
        wx.showToast({ title: "商品不存在", icon: "none" })
        setTimeout(() => wx.navigateBack(), 800)
        return
      }

      wx.setNavigationBarTitle({ title: product.name })
      this.setData({ product })
    })
  },

  decrease() {
    this.setData({
      quantity: Math.max(1, this.data.quantity - 1)
    })
  },

  increase() {
    this.setData({
      quantity: this.data.quantity + 1
    })
  },

  addCart() {
    addToCart(this.data.product, this.data.quantity)
    wx.showToast({
      title: "已加入预算车",
      icon: "success"
    })
  },

  goCart() {
    wx.switchTab({
      url: "/pages/cart/cart"
    })
  }
})
