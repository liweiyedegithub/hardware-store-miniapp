import ExcelJS from 'exceljs'

export const productColumns = [
  ['id', 'id'],
  ['name', '商品名称'],
  ['category_name', '分类名称'],
  ['model', '型号'],
  ['unit', '单位'],
  ['price', '价格'],
  ['icon_text', '图标文字'],
  ['brand_source', '品牌/产地'],
  ['material', '材质'],
  ['length', '长度'],
  ['width', '宽度'],
  ['height', '高度'],
  ['load_spec', '承重/规格'],
  ['feature_1', '卖点 1'],
  ['feature_2', '卖点 2'],
  ['feature_3', '卖点 3'],
  ['description', '描述'],
  ['status', '状态'],
  ['is_recommended', '推荐'],
  ['sort_order', '排序'],
  ['images', '图片URL']
]

export function workbookBuffer(workbook) {
  return workbook.xlsx.writeBuffer().then((buffer) => Buffer.from(buffer))
}

export function sendWorkbook(res, filename, buffer) {
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`)
  res.send(buffer)
}

export function createOrderWorkbook(orders) {
  const workbook = new ExcelJS.Workbook()
  const sheet = workbook.addWorksheet('订单明细')
  sheet.addRow([
    '订单号',
    '下单人',
    '手机号',
    '订单状态',
    '订单总额',
    '商品总数',
    '后台备注',
    '下单时间',
    '商品ID',
    '商品名称',
    '型号',
    '单价',
    '单位',
    '数量',
    '小计'
  ])

  for (const order of orders) {
    const items = order.items?.length ? order.items : [{}]
    for (const item of items) {
      sheet.addRow([
        order.id,
        order.contact?.name || '',
        order.contact?.phone || '',
        order.status,
        order.total,
        order.count,
        order.admin_note || '',
        order.created_at || new Date(order.createdAt).toISOString(),
        item.id || '',
        item.name || '',
        item.model || '',
        item.price || 0,
        item.unit || '',
        item.quantity || 0,
        item.subtotal || 0
      ])
    }
  }

  sheet.columns.forEach((column) => {
    column.width = 16
  })
  return workbook
}

export function createProductWorkbook(products = []) {
  const workbook = new ExcelJS.Workbook()
  const sheet = workbook.addWorksheet('商品')
  sheet.addRow(productColumns.map(([, label]) => label))
  for (const product of products) {
    sheet.addRow(productColumns.map(([field]) => {
      if (field === 'images') return (product.images || []).join('\n')
      return product[field] ?? ''
    }))
  }
  sheet.columns.forEach((column) => {
    column.width = 18
  })
  return workbook
}

export function createProductTemplateWorkbook() {
  const workbook = createProductWorkbook([])
  const sheet = workbook.getWorksheet('商品')
  sheet.addRow([
    '',
    '示例商品',
    '起重吊装',
    'MODEL-1',
    '件',
    100,
    '五',
    '河北保定',
    '合金钢',
    '100mm',
    '50mm',
    '30mm',
    '1T',
    '卖点一',
    '卖点二',
    '卖点三',
    '商品描述',
    'on',
    1,
    1,
    'https://example.com/product.png'
  ])
  return workbook
}

export async function parseProductWorkbook(buffer) {
  const workbook = new ExcelJS.Workbook()
  await workbook.xlsx.load(buffer)
  const sheet = workbook.getWorksheet('商品') || workbook.worksheets[0]
  if (!sheet) return []

  const rows = []
  sheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return
    const values = {}
    productColumns.forEach(([field], index) => {
      const value = row.getCell(index + 1).value
      values[field] = value && typeof value === 'object' && 'text' in value ? value.text : value
    })
    if (Object.values(values).some((value) => value !== null && value !== undefined && String(value).trim() !== '')) {
      rows.push({ rowNumber, values })
    }
  })
  return rows
}
