import React, { useState } from 'react';
import { Check, Copy, Download, Printer, X } from 'lucide-react';
import { Sale } from '../types/business';
import { formatDisplayDateTime, formatNaira, SHOP_NAME } from '../utils/format';
import { downloadReceiptPDF } from '../utils/exportReports';

interface ReceiptModalProps {
  sale: Sale | null;
  onClose: () => void;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({ sale, onClose }) => {
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);

  if (!sale) return null;

  const handleCopyText = async () => {
    const lines = [
      `*${SHOP_NAME}*`,
      `Receipt: ${sale.receiptNumber}`,
      `Date: ${formatDisplayDateTime(sale.createdAt)}`,
      sale.customerName ? `Customer: ${sale.customerName}` : null,
      `Payment: ${sale.paymentMethod}`,
      '----------------------------',
      ...sale.items.map(
        (item) =>
          `${item.productName} (${item.quantity} x ${formatNaira(item.sellingPrice)}) = ${formatNaira(item.subtotal)}`
      ),
      '----------------------------',
      `TOTAL: ${formatNaira(sale.totalAmount)}`,
      `Amount Paid: ${formatNaira(sale.amountPaid)}`,
      sale.balanceOwing > 0 ? `Balance Owing: ${formatNaira(sale.balanceOwing)}` : null,
      'Thank you for your patronage!',
    ]
      .filter(Boolean)
      .join('\n');

    try {
      await navigator.clipboard.writeText(lines);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked
    }
  };

  const handleDownloadPdf = async () => {
    setDownloading(true);
    try {
      await downloadReceiptPDF(sale);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Sales Receipt"
    >
      <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl shadow-xl overflow-hidden max-h-[92vh] flex flex-col">
        <div className="px-5 py-4 bg-[#0B1F3A] text-white flex items-center justify-between no-print">
          <div>
            <h3 className="font-display font-bold text-base">Sales Receipt</h3>
            <p className="text-xs text-slate-300 font-mono">{sale.receiptNumber}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close receipt"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-slate-200 hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-5 flex-1">
          <div
            id="printable-receipt"
            className="border border-slate-200 rounded-xl p-5 bg-white text-slate-900"
          >
            <div className="text-center border-b border-dashed border-slate-300 pb-4">
              <h4 className="font-display font-bold text-base text-[#0B1F3A] tracking-tight">
                {SHOP_NAME}
              </h4>
              <p className="text-xs text-slate-500 mt-1">Official Sales Receipt</p>
            </div>

            <div className="py-3 border-b border-dashed border-slate-300 text-xs space-y-1.5">
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Receipt No:</span>
                <span className="font-mono font-semibold text-slate-900">
                  {sale.receiptNumber}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Date &amp; Time:</span>
                <span className="text-slate-900 text-right">
                  {formatDisplayDateTime(sale.createdAt)}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Payment Method:</span>
                <span className="font-semibold text-slate-900">{sale.paymentMethod}</span>
              </div>
              {sale.customerName && (
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Customer:</span>
                  <span className="font-semibold text-slate-900">{sale.customerName}</span>
                </div>
              )}
            </div>

            <div className="py-3 border-b border-dashed border-slate-300">
              <div className="flex justify-between text-[11px] font-semibold text-slate-500 uppercase tracking-wider pb-2">
                <span>Item</span>
                <span>Total</span>
              </div>
              <div className="space-y-2.5">
                {sale.items.map((item, idx) => (
                  <div key={`${item.productId}-${idx}`} className="flex justify-between gap-3 text-sm">
                    <div className="min-w-0">
                      <p className="font-medium text-slate-900 truncate">{item.productName}</p>
                      <p className="text-xs text-slate-500 tabular-nums">
                        {item.quantity} × {formatNaira(item.sellingPrice)}
                      </p>
                    </div>
                    <p className="font-semibold text-slate-900 tabular-nums shrink-0">
                      {formatNaira(item.subtotal)}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-3 space-y-1.5 text-sm">
              <div className="flex justify-between items-center font-display font-bold text-base text-[#0B1F3A]">
                <span>TOTAL</span>
                <span className="tabular-nums">{formatNaira(sale.totalAmount, true)}</span>
              </div>
              <div className="flex justify-between text-xs text-slate-600">
                <span>Amount Paid</span>
                <span className="tabular-nums font-medium">{formatNaira(sale.amountPaid, true)}</span>
              </div>
              {sale.balanceOwing > 0 && (
                <div className="flex justify-between text-xs font-semibold text-red-700 pt-1">
                  <span>Balance Owing</span>
                  <span className="tabular-nums">{formatNaira(sale.balanceOwing, true)}</span>
                </div>
              )}
            </div>

            <p className="text-center text-xs text-slate-500 mt-5 pt-3 border-t border-slate-100">
              Thank you for doing business with us.
            </p>
          </div>
        </div>

        <div className="p-4 border-t border-slate-200 bg-slate-50 grid grid-cols-3 gap-2.5 no-print">
          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={downloading}
            className="min-h-[48px] px-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-xs sm:text-sm flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-60"
          >
            <Download className="w-4 h-4 shrink-0" />
            <span>{downloading ? 'Saving...' : 'PDF'}</span>
          </button>
          <button
            type="button"
            onClick={handleCopyText}
            className="min-h-[48px] px-3 rounded-xl bg-[#0B1F3A] hover:bg-[#132f57] text-white font-semibold text-xs sm:text-sm flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4 shrink-0" /> : <Copy className="w-4 h-4 shrink-0" />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="min-h-[48px] px-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 font-semibold text-xs sm:text-sm flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Printer className="w-4 h-4 shrink-0" />
            <span>Print</span>
          </button>
        </div>
      </div>
    </div>
  );
};
