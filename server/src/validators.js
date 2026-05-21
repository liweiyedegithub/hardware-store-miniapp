import { httpError } from './httpError.js'

export function requireString(value, field) {
  if (typeof value !== 'string' || value.trim() === '') {
    throw httpError(400, 'VALIDATION_ERROR', `${field}不能为空`)
  }
  return value.trim()
}

export function optionalString(value, field, fallback = '') {
  if (value === undefined || value === null) {
    return fallback
  }
  if (typeof value !== 'string') {
    throw httpError(400, 'VALIDATION_ERROR', `${field}必须是字符串`)
  }
  return value.trim()
}

export function numberValue(value, field, fallback = 0) {
  if (value === undefined || value === null || value === '') {
    return fallback
  }
  const number = Number(value)
  if (!Number.isFinite(number)) {
    throw httpError(400, 'VALIDATION_ERROR', `${field}必须是数字`)
  }
  return number
}

export function boolInt(value, field, fallback = 0) {
  if (value === undefined || value === null || value === '') {
    return fallback
  }
  if (value === true || value === 1 || value === '1' || value === 'true') {
    return 1
  }
  if (value === false || value === 0 || value === '0' || value === 'false') {
    return 0
  }
  throw httpError(400, 'VALIDATION_ERROR', `${field}必须是布尔值`)
}

export function enumValue(value, field, allowed, fallback) {
  const selected = value === undefined || value === null || value === '' ? fallback : value
  if (!allowed.includes(selected)) {
    throw httpError(400, 'VALIDATION_ERROR', `${field}不合法`)
  }
  return selected
}
