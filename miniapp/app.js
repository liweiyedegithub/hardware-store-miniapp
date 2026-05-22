App({
  onLaunch() {
    const { cloudEnvId } = this.globalData
    if (cloudEnvId && cloudEnvId !== "YOUR_CLOUD_ENV_ID" && wx.cloud) {
      wx.cloud.init({
        env: cloudEnvId,
        traceUser: true
      })
    }
  },

  globalData: {
    shopName: "老王起重",
    phone: "13800000000",
    wechat: "laowang-qizhong",
    address: "五金机电市场 A 区 18 号",
    cloudEnvId: "YOUR_CLOUD_ENV_ID",
    productCollection: "products",
    orderNotifyTmplId: "YOUR_TMPL_ID"
  }
})
