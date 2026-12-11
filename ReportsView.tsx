import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  FileSpreadsheet,
  FileText,
  Wallet,
} from 'lucide-react';
import { Expense, Sale, TabId } from '../types/business';
import { buildReportSummary, ReportMode } from '../utils/calculations';
import { downloadReportExcel, downloadReportPDF } from '../utils/exportReports';
import {
  formatNaira,
  getLocalMonthISO,
  getLocalTodayISO,
} from '../utils/format';

interface ReportsViewProps {
  sales: Sale[];
  expenses: Expense[];
  onNavigate: (tab: TabId) => void;
}

export const ReportsView: React.FC<ReportsViewProps> = ({
  sales,
  expenses,
  onNavigate,
}) => {
  const today = getLocalTodayISO();
  const [mode, setMode] = useState<ReportMode>('daily');
  const [dailyDate, setDailyDate] = useState(today);
  const [monthISO, setMonthISO] = useState(getLocalMonthISO());
  const [customStart, setCustomStart] = useState(today);
  const [customEnd, setCustomEnd] = useState(today);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const summary = useMemo(
    () =>
      buildReportSummary(
        mode,
        { dailyDate, monthISO, customStart, customEnd },
        sales,
        expenses
      ),
    [mode, dailyDate, monthISO, customStart, customEnd, sales, expenses]
  );

  const salesInPeriod = useMemo(
    () =>
      sales
        .filter((s) => s.date >= summary.startDate && s.date <= summary.endDate)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    [sales, summary.startDate, summary.endDate]
  );

  const expensesInPeriod = useMemo(
    () =>
      expenses
        .filter((e) => e.date >= summary.startDate && e.date <= summary.endDate)
        .sort((a, b) => a.date.localeCompare(b.date)),
    [expenses, summary.startDate, summary.endDate]
  );

  const handleDownloadPdf = async () => {
    setDownloadingPdf(true);
    try {
      await downloadReportPDF(summary, salesInPeriod, expensesInPeriod);
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleDownloadExcel = () => {
    downloadReportExcel(summary, salesInPeriod, expensesInPeriod);
  };

  // Chart Data: for Daily mode or 1-row ranges, plot the 4 key metrics; for multi-day ranges, plot daily comparison bars
  const chartData = useMemo(() => {
    if (summary.rows.length <= 1) {
      return [
        { label: 'Sales', value: summary.totalSales, color: '#0B1F3A' },
        { label: 'Gross Profit', value: summary.totalProfit, color: '#0E7490' },
        { label: 'Expenses', value: summary.totalExpenses, color: '#D97706' },
        {
          label: 'Net Profit',
          value: Math.max(0, summary.netProfit),
          rawValue: summary.netProfit,
          color: summary.netProfit >= 0 ? '#15803D' : '#DC2626',
        },
      ];
    }
    return null;
  }, [summary]);

  const maxSeriesVal = useMemo(() => {
    if (chartData) {
      return Math.max(1, ...chartData.map((d) => Math.abs(d.value)));
    }
    return Math.max(
      1,
      ...summary.rows.flatMap((r) => [r.sales, r.expenses, Math.max(0, r.netProfit)])
    );
  }, [chartData, summary.rows]);

  return (
    <div className="space-y-5">
      {/* Header & Download Actions */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Period: {summary.periodLabel}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1F3A] tracking-tight mt-0.5">
            Financial Reports
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('expenses')}
            className="min-h-[48px] px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-[#0B1F3A] font-semibold text-sm flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <Wallet className="w-4 h-4 shrink-0" />
            <span>Manage Expenses</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={downloadingPdf}
            className="min-h-[48px] px-4 rounded-xl bg-[#0B1F3A] hover:bg-[#132f57] text-white font-semibold text-sm flex items-center gap-2 cursor-pointer whitespace-nowrap disabled:opacity-60"
          >
            <FileText className="w-4 h-4 shrink-0" />
            <span>{downloadingPdf ? 'Preparing PDF...' : 'Download PDF'}</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadExcel}
            className="min-h-[48px] px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-sm flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <FileSpreadsheet className="w-4 h-4 shrink-0" />
            <span>Download Excel</span>
          </button>
        </div>
      </div>

      {/* Period Mode & Date Pickers */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-4">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
          {[
            { id: 'daily', label: 'Daily Report' },
            { id: 'monthly', label: 'Monthly Report' },
            { id: 'custom', label: 'Custom Dates' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setMode(tab.id as ReportMode);
                setHoveredIdx(null);
              }}
              className={`flex-1 min-h-[42px] px-3 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                mode === tab.id
                  ? 'bg-[#0B1F3A] text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {mode === 'daily' && (
          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <label
              htmlFor="report-daily-date"
              className="text-sm font-semibold text-slate-700 shrink-0"
            >
              Select Date:
            </label>
            <input
              id="report-daily-date"
              type="date"
              value={dailyDate}
              onChange={(e) => setDailyDate(e.target.value)}
              className="h-12 px-4 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>
        )}

        {mode === 'monthly' && (
          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <label
              htmlFor="report-month"
              className="text-sm font-semibold text-slate-700 shrink-0"
            >
              Select Month:
            </label>
            <input
              id="report-month"
              type="month"
              value={monthISO}
              onChange={(e) => setMonthISO(e.target.value)}
              className="h-12 px-4 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>
        )}

        {mode === 'custom' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="report-start"
                className="block text-xs font-semibold text-slate-600 mb-1"
              >
                Start Date
              </label>
              <input
                id="report-start"
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="w-full h-12 px-4 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
            <div>
              <label
                htmlFor="report-end"
                className="block text-xs font-semibold text-slate-600 mb-1"
              >
                End Date
              </label>
              <input
                id="report-end"
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="w-full h-12 px-4 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
          </div>
        )}
      </div>

      {/* 4 Financial Metrics */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-[#0B1F3A] text-white rounded-2xl p-4 sm:p-5">
          <p className="text-xs text-slate-300">Sales</p>
          <p className="font-display text-xl sm:text-2xl font-bold tabular-nums mt-1.5">
            {formatNaira(summary.totalSales)}
          </p>
          <p className="text-xs text-slate-300 mt-1 tabular-nums">
            {summary.salesCount} {summary.salesCount === 1 ? 'transaction' : 'transactions'}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5">
          <p className="text-xs text-slate-500">Profit (Gross)</p>
          <p className="font-display text-xl sm:text-2xl font-bold text-[#0B1F3A] tabular-nums mt-1.5">
            {formatNaira(summary.totalProfit)}
          </p>
          <p className="text-xs text-slate-500 mt-1">Sales minus cost of goods</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5">
          <p className="text-xs text-slate-500">Expenses</p>
          <p className="font-display text-xl sm:text-2xl font-bold text-amber-700 tabular-nums mt-1.5">
            {formatNaira(summary.totalExpenses)}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {summary.expensesCount} {summary.expensesCount === 1 ? 'entry' : 'entries'}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5">
          <p className="text-xs text-slate-500">Net Profit</p>
          <p
            className={`font-display text-xl sm:text-2xl font-bold tabular-nums mt-1.5 ${
              summary.netProfit >= 0 ? 'text-emerald-700' : 'text-red-700'
            }`}
          >
            {formatNaira(summary.netProfit)}
          </p>
          <p className="text-xs text-slate-500 mt-1">Profit minus expenses</p>
        </div>
      </div>

      {/* Chart Section */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-[#0B1F3A]" />
            <h2 className="font-display font-bold text-base text-[#0B1F3A]">
              Performance Chart
            </h2>
          </div>

          {!chartData && summary.rows.length > 1 && (
            <div className="flex items-center gap-4 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#0B1F3A]" />
                Sales
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-amber-600" />
                Expenses
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-emerald-700" />
                Net Profit
              </span>
            </div>
          )}
        </div>

        {summary.salesCount === 0 && summary.expensesCount === 0 ? (
          <div className="py-12 text-center border-t border-slate-100">
            <p className="text-sm text-slate-500">
              No sales or expenses recorded for {summary.periodLabel}.
            </p>
          </div>
        ) : chartData ? (
          /* Single-Period Summary Bar Chart */
          <div className="space-y-4 pt-2 border-t border-slate-100">
            <div className="grid grid-cols-4 gap-3 sm:gap-6 items-end h-52 pt-6 px-2">
              {chartData.map((bar) => {
                const heightPct = Math.max(4, Math.round((Math.abs(bar.value) / maxSeriesVal) * 100));
                const displayVal = 'rawValue' in bar && bar.rawValue !== undefined ? bar.rawValue : bar.value;
                return (
                  <div key={bar.label} className="h-full flex flex-col items-center justify-end gap-2">
                    <span className="text-[11px] sm:text-xs font-semibold text-slate-700 tabular-nums text-center">
                      {formatNaira(displayVal)}
                    </span>
                    <div className="w-full max-w-[68px] flex-1 flex items-end">
                      <div
                        className="w-full rounded-t-xl transition-all duration-300"
                        style={{
                          height: `${heightPct}%`,
                          backgroundColor: bar.color,
                        }}
                      />
                    </div>
                    <span className="text-xs font-medium text-slate-600 text-center whitespace-nowrap">
                      {bar.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          /* Multi-Day Grouped Comparison Chart */
          <div className="pt-2 border-t border-slate-100">
            {hoveredIdx !== null && summary.rows[hoveredIdx] && (
              <div className="mb-3 rounded-xl bg-slate-50 border border-slate-200 px-3.5 py-2 text-xs flex flex-wrap items-center gap-x-4 gap-y-1">
                <span className="font-bold text-[#0B1F3A]">
                  {summary.rows[hoveredIdx].label}
                </span>
                <span className="tabular-nums text-slate-700">
                  Sales: <strong>{formatNaira(summary.rows[hoveredIdx].sales)}</strong>
                </span>
                <span className="tabular-nums text-amber-700">
                  Expenses: <strong>{formatNaira(summary.rows[hoveredIdx].expenses)}</strong>
                </span>
                <span className="tabular-nums text-emerald-700">
                  Net Profit: <strong>{formatNaira(summary.rows[hoveredIdx].netProfit)}</strong>
                </span>
              </div>
            )}

            <div className="overflow-x-auto pb-2">
              <div
                className="flex items-end gap-3 h-56 pt-4 px-2"
                style={{ minWidth: `${Math.max(100, summary.rows.length * 64)}px` }}
              >
                {summary.rows.map((row, idx) => {
                  const salesH = Math.max(3, Math.round((row.sales / maxSeriesVal) * 100));
                  const expH = Math.max(3, Math.round((row.expenses / maxSeriesVal) * 100));
                  const netH = Math.max(
                    3,
                    Math.round((Math.max(0, row.netProfit) / maxSeriesVal) * 100)
                  );
                  return (
                    <button
                      key={row.key}
                      type="button"
                      onClick={() => setHoveredIdx(idx)}
                      onMouseEnter={() => setHoveredIdx(idx)}
                      className={`flex-1 min-w-[52px] h-full flex flex-col items-center justify-end gap-1.5 rounded-xl p-1 transition-colors cursor-pointer ${
                        hoveredIdx === idx ? 'bg-slate-100' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="w-full flex-1 flex items-end justify-center gap-1">
                        <div
                          className="w-3 rounded-t bg-[#0B1F3A]"
                          style={{ height: row.sales > 0 ? `${salesH}%` : '2px' }}
                          title={`Sales: ${formatNaira(row.sales)}`}
                        />
                        <div
                          className="w-3 rounded-t bg-amber-600"
                          style={{ height: row.expenses > 0 ? `${expH}%` : '2px' }}
                          title={`Expenses: ${formatNaira(row.expenses)}`}
                        />
                        <div
                          className="w-3 rounded-t bg-emerald-700"
                          style={{ height: row.netProfit > 0 ? `${netH}%` : '2px' }}
                          title={`Net Profit: ${formatNaira(row.netProfit)}`}
                        />
                      </div>
                      <span className="text-[11px] font-medium text-slate-600 whitespace-nowrap">
                        {row.key.slice(5)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Breakdown Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="font-display font-bold text-base text-[#0B1F3A]">
            Breakdown Table
          </h2>
          <span className="text-xs text-slate-500 tabular-nums">
            {summary.rows.length} {summary.rows.length === 1 ? 'day' : 'days'}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[560px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4 text-right">Sales</th>
                <th className="py-3 px-4 text-right">Profit</th>
                <th className="py-3 px-4 text-right">Expenses</th>
                <th className="py-3 px-4 text-right">Net Profit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {summary.rows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 px-4 text-center text-slate-500">
                    No transactions recorded in this date range.
                  </td>
                </tr>
              ) : (
                summary.rows.map((row) => (
                  <tr key={row.key} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-medium text-slate-900 whitespace-nowrap">
                      {row.label}
                    </td>
                    <td className="py-3 px-4 text-right font-semibold text-[#0B1F3A] tabular-nums whitespace-nowrap">
                      {formatNaira(row.sales)}
                    </td>
                    <td className="py-3 px-4 text-right text-slate-700 tabular-nums whitespace-nowrap">
                      {formatNaira(row.profit)}
                    </td>
                    <td className="py-3 px-4 text-right text-amber-700 tabular-nums whitespace-nowrap">
                      {formatNaira(row.expenses)}
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-bold tabular-nums whitespace-nowrap ${
                        row.netProfit >= 0 ? 'text-emerald-700' : 'text-red-700'
                      }`}
                    >
                      {formatNaira(row.netProfit)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            {summary.rows.length > 0 && (
              <tfoot>
                <tr className="bg-[#0B1F3A] text-white font-display font-bold text-sm">
                  <td className="py-3.5 px-4">Total</td>
                  <td className="py-3.5 px-4 text-right tabular-nums whitespace-nowrap">
                    {formatNaira(summary.totalSales)}
                  </td>
                  <td className="py-3.5 px-4 text-right tabular-nums whitespace-nowrap">
                    {formatNaira(summary.totalProfit)}
                  </td>
                  <td className="py-3.5 px-4 text-right tabular-nums whitespace-nowrap">
                    {formatNaira(summary.totalExpenses)}
                  </td>
                  <td className="py-3.5 px-4 text-right text-emerald-300 tabular-nums whitespace-nowrap">
                    {formatNaira(summary.netProfit)}
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>
    </div>
  );
};
