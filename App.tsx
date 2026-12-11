import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  Home,
  LogOut,
  Package,
  ShoppingCart,
  Store,
  Users,
  Wallet,
} from 'lucide-react';
import {
  Customer,
  DebtPayment,
  Expense,
  Product,
  Sale,
  TabId,
} from './types/business';
import { SHOP_NAME } from './utils/format';
import { loadAuthSession, saveAuthSession, storage } from './utils/storage';
import { LoginScreen } from './components/LoginScreen';
import { DashboardView } from './components/DashboardView';
import { StockView } from './components/StockView';
import { SalesView } from './components/SalesView';
import { DebtorsView } from './components/DebtorsView';
import { ExpensesView } from './components/ExpensesView';
import { ReportsView } from './components/ReportsView';
import { ReceiptModal } from './components/ReceiptModal';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';

const BOTTOM_NAV_ITEMS: { id: TabId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'stock', label: 'Stock', icon: Package },
  { id: 'sales', label: 'Sales', icon: ShoppingCart },
  { id: 'debtors', label: 'Debtors', icon: Users },
  { id: 'reports', label: 'Reports', icon: BarChart3 },
];

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => loadAuthSession());
  const [activeTab, setActiveTab] = useState<TabId>('home');

  const [products, setProducts] = useState<Product[]>(() => storage.getProducts());
  const [sales, setSales] = useState<Sale[]>(() => storage.getSales());
  const [customers, setCustomers] = useState<Customer[]>(() => storage.getCustomers());
  const [debtPayments, setDebtPayments] = useState<DebtPayment[]>(() =>
    storage.getDebtPayments()
  );
  const [expenses, setExpenses] = useState<Expense[]>(() => storage.getExpenses());

  const [receiptSale, setReceiptSale] = useState<Sale | null>(null);
  const [restockTarget, setRestockTarget] = useState<Product | null>(null);

  // Sync to localStorage whenever state updates
  useEffect(() => {
    storage.saveProducts(products);
  }, [products]);

  useEffect(() => {
    storage.saveSales(sales);
  }, [sales]);

  useEffect(() => {
    storage.saveCustomers(customers);
  }, [customers]);

  useEffect(() => {
    storage.saveDebtPayments(debtPayments);
  }, [debtPayments]);

  useEffect(() => {
    storage.saveExpenses(expenses);
  }, [expenses]);

  const handleLoginSuccess = () => {
    saveAuthSession(true);
    setIsAuthenticated(true);
  };

  const handleLogout = () => {
    saveAuthSession(false);
    setIsAuthenticated(false);
    setActiveTab('home');
  };

  // Product Handlers
  const handleAddProduct = (product: Product) => {
    setProducts((prev) => [product, ...prev]);
  };

  const handleUpdateProduct = (updated: Product) => {
    setProducts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
  };

  const handleDeleteProduct = (productId: string) => {
    setProducts((prev) => prev.filter((p) => p.id !== productId));
  };

  const handleRestockProduct = (
    productId: string,
    addQty: number,
    newCost?: number,
    newSelling?: number
  ) => {
    setProducts((prev) =>
      prev.map((p) => {
        if (p.id !== productId) return p;
        return {
          ...p,
          quantity: p.quantity + addQty,
          costPrice: newCost !== undefined ? newCost : p.costPrice,
          sellingPrice: newSelling !== undefined ? newSelling : p.sellingPrice,
          updatedAt: new Date().toISOString(),
        };
      })
    );
  };

  // Sales Handlers (auto reduce stock & open receipt)
  const handleCompleteSale = (sale: Sale) => {
    setProducts((prev) =>
      prev.map((p) => {
        const soldItem = sale.items.find((i) => i.productId === p.id);
        if (!soldItem) return p;
        return {
          ...p,
          quantity: Math.max(0, p.quantity - soldItem.quantity),
          updatedAt: new Date().toISOString(),
        };
      })
    );
    setSales((prev) => [sale, ...prev]);
    setReceiptSale(sale);
  };

  // Customer & Debtor Handlers
  const handleAddCustomer = (customer: Customer) => {
    setCustomers((prev) => [customer, ...prev]);
  };

  const handleRecordDebtPayment = (payment: DebtPayment) => {
    setDebtPayments((prev) => [payment, ...prev]);
  };

  // Expense Handlers
  const handleAddExpense = (expense: Expense) => {
    setExpenses((prev) => [expense, ...prev]);
  };

  const handleUpdateExpense = (updated: Expense) => {
    setExpenses((prev) => prev.map((e) => (e.id === updated.id ? updated : e)));
  };

  const handleDeleteExpense = (expenseId: string) => {
    setExpenses((prev) => prev.filter((e) => e.id !== expenseId));
  };

  const handleQuickRestockFromHome = (product: Product) => {
    setRestockTarget(product);
    setActiveTab('stock');
  };

  if (!isAuthenticated) {
    return <LoginScreen onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col lg:flex-row">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-[#0B1F3A] text-white border-r border-slate-800 z-30">
        <div className="px-5 py-5 border-b border-white/10 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-600 flex items-center justify-center shrink-0">
            <Store className="w-5 h-5 text-white" />
          </div>
          <div className="min-w-0">
            <p className="font-display font-bold text-sm leading-tight truncate">
              MAC ECHE BEST
            </p>
            <p className="text-[11px] text-slate-300 truncate">GLOBAL VENTURES</p>
          </div>
        </div>

        <nav aria-label="Primary Navigation" className="flex-1 p-3 space-y-1">
          {BOTTOM_NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`w-full min-h-[46px] px-3.5 rounded-xl flex items-center gap-3 text-sm font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-emerald-700 text-white'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" />
                <span>{label}</span>
              </button>
            );
          })}

          <div className="pt-2 mt-2 border-t border-white/10">
            <button
              type="button"
              onClick={() => setActiveTab('expenses')}
              className={`w-full min-h-[46px] px-3.5 rounded-xl flex items-center gap-3 text-sm font-semibold transition-colors cursor-pointer ${
                activeTab === 'expenses'
                  ? 'bg-emerald-700 text-white'
                  : 'text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Wallet className="w-5 h-5 shrink-0" />
              <span>Expenses</span>
            </button>
          </div>
        </nav>

        <div className="p-3 border-t border-white/10 space-y-2">
          <PWAInstallButton variant="sidebar" />
          <button
            type="button"
            onClick={handleLogout}
            className="w-full min-h-[44px] px-3.5 rounded-xl flex items-center gap-3 text-sm font-medium text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Compact Sticky Top Bar */}
      <header className="lg:hidden sticky top-0 z-30 h-12 bg-[#0B1F3A] text-white px-4 flex items-center justify-between border-b border-white/10">
        <button
          type="button"
          onClick={() => setActiveTab('home')}
          className="flex items-center gap-2 min-w-0 cursor-pointer"
        >
          <span className="w-7 h-7 rounded-lg bg-emerald-600 flex items-center justify-center shrink-0">
            <Store className="w-4 h-4 text-white" />
          </span>
          <span className="font-display font-bold text-xs sm:text-sm tracking-tight truncate">
            {SHOP_NAME}
          </span>
        </button>

        <div className="flex items-center gap-1 shrink-0">
          <PWAInstallButton variant="header" />
          <button
            type="button"
            onClick={() => setActiveTab('expenses')}
            aria-label="Expenses"
            className={`min-h-[40px] px-2.5 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap ${
              activeTab === 'expenses'
                ? 'bg-emerald-700 text-white'
                : 'text-slate-200 hover:bg-white/10'
            }`}
          >
            <Wallet className="w-4 h-4 shrink-0" />
            <span>Expenses</span>
          </button>
          <button
            type="button"
            onClick={handleLogout}
            aria-label="Sign out"
            className="min-w-[40px] min-h-[40px] rounded-lg flex items-center justify-center text-slate-200 hover:bg-white/10 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 lg:pl-64 pb-24 lg:pb-10">
        <div className="max-w-6xl mx-auto px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
          {activeTab === 'home' && (
            <DashboardView
              products={products}
              sales={sales}
              customers={customers}
              debtPayments={debtPayments}
              expenses={expenses}
              onNavigate={setActiveTab}
              onOpenReceipt={setReceiptSale}
              onQuickRestock={handleQuickRestockFromHome}
            />
          )}

          {activeTab === 'stock' && (
            <StockView
              products={products}
              onAddProduct={handleAddProduct}
              onUpdateProduct={handleUpdateProduct}
              onDeleteProduct={handleDeleteProduct}
              onRestockProduct={handleRestockProduct}
              restockTarget={restockTarget}
              onClearRestockTarget={() => setRestockTarget(null)}
            />
          )}

          {activeTab === 'sales' && (
            <SalesView
              products={products}
              sales={sales}
              customers={customers}
              onCompleteSale={handleCompleteSale}
              onQuickAddCustomer={handleAddCustomer}
              onOpenReceipt={setReceiptSale}
              onNavigate={setActiveTab}
            />
          )}

          {activeTab === 'debtors' && (
            <DebtorsView
              customers={customers}
              sales={sales}
              debtPayments={debtPayments}
              onAddCustomer={handleAddCustomer}
              onRecordPayment={handleRecordDebtPayment}
            />
          )}

          {activeTab === 'expenses' && (
            <ExpensesView
              expenses={expenses}
              onAddExpense={handleAddExpense}
              onUpdateExpense={handleUpdateExpense}
              onDeleteExpense={handleDeleteExpense}
            />
          )}

          {activeTab === 'reports' && (
            <ReportsView
              sales={sales}
              expenses={expenses}
              onNavigate={setActiveTab}
            />
          )}
        </div>
      </main>

      {/* Mobile Fixed Bottom Menu: Home, Stock, Sales, Debtors, Reports */}
      <nav
        aria-label="Mobile Navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe"
      >
        <div className="grid grid-cols-5 h-[60px]">
          {BOTTOM_NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`flex flex-col items-center justify-center min-h-[44px] transition-colors cursor-pointer ${
                  active ? 'text-emerald-700' : 'text-slate-500 hover:text-[#0B1F3A]'
                }`}
              >
                <Icon className="w-[22px] h-[22px]" />
                <span className="text-[11px] font-semibold tracking-tight mt-0.5 whitespace-nowrap">
                  {label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Receipt Modal */}
      <ReceiptModal sale={receiptSale} onClose={() => setReceiptSale(null)} />
      <OfflineIndicator />
    </div>
  );
}
