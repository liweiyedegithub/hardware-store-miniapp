const app = getApp()

Page({
  data: {
    shopName: "老王起重",
    phone: "13800000000",
    wechat: "laowang-qizhong",
    address: "五金机电市场 A 区 18 号",
    subscribed: false
  },

  onLoad() {
    this.setData({
      shopName: app.globalData.shopName,
      phone: app.globalData.phone,
      wechat: app.globalData.wechat,
      address: app.globalData.address || "五金机电市场 A 区 18 号"
    })
  },

  copyWechat() {
    wx.setClipboardData({
      data: this.data.wechat,
      success() {
        wx.showToast({
          title: "微信号已复制",
          icon: "success"
        })
      }
    })
  },

  callPhone() {
    wx.makePhoneCall({
      phoneNumber: this.data.phone
    })
  },

  goOrders() {
    wx.navigateTo({
      url: "/pages/orders/orders"
    })
  },

  subscribeNotify() {
    const tmplId = app.globalData.orderNotifyTmplId
    if (!tmplId || tmplId === "YOUR_TMPL_ID") {
      wx.showToast({
        title: "暂未配置通知模板",
        icon: "none"
      })
      return
    }

    wx.requestSubscribeMessage({
      tmplIds: [tmplId],
      success: (res) => {
        if (res[tmplId] === "accept") {
          this.setData({ subscribed: true })
          wx.showToast({ title: "订阅成功", icon: "success" })
        }
      },
      fail() {
        wx.showToast({ title: "订阅失败", icon: "none" })
      }
    })
  }
})
