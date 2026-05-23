import { Router } from 'express'
import { requireAuth } from '../auth.js'
import { getStoreSettings, updateStoreSettings } from '../repositories/storeRepository.js'
import { optionalString, requireString } from '../validators.js'

export const settingsRoutes = Router()

function storeInput(body) {
  return {
    shopName: requireString(body?.shopName, '店铺名称'),
    phone: requireString(body?.phone, '联系电话'),
    wechat: optionalString(body?.wechat, '微信号', ''),
    address: requireString(body?.address, '店铺地址'),
    pickupNotice: optionalString(body?.pickupNotice, '提货提示', '已下单，请到店内提货。')
  }
}

settingsRoutes.use(requireAuth)

settingsRoutes.get('/store', (_req, res) => {
  res.json({ store: getStoreSettings() })
})

settingsRoutes.put('/store', (req, res, next) => {
  try {
    res.json({ store: updateStoreSettings(storeInput(req.body)) })
  } catch (error) {
    next(error)
  }
})
