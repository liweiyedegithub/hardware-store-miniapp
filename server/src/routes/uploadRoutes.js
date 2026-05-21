import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { Router } from 'express'
import multer from 'multer'
import { requireAuth } from '../auth.js'
import { config } from '../config.js'
import { getDb } from '../db.js'
import { httpError } from '../httpError.js'
import {
  createProductImage,
  deleteProductImage,
  getProductImage
} from '../repositories/uploadRepository.js'
import { numberValue } from '../validators.js'

export const uploadRoutes = Router()

fs.mkdirSync(config.uploadDir, { recursive: true })

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1
  }
})

uploadRoutes.use(requireAuth)

uploadRoutes.post('/images', singleImageUpload, (req, res, next) => {
  let savedPath
  try {
    if (!req.file) {
      throw httpError(400, 'VALIDATION_ERROR', '请上传图片')
    }

    const imageType = detectImageType(req.file.buffer)
    if (!imageType) {
      throw httpError(400, 'VALIDATION_ERROR', '只支持 JPG、PNG、GIF 或 WebP 图片')
    }

    const productId = req.body?.product_id ? numberValue(req.body.product_id, '商品ID') : null
    if (productId !== null) {
      assertProductExists(productId)
    }

    const sortOrder = numberValue(req.body?.sort_order, '排序', 0)
    const filename = `${Date.now()}-${crypto.randomUUID()}.${imageType.ext}`
    savedPath = path.join(config.uploadDir, filename)
    fs.writeFileSync(savedPath, req.file.buffer)

    const image = createProductImage({
      productId,
      url: `/uploads/${filename}`,
      sortOrder
    })
    res.json({ image })
  } catch (error) {
    if (savedPath && fs.existsSync(savedPath)) {
      fs.unlinkSync(savedPath)
    }
    next(error)
  }
})

uploadRoutes.delete('/images/:id', (req, res, next) => {
  try {
    const image = getProductImage(Number(req.params.id))
    removeUploadFile(image.url)
    deleteProductImage(image.id)
    res.status(204).end()
  } catch (error) {
    next(error)
  }
})

function singleImageUpload(req, res, next) {
  upload.single('image')(req, res, (error) => {
    if (!error) {
      next()
      return
    }

    if (error instanceof multer.MulterError) {
      const status = error.code === 'LIMIT_FILE_SIZE' ? 413 : 400
      next(httpError(status, error.code, uploadErrorMessage(error.code)))
      return
    }

    next(error)
  })
}

function uploadErrorMessage(code) {
  if (code === 'LIMIT_FILE_SIZE') {
    return '图片不能超过 5MB'
  }
  if (code === 'LIMIT_UNEXPECTED_FILE') {
    return '请使用 image 字段上传图片'
  }
  return '图片上传失败'
}

function detectImageType(buffer) {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { ext: 'jpg' }
  }
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { ext: 'png' }
  }
  if (
    buffer.length >= 6 &&
    buffer[0] === 0x47 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x38 &&
    (buffer[4] === 0x37 || buffer[4] === 0x39) &&
    buffer[5] === 0x61
  ) {
    return { ext: 'gif' }
  }
  if (
    buffer.length >= 12 &&
    buffer.toString('ascii', 0, 4) === 'RIFF' &&
    buffer.toString('ascii', 8, 12) === 'WEBP'
  ) {
    return { ext: 'webp' }
  }
  return undefined
}

function assertProductExists(productId) {
  const product = getDb().prepare('SELECT id FROM products WHERE id = ?').get(productId)
  if (!product) {
    throw httpError(404, 'PRODUCT_NOT_FOUND', '商品不存在')
  }
}

function removeUploadFile(url) {
  const filePath = uploadFilePath(url)
  if (!filePath) {
    return
  }
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath)
  }
}

function uploadFilePath(url) {
  if (!url.startsWith('/uploads/')) {
    return undefined
  }
  const uploadRoot = path.resolve(config.uploadDir)
  const filePath = path.resolve(uploadRoot, path.basename(url))
  if (!filePath.startsWith(`${uploadRoot}${path.sep}`)) {
    return undefined
  }
  return filePath
}
