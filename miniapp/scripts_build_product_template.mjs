import fs from "node:fs/promises";
import { SpreadsheetFile, Workbook } from "@oai/artifact-tool";

const root = "/Users/liweiye/Documents/Codex/2026-05-09/new-chat/laowang-lifting-store";
const outDir = `${root}/templates`;
const outPath = `${outDir}/老王起重商品初始化模板.xlsx`;

const workbook = Workbook.create();
const guide = workbook.worksheets.add("填写说明");
const sheet = workbook.worksheets.add("商品初始化表");
const dict = workbook.worksheets.add("分类字典");

guide.getRange("A1:F1").values = [["老王起重商品初始化模板", "", "", "", "", ""]];
guide.getRange("A3:F10").values = [
  ["使用步骤", "1. 在“商品初始化表”中填写商品，一行一个商品。", "", "", "", ""],
  ["", "2. 必填列：商品名称、分类、价格、单位、型号。", "", "", "", ""],
  ["", "3. 长宽高可以写 360mm、1.5m、按米裁剪等文本，不强制纯数字。", "", "", "", ""],
  ["", "4. 图片字段可以先空着，后续在小程序后台逐个上传照片。", "", "", "", ""],
  ["", "5. 状态填写 on 表示上架，off 表示下架。", "", "", "", ""],
  ["", "6. 推荐首页填写 TRUE/FALSE，TRUE 会作为首页推荐候选。", "", "", "", ""],
  ["", "7. 批量导入云开发时，表头名称不要改。", "", "", "", ""],
  ["", "8. 示例数据可删除后填写自己的真实商品。", "", "", "", ""]
];

const headers = [
  "商品名称",
  "分类",
  "价格",
  "单位",
  "销量/浏览量",
  "型号",
  "图标字",
  "品牌来源",
  "材质",
  "长",
  "宽",
  "高",
  "载荷/规格说明",
  "核心特点1",
  "核心特点2",
  "核心特点3",
  "详细介绍",
  "状态(on/off)",
  "推荐首页(TRUE/FALSE)",
  "图片1",
  "图片2",
  "图片3",
  "备注"
];

const sampleRows = [
  [
    "手拉葫芦 1 吨",
    "起重吊装",
    268,
    "台",
    326,
    "HSZ-1T",
    "1T",
    "河北保定工厂直供",
    "合金钢链条、锰钢吊钩、加厚钢板外壳",
    "360mm",
    "170mm",
    "150mm",
    "额定载荷 1 吨，标准起升高度 3 米",
    "双棘爪制动更稳",
    "合金钢链条耐磨",
    "仓库吊装常用规格",
    "适合仓库、车间、设备安装等轻中型吊装场景。用于预算估算时，请根据实际起升高度、作业频率和安全系数联系店主确认型号。",
    "on",
    true,
    "",
    "",
    "",
    "示例，可删除"
  ],
  [
    "弓形卸扣 4.75 吨",
    "索具配件",
    32,
    "个",
    776,
    "G209-4.75T",
    "卸",
    "山东索具产区",
    "合金钢锻造，表面镀锌",
    "约 120mm",
    "约 80mm",
    "销轴直径约 22mm",
    "工作载荷 4.75 吨",
    "锻造承载",
    "镀锌防锈",
    "吊装连接常用",
    "用于钢丝绳、吊带、吊钩之间的连接。选型时需按实际载荷、受力方向和安全系数确认。",
    "on",
    true,
    "",
    "",
    "",
    "示例，可删除"
  ],
  [
    "镀锌外六角螺栓 M12",
    "工业耗材",
    0.85,
    "套",
    9800,
    "M12x50",
    "M12",
    "浙江海盐紧固件产区",
    "碳钢 8.8 级，表面镀锌",
    "50mm",
    "M12 螺纹",
    "头部厚约 7.5mm",
    "8.8 级强度，具体批次以实物标识为准",
    "工程常用规格",
    "镀锌防锈",
    "可按数量预算",
    "适合钢结构、设备底座、支架固定等场景。批量采购可联系店主确认箱规和价格。",
    "on",
    false,
    "",
    "",
    "",
    "示例，可删除"
  ]
];

sheet.getRange("A1:W1").values = [headers];
sheet.getRange(`A2:W${sampleRows.length + 1}`).values = sampleRows;

dict.getRange("A1:D1").values = [["分类名称", "用途说明", "是否默认分类", "备注"]];
dict.getRange("A2:D5").values = [
  ["起重吊装", "手拉葫芦、电动葫芦、吊机等", true, "可继续增加细分类"],
  ["索具配件", "吊带、卸扣、钢丝绳、吊钩等", true, ""],
  ["五金工具", "角磨机、扳手、电动工具等", true, ""],
  ["工业耗材", "螺栓、手套、砂轮片、扎带等", true, ""]
];

guide.getRange("A1:F1").format = {
  font: { bold: true, size: 18, color: "#1f2933" },
  fill: { color: "#f4b000" }
};

sheet.getRange("A1:W1").format = {
  font: { bold: true, color: "#1f2933" },
  fill: { color: "#f4b000" },
  alignment: { horizontal: "center", vertical: "middle", wrapText: true }
};
dict.getRange("A1:D1").format = {
  font: { bold: true, color: "#ffffff" },
  fill: { color: "#2f3437" }
};
guide.getRange("A3:B10").format = {
  alignment: { vertical: "top", wrapText: true }
};

sheet.getRange("C2:C500").numberFormat = "0.00";
sheet.getRange("E2:E500").numberFormat = "0";

const widths = [
  180, 110, 85, 70, 95, 120, 75, 190, 240, 110, 110, 120, 260,
  190, 190, 190, 360, 110, 150, 160, 160, 160, 180
];
headers.forEach((_, index) => {
  const col = String.fromCharCode("A".charCodeAt(0) + index);
  sheet.getRange(`${col}:${col}`).columnWidthPx = widths[index];
});
guide.getRange("A:A").columnWidthPx = 120;
guide.getRange("B:B").columnWidthPx = 660;
dict.getRange("A:A").columnWidthPx = 130;
dict.getRange("B:B").columnWidthPx = 320;
dict.getRange("C:C").columnWidthPx = 120;
dict.getRange("D:D").columnWidthPx = 220;

await fs.mkdir(outDir, { recursive: true });
const output = await SpreadsheetFile.exportXlsx(workbook);
await output.save(outPath);
console.log(outPath);
