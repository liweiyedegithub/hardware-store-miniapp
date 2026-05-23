const categories = [
  "全部",
  "起重吊装",
  "索具配件",
  "五金工具",
  "工业耗材"
]

const products = [
  {
    id: "chain-hoist-1t",
    name: "手拉葫芦 1 吨",
    category: "起重吊装",
    price: 268,
    unit: "台",
    sales: 326,
    model: "HSZ-1T",
    icon: "1T",
    brandSource: "河北保定工厂直供",
    material: "合金钢链条、锰钢吊钩、加厚钢板外壳",
    spec: { length: "360mm", width: "170mm", height: "150mm" },
    load: "额定载荷 1 吨，标准起升高度 3 米",
    features: ["双棘爪制动更稳", "合金钢链条耐磨", "仓库吊装常用规格"],
    description: "适合仓库、车间、设备安装等轻中型吊装场景。用于预算估算时，请根据实际起升高度、作业频率和安全系数联系店主确认型号。"
  },
  {
    id: "chain-hoist-2t",
    name: "手拉葫芦 2 吨",
    category: "起重吊装",
    price: 398,
    unit: "台",
    sales: 218,
    model: "HSZ-2T",
    icon: "2T",
    brandSource: "河北保定工厂直供",
    material: "合金钢链条、锰钢吊钩、冷轧钢罩壳",
    spec: { length: "410mm", width: "190mm", height: "170mm" },
    load: "额定载荷 2 吨，标准起升高度 3 米",
    features: ["承载更高", "结构紧凑", "适合设备吊装"],
    description: "2 吨手拉葫芦适合设备搬运、车间检修和管道安装等场景。页面价格用于预算参考，具体报价按链条长度和配置确认。"
  },
  {
    id: "electric-hoist-1t",
    name: "微型电动葫芦 1 吨",
    category: "起重吊装",
    price: 980,
    unit: "台",
    sales: 146,
    model: "PA1000",
    icon: "PA",
    brandSource: "浙江永康供应链",
    material: "铜芯电机、钢丝绳、铝合金电机壳",
    spec: { length: "520mm", width: "210mm", height: "330mm" },
    load: "单钩 500kg，双钩 1000kg",
    features: ["家装仓储适用", "遥控操作更省力", "钢丝绳加粗"],
    description: "适合楼房吊料、小型仓储、装修搬运等场景。使用前需确认电源、电压、安装梁承重和现场安全条件。"
  },
  {
    id: "webbing-sling-3t",
    name: "扁平吊装带 3 吨",
    category: "索具配件",
    price: 45,
    unit: "条",
    sales: 928,
    model: "EA-3T",
    icon: "3T",
    brandSource: "江苏泰州织带厂",
    material: "高强涤纶工业丝",
    spec: { length: "2m/3m/4m 可选", width: "75mm", height: "约 8mm 厚" },
    load: "额定载荷 3 吨，安全系数按批次说明确认",
    features: ["柔性吊装不易伤货", "多长度可选", "仓库常备耗材"],
    description: "扁平吊装带适合设备、钢材、木箱等物品的柔性吊装。使用前需检查磨损、割伤、断丝和标签信息。"
  },
  {
    id: "shackle-4-75t",
    name: "弓形卸扣 4.75 吨",
    category: "索具配件",
    price: 32,
    unit: "个",
    sales: 776,
    model: "G209-4.75T",
    icon: "卸",
    brandSource: "山东索具产区",
    material: "合金钢锻造，表面镀锌",
    spec: { length: "约 120mm", width: "约 80mm", height: "销轴直径约 22mm" },
    load: "工作载荷 4.75 吨",
    features: ["锻造承载", "镀锌防锈", "吊装连接常用"],
    description: "用于钢丝绳、吊带、吊钩之间的连接。选型时需按实际载荷、受力方向和安全系数确认。"
  },
  {
    id: "wire-rope-12mm",
    name: "钢丝绳 12mm",
    category: "索具配件",
    price: 9.8,
    unit: "米",
    sales: 1540,
    model: "6x19+FC",
    icon: "绳",
    brandSource: "江苏南通钢丝绳厂",
    material: "高碳钢丝，麻芯结构",
    spec: { length: "按米裁剪", width: "直径 12mm", height: "盘装发货" },
    load: "破断拉力需按检测批次确认",
    features: ["可按米裁剪", "耐磨抗拉", "适合牵引吊装"],
    description: "钢丝绳用于牵引、吊装和固定等场景。实际使用必须结合夹头、套环、载荷和安全规范确认。"
  },
  {
    id: "angle-grinder",
    name: "角磨机 100 型",
    category: "五金工具",
    price: 158,
    unit: "台",
    sales: 689,
    model: "S1M-100",
    icon: "磨",
    brandSource: "浙江金华工具供应链",
    material: "工程塑料机身、铜线电机、合金齿轮",
    spec: { length: "280mm", width: "95mm", height: "110mm" },
    load: "额定功率 850W",
    features: ["切割打磨两用", "握持紧凑", "常用耗材易配"],
    description: "适合金属切割、除锈、打磨等五金作业。需搭配合适砂轮片并做好防护。"
  },
  {
    id: "wrench-set",
    name: "双开口扳手套装",
    category: "五金工具",
    price: 68,
    unit: "套",
    sales: 1120,
    model: "6-22mm",
    icon: "扳",
    brandSource: "山东临沂五金批发",
    material: "铬钒钢，镜面抛光",
    spec: { length: "约 180mm 包装长", width: "约 95mm", height: "约 35mm" },
    load: "8 件套，常用规格 6-22mm",
    features: ["常用规格齐全", "铬钒钢耐用", "维修安装常备"],
    description: "适合机械维修、家具安装、管件紧固等日常五金场景。"
  },
  {
    id: "bolt-m12",
    name: "镀锌外六角螺栓 M12",
    category: "工业耗材",
    price: 0.85,
    unit: "套",
    sales: 9800,
    model: "M12x50",
    icon: "M12",
    brandSource: "浙江海盐紧固件产区",
    material: "碳钢 8.8 级，表面镀锌",
    spec: { length: "50mm", width: "M12 螺纹", height: "头部厚约 7.5mm" },
    load: "8.8 级强度，具体批次以实物标识为准",
    features: ["工程常用规格", "镀锌防锈", "可按数量预算"],
    description: "适合钢结构、设备底座、支架固定等场景。批量采购可联系店主确认箱规和价格。"
  },
  {
    id: "glove-nitrile",
    name: "耐磨劳保手套",
    category: "工业耗材",
    price: 3.5,
    unit: "双",
    sales: 4300,
    model: "N518",
    icon: "手",
    brandSource: "山东劳保用品批发",
    material: "尼龙针织内胆，丁腈涂层",
    spec: { length: "约 240mm", width: "掌宽约 105mm", height: "单双厚约 15mm" },
    load: "适合搬运、装配、仓储作业",
    features: ["防滑耐磨", "透气贴手", "适合批量采购"],
    description: "用于日常搬运、五金装配、仓库分拣等作业防护。不同工况需选择对应防护等级。"
  }
]

function getProduct(id) {
  return products.find((item) => item.id === id)
}

function searchProducts(keyword, category = "全部") {
  const key = (keyword || "").trim().toLowerCase()
  return products.filter((item) => {
    const matchCategory = category === "全部" || item.category === category
    const text = `${item.name} ${item.model} ${item.material} ${item.brandSource}`.toLowerCase()
    return matchCategory && (!key || text.includes(key))
  })
}

module.exports = {
  categories,
  products,
  getProduct,
  searchProducts
}
