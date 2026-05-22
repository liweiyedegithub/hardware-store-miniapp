/**
 * 订单通知云函数
 *
 * 用户下单后，通过微信订阅消息通知店主。
 *
 * 配置步骤：
 * 1. 在微信公众平台开通订阅消息
 * 2. 选用「新订单提醒」类模板
 * 3. 将模板 ID 填入 app.js 的 orderNotifyTmplId
 * 4. 在云开发控制台添加环境变量 ADMIN_OPENID
 */
const cloud = require("wx-server-sdk")

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

exports.main = async (event) => {
  const { orderId } = event

  try {
    // 发送订阅消息给店主
    // 需要在微信公众平台申请模板后替换 TEMPLATE_ID
    const result = await cloud.openapi.subscribeMessage.send({
      touser: process.env.ADMIN_OPENID || "",
      templateId: process.env.NOTIFY_TMPL_ID || "",
      data: {
        thing1: { value: "新订单" },
        time2: { value: new Date().toLocaleString("zh-CN") },
        thing3: { value: `订单号: ${orderId}` },
        phrase4: { value: "请及时处理" }
      },
      page: "pages/orders/orders"
    })

    return { code: 0, data: result }
  } catch (err) {
    return { code: -1, msg: err.message }
  }
}
