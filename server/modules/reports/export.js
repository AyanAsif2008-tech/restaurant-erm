import ExcelJS from 'exceljs';
import PDFDocument from 'pdfkit';

const format = (value, kind) => (kind === 'money' ? Number(value).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : String(value ?? ''));
// Spreadsheet apps treat text starting with these characters as a formula.
const safe = (value) => (typeof value === 'string' && /^[=+\-@\t\r]/.test(value) ? `'${value}` : value);

export async function toExcel(report, res) {
  const book = new ExcelJS.Workbook();
  const sheet = book.addWorksheet(report.title);
  sheet.columns = report.columns.map((c) => ({ header: c.label, key: c.key, width: c.kind === 'text' ? 28 : 16, style: c.kind === 'money' ? { numFmt: '#,##0.00' } : {} }));
  report.rows.forEach((row) => sheet.addRow(Object.fromEntries(Object.entries(row).map(([k, v]) => [k, safe(v)]))));
  sheet.getRow(1).font = { bold: true };
  sheet.addRow([]);
  Object.entries(report.summary).forEach(([label, value]) => sheet.addRow([label, value]));
  res.send(Buffer.from(await book.xlsx.writeBuffer()));
}

export function toPdf(report, res) {
  const doc = new PDFDocument({ size: 'A4', margin: 40, layout: report.columns.length > 5 ? 'landscape' : 'portrait' });
  doc.pipe(res);
  const width = doc.page.width - 80;
  const cell = width / report.columns.length;
  const line = (values, bold) => {
    if (doc.y > doc.page.height - 70) doc.addPage();
    const y = doc.y;
    doc.font(bold ? 'Helvetica-Bold' : 'Helvetica').fontSize(9);
    const height = Math.max(...values.map((v) => doc.heightOfString(v, { width: cell - 8 })));
    values.forEach((v, i) => doc.text(v, 40 + i * cell, y, { width: cell - 8, align: report.columns[i].kind === 'text' ? 'left' : 'right' }));
    doc.x = 40;
    doc.y = y + height + 6;
  };
  doc.font('Helvetica-Bold').fontSize(16).text(report.title);
  doc.font('Helvetica').fontSize(10).text(`${report.from} to ${report.to}  |  Amounts in ${report.currency}`).moveDown();
  line(report.columns.map((c) => c.label), true);
  report.rows.forEach((row) => line(report.columns.map((c) => format(row[c.key], c.kind))));
  doc.moveDown().font('Helvetica-Bold').fontSize(10);
  Object.entries(report.summary).forEach(([label, value]) => doc.text(`${label}: ${Number(value).toLocaleString('en-US')}`, 40));
  doc.end();
}
