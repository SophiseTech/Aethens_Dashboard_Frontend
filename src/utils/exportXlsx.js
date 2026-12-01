import * as XLSX from 'xlsx';

const MAX_SHEET_NAME = 31; // Excel's limit
const WIDTH_SAMPLE_ROWS = 200;

// Writes `rows` (array of flat objects; keys become the header row) to an .xlsx file and
// downloads it, with columns sized to their content. Shared by any table export.
export function exportRowsToXlsx({ rows = [], sheetName = 'Sheet1', fileName = 'export.xlsx' }) {
  const worksheet = XLSX.utils.json_to_sheet(rows);
  const keys = Object.keys(rows[0] || {});
  worksheet['!cols'] = keys.map((key) => ({
    wch: Math.max(key.length, ...rows.slice(0, WIDTH_SAMPLE_ROWS).map((row) => String(row[key] ?? '').length)) + 2,
  }));

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName.slice(0, MAX_SHEET_NAME));
  XLSX.writeFile(workbook, fileName.endsWith('.xlsx') ? fileName : `${fileName}.xlsx`);
}
