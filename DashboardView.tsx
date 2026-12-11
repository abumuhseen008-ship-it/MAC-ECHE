import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  PackagePlus,
  Plus,
  Receipt,
  ShoppingCart,
  Users,
  Wallet,
} from 'lucide-react';
import { Customer, DebtPayment, Expense, Product, Sale, TabId } from '../types/business';
import { computeDashboardStats } from '../utils/calculations';
import { formatDisplayDate, formatDisplayDateTime, formatNaira } from '../utils/format';
import { PWAInstallButton } from './PWAInstallButton';

interface DashboardViewProps {
  products: Product[];
  sales: Sale[];
  customers: Customer[];
  debtPayments: DebtPayment[];
  expenses: Expense[];
  onNavigate: (tab: TabId) => void;
  onOpenReceipt: (sale: Sale) => void;
  onQuickRestock: (product: Product) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  products,
  sales,
  customers,
  debtPayments,
  expenses,
  onNavigate,
  onOpenReceipt,
  onQuickRestock,
}) => {
  const stats = computeDashboardStats(products, sales, customers, debtPayments, expenses);
  const recentSales = [...sales]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Header Welcome */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-slate-500">
            {formatDisplayDate(stats.today)} · Store Overview
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1F3A] tracking-tight mt-0.5">
            Business Dashboard
          </h1>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('sales')}
          className="min-h-[48px] px-5 rounded-xl bg-emerald-700 hover:bg-emerald-800 active:scale-[0.99] text-white font-display font-semibold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="w-5 h-5 shrink-0" />
          <span>Record New Sale</span>
        </button>
      </div>

      <PWAInstallButton variant="banner" />

      {/* 4 Primary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('sales')}
          className="text-left bg-[#0B1F3A] text-white rounded-2xl p-5 flex flex-col justify-between min-h-[132px] hover:bg-[#10294b] transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-300">Today&apos;s Sales</span>
            <ShoppingCart className="w-5 h-5 text-emerald-400" />
          </div>
          <div className="mt-4">
            <p className="font-display text-2xl sm:text-3xl font-bold tabular-nums tracking-tight">
              {formatNaira(stats.todaysSalesTotal)}
            </p>
            <p className="text-xs text-slate-300 mt-1 tabular-nums">
              {stats.todaysSalesCount} {stats.todaysSalesCount === 1 ? 'sale' : 'sales'} today
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('reports')}
          className="text-left bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between min-h-[132px] hover:border-emerald-600 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-600">Today&apos;s Profit</span>
            <Receipt className="w-5 h-5 text-emerald-700" />
          </div>
          <div className="mt-4">
            <p className="font-display text-2xl sm:text-3xl font-bold text-emerald-700 tabular-nums tracking-tight">
              {formatNaira(stats.todaysProfitTotal)}
            </p>
            <p className="text-xs text-slate-500 mt-1 tabular-nums">
              Expenses today: {formatNaira(stats.todaysExpenses)}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('stock')}
          className="text-left bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between min-h-[132px] hover:border-[#0B1F3A] transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-600">Total Stock Value</span>
            <PackagePlus className="w-5 h-5 text-[#0B1F3A]" />
          </div>
          <div className="mt-4">
            <p className="font-display text-2xl sm:text-3xl font-bold text-[#0B1F3A] tabular-nums tracking-tight">
              {formatNaira(stats.totalStockCostValue)}
            </p>
            <p className="text-xs text-slate-500 mt-1 tabular-nums">
              {stats.totalProductsCount} {stats.totalProductsCount === 1 ? 'product' : 'products'} · Retail {formatNaira(stats.totalStockRetailValue)}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('debtors')}
          className="text-left bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between min-h-[132px] hover:border-[#0B1F3A] transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-600">Debtors</span>
            <Users className="w-5 h-5 text-[#0B1F3A]" />
          </div>
          <div className="mt-4">
            <p
              className={`font-display text-2xl sm:text-3xl font-bold tabular-nums tracking-tight ${
                stats.totalDebtorsAmount > 0 ? 'text-amber-700' : 'text-[#0B1F3A]'
              }`}
            >
              {formatNaira(stats.totalDebtorsAmount)}
            </p>
            <p className="text-xs text-slate-500 mt-1 tabular-nums">
              {stats.debtorsCount} {stats.debtorsCount === 1 ? 'customer owing' : 'customers owing'}
            </p>
          </div>
        </button>
      </div>

      {/* Big Thumb-Friendly Quick Actions */}
      <section aria-label="Quick actions">
        <h2 className="font-display text-base font-bold text-[#0B1F3A] mb-3">
          Quick Actions
        </h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <button
            type="button"
            onClick={() => onNavigate('sales')}
            className="min-h-[56px] px-4 py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <ShoppingCart className="w-5 h-5 shrink-0" />
            <span>New Sale</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('stock')}
            className="min-h-[56px] px-4 py-3 rounded-xl bg-[#0B1F3A] hover:bg-[#132f57] text-white font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <PackagePlus className="w-5 h-5 shrink-0" />
            <span>Manage Stock</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('expenses')}
            className="min-h-[56px] px-4 py-3 rounded-xl bg-white border border-slate-300 hover:bg-slate-100 text-[#0B1F3A] font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <Wallet className="w-5 h-5 shrink-0" />
            <span>Add Expense</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('debtors')}
            className="min-h-[56px] px-4 py-3 rounded-xl bg-white border border-slate-300 hover:bg-slate-100 text-[#0B1F3A] font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <Users className="w-5 h-5 shrink-0" />
            <span>Record Payment</span>
          </button>
        </div>
      </section>

      {/* Two-Column Activity & Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Expenses Snapshot + Low Stock Alerts */}
        <div className="space-y-6">
          {/* Expenses Overview */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-base font-bold text-[#0B1F3A]">
                Expenses Summary
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('expenses')}
                className="min-h-[44px] px-3 text-sm font-semibold text-emerald-700 hover:text-emerald-800 flex items-center gap-1 cursor-pointer"
              >
                <span>Manage</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-4 pt-2 border-t border-slate-100">
              <div>
                <p className="text-xs text-slate-500">Today&apos;s Expenses</p>
                <p className="font-display text-xl font-bold text-[#0B1F3A] tabular-nums mt-1">
                  {formatNaira(stats.todaysExpenses)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">This Month</p>
                <p className="font-display text-xl font-bold text-[#0B1F3A] tabular-nums mt-1">
                  {formatNaira(stats.monthlyExpenses)}
                </p>
              </div>
            </div>
          </div>

          {/* Low Stock Alerts */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <AlertTriangle
                  className={`w-5 h-5 ${
                    stats.lowStockProducts.length > 0 ? 'text-amber-600' : 'text-slate-400'
                  }`}
                />
                <h2 className="font-display text-base font-bold text-[#0B1F3A]">
                  Low Stock Alerts
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('stock')}
                className="min-h-[44px] px-3 text-sm font-semibold text-emerald-700 hover:text-emerald-800 flex items-center gap-1 cursor-pointer"
              >
                <span>View Stock</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            {stats.lowStockProducts.length === 0 ? (
              <p className="text-sm text-slate-500 py-4 border-t border-slate-100">
                {products.length === 0
                  ? 'No products added yet. Add inventory items in Stock.'
                  : 'All products are well stocked above their alert level.'}
              </p>
            ) : (
              <div className="divide-y divide-slate-100 border-t border-slate-100">
                {stats.lowStockProducts.slice(0, 5).map((item) => (
                  <div
                    key={item.id}
                    className="py-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-sm text-slate-900 truncate">
                        {item.name}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                        {item.category} ·{' '}
                        <span
                          className={
                            item.quantity === 0
                              ? 'text-red-700 font-semibold'
                              : 'text-amber-700 font-semibold'
                          }
                        >
                          {item.quantity === 0
                            ? 'Out of Stock (0 left)'
                            : `Low Stock (${item.quantity} left)`}
                        </span>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onQuickRestock(item)}
                      className="min-h-[44px] px-3.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Restock
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Recent Sales */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display text-base font-bold text-[#0B1F3A]">
              Recent Sales
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('sales')}
              className="min-h-[44px] px-3 text-sm font-semibold text-emerald-700 hover:text-emerald-800 flex items-center gap-1 cursor-pointer"
            >
              <span>All Sales</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {recentSales.length === 0 ? (
            <div className="py-10 text-center border-t border-slate-100">
              <p className="text-sm text-slate-500 mb-4">
                No sales recorded yet. Start selling to see daily revenue and receipts.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('sales')}
                className="min-h-[44px] px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold cursor-pointer"
              >
                Make First Sale
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 border-t border-slate-100">
              {recentSales.map((sale) => (
                <button
                  key={sale.id}
                  type="button"
                  onClick={() => onOpenReceipt(sale)}
                  className="w-full py-3.5 text-left flex items-center justify-between gap-3 hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-slate-900 truncate">
                      {sale.items.map((i) => `${i.productName} ×${i.quantity}`).join(', ')}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {sale.receiptNumber} · {sale.paymentMethod}
                      {sale.customerName ? ` · ${sale.customerName}` : ''} ·{' '}
                      {formatDisplayDateTime(sale.createdAt)}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-display font-bold text-sm text-[#0B1F3A] tabular-nums">
                      {formatNaira(sale.totalAmount)}
                    </p>
                    <p className="text-xs text-emerald-700 font-medium tabular-nums">
                      +{formatNaira(sale.totalProfit)}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
