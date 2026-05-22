import { FileBlob, SpreadsheetFile } from "@oai/artifact-tool";

const path = "/Users/liweiye/Documents/Codex/2026-05-09/new-chat/laowang-lifting-store/templates/老王起重商品初始化模板.xlsx";
const input = await FileBlob.load(path);
const workbook = await SpreadsheetFile.importXlsx(input);
const inspect = await workbook.inspect({
  kind: "table",
  range: "商品初始化表!A1:W4",
  include: "values",
  tableMaxRows: 4,
  tableMaxCols: 23
});
console.log(inspect.ndjson);
