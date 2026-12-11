import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { Expense, ReportSummary, Sale } from '../types/business';
import {
  formatDisplayDate,
  formatDisplayDateTime,
  SHOP_NAME,
} from './format';

let cachedRegularFont: string | null = null;
let cachedBoldFont: string | null = null;

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

async function ensurePdfNairaFont(doc: jsPDF): Promise<{ fontName: string; currencySymbol: string }> {
  try {
    if (!cachedRegularFont) {
      const res = await fetch('/fonts/NotoSans-Regular.ttf');
      if (res.ok) {
        cachedRegularFont = arrayBufferToBase64(await res.arrayBuffer());
      }
    }
    if (!cachedBoldFont) {
      const res = await fetch('/fonts/NotoSans-Bold.ttf');
      if (res.ok) {
        cachedBoldFont = arrayBufferToBase64(await res.arrayBuffer());
      }
    }

    if (cachedRegularFont) {
      doc.addFileToVFS('NotoSans-Regular.ttf', cachedRegularFont);
      doc.addFont('NotoSans-Regular.ttf', 'NotoSans', 'normal');
      if (cachedBoldFont) {
        doc.addFileToVFS('NotoSans-Bold.ttf', cachedBoldFont);
        doc.addFont('NotoSans-Bold.ttf', 'NotoSans', 'bold');
      } else {
        doc.addFont('NotoSans-Regular.ttf', 'NotoSans', 'bold');
      }
      doc.setFont('NotoSans', 'normal');
      return { fontName: 'NotoSans', currencySymbol: '₦' };
    }
  } catch {
    // Fallback to standard PDF font if custom font could not load
  }

  return { fontName: 'helvetica', currencySymbol: 'NGN ' };
}

function formatPdfCurrency(amount: number, symbol: string): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const formatted = new Intl.NumberFormat('en-NG', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Math.abs(safe));
  return `${safe < 0 ? '-' : ''}${symbol}${formatted}`;
}

export async function downloadReportPDF(
  summary: ReportSummary,
  salesInPeriod: Sale[],
  expensesInPeriod: Expense[]
): Promise<void> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const { fontName, currencySymbol } = await ensurePdfNairaFont(doc);

  const pageWidth = doc.internal.pageSize.getWidth();

  // Dark Blue Header Band
  doc.setFillColor(11, 31, 58);
  doc.rect(0, 0, pageWidth, 34, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont(fontName, 'bold');
  doc.setFontSize(15);
  doc.text(SHOP_NAME, 14, 14);

  doc.setFont(fontName, 'normal');
  doc.setFontSize(10);
  doc.text(`Financial Report  ·  Date / Period: ${summary.periodLabel}`, 14, 22);
  doc.setFontSize(8.5);
  doc.setTextColor(203, 213, 225);
  doc.text(`Generated: ${formatDisplayDateTime(new Date().toISOString())}`, 14, 28);

  doc.setTextColor(15, 23, 42);
  doc.setFont(fontName, 'bold');
  doc.setFontSize(11);
  doc.text('Financial Summary', 14, 44);

  autoTable(doc, {
    startY: 48,
    head: [['Date / Period', 'Sales', 'Gross Profit', 'Expenses', 'Net Profit']],
    body: [
      [
        summary.periodLabel,
        formatPdfCurrency(summary.totalSales, currencySymbol),
        formatPdfCurrency(summary.totalProfit, currencySymbol),
        formatPdfCurrency(summary.totalExpenses, currencySymbol),
        formatPdfCurrency(summary.netProfit, currencySymbol),
      ],
    ],
    styles: {
      font: fontName,
      fontSize: 9.5,
      cellPadding: 3.5,
    },
    headStyles: {
      fillColor: [15, 41, 74],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    bodyStyles: {
      fontStyle: 'bold',
      textColor: [15, 23, 42],
    },
    columnStyles: {
      1: { halign: 'right' },
      2: { halign: 'right' },
      3: { halign: 'right' },
      4: { halign: 'right', textColor: summary.netProfit >= 0 ? [21, 128, 61] : [185, 28, 28] },
    },
  });

  let currentY = (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 72;

  currentY += 10;
  doc.setFont(fontName, 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text('Breakdown by Date', 14, currentY);

  autoTable(doc, {
    startY: currentY + 4,
    head: [['Date', 'Sales', 'Profit', 'Expenses', 'Net Profit']],
    body:
      summary.rows.length > 0
        ? summary.rows.map((row) => [
            row.label,
            formatPdfCurrency(row.sales, currencySymbol),
            formatPdfCurrency(row.profit, currencySymbol),
            formatPdfCurrency(row.expenses, currencySymbol),
            formatPdfCurrency(row.netProfit, currencySymbol),
          ])
        : [['No records in this period', '-', '-', '-', '-']],
    styles: {
      font: fontName,
      fontSize: 9,
      cellPadding: 3,
    },
    headStyles: {
      fillColor: [21, 128, 61],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    columnStyles: {
      1: { halign: 'right' },
      2: { halign: 'right' },
      3: { halign: 'right' },
      4: { halign: 'right' },
    },
  });

  currentY = (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? currentY + 25;

  if (salesInPeriod.length > 0) {
    currentY += 10;
    if (currentY > 245) {
      doc.addPage();
      currentY = 18;
    }
    doc.setFont(fontName, 'bold');
    doc.setFontSize(11);
    doc.text(`Sales Transactions (${salesInPeriod.length})`, 14, currentY);

    autoTable(doc, {
      startY: currentY + 4,
      head: [['Date', 'Receipt #', 'Method', 'Items', 'Sales', 'Profit']],
      body: salesInPeriod.map((s) => [
        formatDisplayDate(s.date),
        s.receiptNumber,
        s.paymentMethod,
        s.items.map((i) => `${i.productName} x${i.quantity}`).join(', '),
        formatPdfCurrency(s.totalAmount, currencySymbol),
        formatPdfCurrency(s.totalProfit, currencySymbol),
      ]),
      styles: {
        font: fontName,
        fontSize: 8.5,
        cellPadding: 2.5,
      },
      headStyles: {
        fillColor: [11, 31, 58],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
      },
      columnStyles: {
        4: { halign: 'right' },
        5: { halign: 'right' },
      },
    });

    currentY = (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? currentY + 20;
  }

  if (expensesInPeriod.length > 0) {
    currentY += 10;
    if (currentY > 245) {
      doc.addPage();
      currentY = 18;
    }
    doc.setFont(fontName, 'bold');
    doc.setFontSize(11);
    doc.text(`Expenses (${expensesInPeriod.length})`, 14, currentY);

    autoTable(doc, {
      startY: currentY + 4,
      head: [['Date', 'Title', 'Category', 'Amount']],
      body: expensesInPeriod.map((e) => [
        formatDisplayDate(e.date),
        e.title,
        e.category,
        formatPdfCurrency(e.amount, currencySymbol),
      ]),
      styles: {
        font: fontName,
        fontSize: 8.5,
        cellPadding: 2.5,
      },
      headStyles: {
        fillColor: [11, 31, 58],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
      },
      columnStyles: {
        3: { halign: 'right' },
      },
    });
  }

  const safeFilePeriod = summary.startDate === summary.endDate
    ? summary.startDate
    : `${summary.startDate}_to_${summary.endDate}`;
  doc.save(`MAC_ECHE_Report_${safeFilePeriod}.pdf`);
}

export async function downloadReceiptPDF(sale: Sale): Promise<void> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: [80, 180] });
  const { fontName, currencySymbol } = await ensurePdfNairaFont(doc);

  let y = 10;
  doc.setFont(fontName, 'bold');
  doc.setFontSize(10);
  doc.text(SHOP_NAME, 40, y, { align: 'center', maxWidth: 72 });
  y += 9;

  doc.setFont(fontName, 'normal');
  doc.setFontSize(8);
  doc.text(`Receipt: ${sale.receiptNumber}`, 6, y);
  y += 4.5;
  doc.text(`Date: ${formatDisplayDateTime(sale.createdAt)}`, 6, y);
  y += 4.5;
  doc.text(`Payment: ${sale.paymentMethod}`, 6, y);
  y += 4.5;
  if (sale.customerName) {
    doc.text(`Customer: ${sale.customerName}`, 6, y);
    y += 4.5;
  }

  doc.setDrawColor(180);
  doc.line(6, y, 74, y);
  y += 5;

  doc.setFont(fontName, 'bold');
  doc.text('Item', 6, y);
  doc.text('Amount', 74, y, { align: 'right' });
  y += 4;
  doc.setFont(fontName, 'normal');

  for (const item of sale.items) {
    doc.text(`${item.productName}`, 6, y, { maxWidth: 44 });
    doc.text(`${item.quantity} x ${formatPdfCurrency(item.sellingPrice, currencySymbol)}`, 6, y + 3.8);
    doc.text(formatPdfCurrency(item.subtotal, currencySymbol), 74, y + 3.8, { align: 'right' });
    y += 9;
  }

  doc.line(6, y, 74, y);
  y += 5;

  doc.setFont(fontName, 'bold');
  doc.setFontSize(9.5);
  doc.text('TOTAL:', 6, y);
  doc.text(formatPdfCurrency(sale.totalAmount, currencySymbol), 74, y, { align: 'right' });
  y += 5.5;

  doc.setFont(fontName, 'normal');
  doc.setFontSize(8);
  doc.text('Amount Paid:', 6, y);
  doc.text(formatPdfCurrency(sale.amountPaid, currencySymbol), 74, y, { align: 'right' });
  y += 4.5;

  if (sale.balanceOwing > 0) {
    doc.setFont(fontName, 'bold');
    doc.text('Balance Owing:', 6, y);
    doc.text(formatPdfCurrency(sale.balanceOwing, currencySymbol), 74, y, { align: 'right' });
    y += 5;
  }

  y += 4;
  doc.setFont(fontName, 'normal');
  doc.setFontSize(7.5);
  doc.text('Thank you for your patronage!', 40, y, { align: 'center' });

  doc.save(`Receipt_${sale.receiptNumber}.pdf`);
}

export function downloadReportExcel(
  summary: ReportSummary,
  salesInPeriod: Sale[],
  expensesInPeriod: Expense[]
): void {
  const wb = XLSX.utils.book_new();

  const summarySheetData = [
    ['Shop Name', SHOP_NAME],
    ['Report Period', summary.periodLabel],
    ['Start Date', summary.startDate],
    ['End Date', summary.endDate],
    ['Generated At', formatDisplayDateTime(new Date().toISOString())],
    [],
    ['Metric', 'Amount (NGN)'],
    ['Total Sales', summary.totalSales],
    ['Gross Profit', summary.totalProfit],
    ['Total Expenses', summary.totalExpenses],
    ['Net Profit', summary.netProfit],
    ['Total Sales Count', summary.salesCount],
    ['Total Expenses Count', summary.expensesCount],
  ];
  const summaryWs = XLSX.utils.aoa_to_sheet(summarySheetData);
  summaryWs['!cols'] = [{ wch: 24 }, { wch: 36 }];
  XLSX.utils.book_append_sheet(wb, summaryWs, 'Summary');

  const breakdownRows = summary.rows.map((r) => ({
    Date: r.key,
    'Display Date': r.label,
    'Sales (₦)': r.sales,
    'Gross Profit (₦)': r.profit,
    'Expenses (₦)': r.expenses,
    'Net Profit (₦)': r.netProfit,
    'Sales Count': r.salesCount,
    'Expenses Count': r.expensesCount,
  }));
  const breakdownWs = XLSX.utils.json_to_sheet(
    breakdownRows.length > 0
      ? breakdownRows
      : [{ Date: '-', 'Display Date': 'No records in period', 'Sales (₦)': 0, 'Gross Profit (₦)': 0, 'Expenses (₦)': 0, 'Net Profit (₦)': 0 }]
  );
  XLSX.utils.book_append_sheet(wb, breakdownWs, 'Daily Breakdown');

  const salesRows = salesInPeriod.map((s) => ({
    Date: s.date,
    'Receipt #': s.receiptNumber,
    'Payment Method': s.paymentMethod,
    Customer: s.customerName || 'Walk-in',
    Items: s.items.map((i) => `${i.productName} (x${i.quantity})`).join('; '),
    'Total Amount (₦)': s.totalAmount,
    'Profit (₦)': s.totalProfit,
    'Amount Paid (₦)': s.amountPaid,
    'Balance Owing (₦)': s.balanceOwing,
  }));
  const salesWs = XLSX.utils.json_to_sheet(
    salesRows.length > 0
      ? salesRows
      : [{ Date: '-', 'Receipt #': 'No sales in period' }]
  );
  XLSX.utils.book_append_sheet(wb, salesWs, 'Sales');

  const expenseRows = expensesInPeriod.map((e) => ({
    Date: e.date,
    Title: e.title,
    Category: e.category,
    'Amount (₦)': e.amount,
  }));
  const expensesWs = XLSX.utils.json_to_sheet(
    expenseRows.length > 0
      ? expenseRows
      : [{ Date: '-', Title: 'No expenses in period' }]
  );
  XLSX.utils.book_append_sheet(wb, expensesWs, 'Expenses');

  const safeFilePeriod = summary.startDate === summary.endDate
    ? summary.startDate
    : `${summary.startDate}_to_${summary.endDate}`;
  XLSX.writeFile(wb, `MAC_ECHE_Report_${safeFilePeriod}.xlsx`);
}
