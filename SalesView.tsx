import React, { useMemo, useState } from 'react';
import {
  Banknote,
  CreditCard,
  Landmark,
  Minus,
  Plus,
  Receipt,
  Search,
  ShoppingBag,
  Trash2,
  UserPlus,
} from 'lucide-react';
import {
  Customer,
  PaymentMethod,
  Product,
  Sale,
  SaleItem,
  TabId,
} from '../types/business';
import {
  formatDisplayDateTime,
  formatNaira,
  generateId,
  generateReceiptNumber,
  getLocalTodayISO,
} from '../utils/format';

interface SalesViewProps {
  products: Product[];
  sales: Sale[];
  customers: Customer[];
  onCompleteSale: (sale: Sale) => void;
  onQuickAddCustomer: (customer: Customer) => void;
  onOpenReceipt: (sale: Sale) => void;
  onNavigate: (tab: TabId) => void;
}

export const SalesView: React.FC<SalesViewProps> = ({
  products,
  sales,
  customers,
  onCompleteSale,
  onQuickAddCustomer,
  onOpenReceipt,
  onNavigate,
}) => {
  const [subTab, setSubTab] = useState<'new' | 'history'>('new');

  // Sale builder state
  const [cart, setCart] = useState<SaleItem[]>([]);
  const [selectedProductId, setSelectedProductId] = useState('');
  const [qtyInput, setQtyInput] = useState(1);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash');
  const [customerId, setCustomerId] = useState('');
  const [initialPaidInput, setInitialPaidInput] = useState('');
  const [saleDate, setSaleDate] = useState(getLocalTodayISO());
  const [error, setError] = useState('');

  // Quick add customer inline state
  const [showQuickCustomer, setShowQuickCustomer] = useState(false);
  const [newCustName, setNewCustName] = useState('');
  const [newCustPhone, setNewCustPhone] = useState('');

  // History filter
  const [historySearch, setHistorySearch] = useState('');

  const inStockProducts = useMemo(
    () =>
      products
        .filter((p) => p.quantity > 0)
        .sort((a, b) => a.name.localeCompare(b.name)),
    [products]
  );

  const selectedProduct = useMemo(
    () => products.find((p) => p.id === selectedProductId) || null,
    [products, selectedProductId]
  );

  const alreadyInCartQty = useMemo(() => {
    if (!selectedProduct) return 0;
    const found = cart.find((c) => c.productId === selectedProduct.id);
    return found ? found.quantity : 0;
  }, [cart, selectedProduct]);

  const maxAddableQty = selectedProduct
    ? Math.max(0, selectedProduct.quantity - alreadyInCartQty)
    : 0;

  // Preview items = cart + currently selected active item (if valid and not yet added)
  const effectiveItems: SaleItem[] = useMemo(() => {
    const items = [...cart];
    if (selectedProduct && qtyInput > 0 && maxAddableQty > 0) {
      const clampedQty = Math.min(qtyInput, maxAddableQty);
      const existingIndex = items.findIndex((i) => i.productId === selectedProduct.id);
      if (existingIndex >= 0) {
        const mergedQty = items[existingIndex].quantity + clampedQty;
        items[existingIndex] = {
          ...items[existingIndex],
          quantity: mergedQty,
          subtotal: selectedProduct.sellingPrice * mergedQty,
          profit: (selectedProduct.sellingPrice - selectedProduct.costPrice) * mergedQty,
        };
      } else {
        items.push({
          productId: selectedProduct.id,
          productName: selectedProduct.name,
          quantity: clampedQty,
          costPrice: selectedProduct.costPrice,
          sellingPrice: selectedProduct.sellingPrice,
          subtotal: selectedProduct.sellingPrice * clampedQty,
          profit: (selectedProduct.sellingPrice - selectedProduct.costPrice) * clampedQty,
        });
      }
    }
    return items;
  }, [cart, selectedProduct, qtyInput, maxAddableQty]);

  const grandTotal = useMemo(
    () => effectiveItems.reduce((sum, i) => sum + i.subtotal, 0),
    [effectiveItems]
  );

  const totalCost = useMemo(
    () => effectiveItems.reduce((sum, i) => sum + i.costPrice * i.quantity, 0),
    [effectiveItems]
  );

  const totalProfit = grandTotal - totalCost;

  const handleAddToCart = () => {
    setError('');
    if (!selectedProduct) {
      setError('Please select a product first.');
      return;
    }
    if (maxAddableQty <= 0) {
      setError(`No remaining stock for ${selectedProduct.name}.`);
      return;
    }
    const clampedQty = Math.max(1, Math.min(qtyInput, maxAddableQty));
    setCart((prev) => {
      const idx = prev.findIndex((i) => i.productId === selectedProduct.id);
      if (idx >= 0) {
        const next = [...prev];
        const newQty = next[idx].quantity + clampedQty;
        next[idx] = {
          ...next[idx],
          quantity: newQty,
          subtotal: selectedProduct.sellingPrice * newQty,
          profit: (selectedProduct.sellingPrice - selectedProduct.costPrice) * newQty,
        };
        return next;
      }
      return [
        ...prev,
        {
          productId: selectedProduct.id,
          productName: selectedProduct.name,
          quantity: clampedQty,
          costPrice: selectedProduct.costPrice,
          sellingPrice: selectedProduct.sellingPrice,
          subtotal: selectedProduct.sellingPrice * clampedQty,
          profit: (selectedProduct.sellingPrice - selectedProduct.costPrice) * clampedQty,
        },
      ];
    });
    setSelectedProductId('');
    setQtyInput(1);
  };

  const handleRemoveCartItem = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.productId !== productId));
  };

  const handleSaveQuickCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = newCustName.trim();
    const cleanPhone = newCustPhone.trim();
    if (!cleanName) return;

    const created: Customer = {
      id: generateId('cust'),
      name: cleanName,
      phone: cleanPhone,
      createdAt: new Date().toISOString(),
    };
    onQuickAddCustomer(created);
    setCustomerId(created.id);
    setNewCustName('');
    setNewCustPhone('');
    setShowQuickCustomer(false);
    setError('');
  };

  const handleCheckout = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (effectiveItems.length === 0) {
      setError('Select a product and quantity to record a sale.');
      return;
    }

    // Validate stock availability for every item
    for (const item of effectiveItems) {
      const prod = products.find((p) => p.id === item.productId);
      if (!prod || item.quantity > prod.quantity) {
        setError(`Insufficient stock for ${item.productName}.`);
        return;
      }
    }

    let selectedCustomer: Customer | undefined;
    if (customerId) {
      selectedCustomer = customers.find((c) => c.id === customerId);
    }

    if (paymentMethod === 'Credit' && !selectedCustomer) {
      setError('Please select or add a customer for a Credit sale.');
      return;
    }

    let amountPaid = grandTotal;
    let balanceOwing = 0;

    if (paymentMethod === 'Credit') {
      const deposit = initialPaidInput === '' ? 0 : Number(initialPaidInput);
      if (Number.isNaN(deposit) || deposit < 0 || deposit > grandTotal) {
        setError('Initial deposit must be between ₦0 and the total sale amount.');
        return;
      }
      amountPaid = deposit;
      balanceOwing = grandTotal - deposit;
    }

    const newSale: Sale = {
      id: generateId('sale'),
      receiptNumber: generateReceiptNumber(sales.length),
      items: effectiveItems,
      totalAmount: grandTotal,
      totalCost,
      totalProfit,
      paymentMethod,
      customerId: selectedCustomer?.id,
      customerName: selectedCustomer?.name,
      amountPaid,
      balanceOwing,
      date: saleDate || getLocalTodayISO(),
      createdAt: new Date().toISOString(),
    };

    onCompleteSale(newSale);

    // Reset form
    setCart([]);
    setSelectedProductId('');
    setQtyInput(1);
    setPaymentMethod('Cash');
    setCustomerId('');
    setInitialPaidInput('');
    setSaleDate(getLocalTodayISO());
    setError('');
  };

  const filteredHistory = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    return [...sales]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .filter((s) => {
        if (!q) return true;
        return (
          s.receiptNumber.toLowerCase().includes(q) ||
          (s.customerName || '').toLowerCase().includes(q) ||
          s.paymentMethod.toLowerCase().includes(q) ||
          s.items.some((i) => i.productName.toLowerCase().includes(q))
        );
      });
  }, [sales, historySearch]);

  return (
    <div className="space-y-5">
      {/* Header + Mode Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-slate-500 tabular-nums">
            {sales.length} {sales.length === 1 ? 'sale' : 'sales'} recorded
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1F3A] tracking-tight mt-0.5">
            Sales &amp; Receipts
          </h1>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-200/80 rounded-xl w-full sm:w-auto">
          <button
            type="button"
            onClick={() => setSubTab('new')}
            className={`flex-1 sm:flex-initial min-h-[44px] px-4 rounded-lg text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              subTab === 'new'
                ? 'bg-[#0B1F3A] text-white'
                : 'text-slate-700 hover:text-slate-900'
            }`}
          >
            New Sale
          </button>
          <button
            type="button"
            onClick={() => setSubTab('history')}
            className={`flex-1 sm:flex-initial min-h-[44px] px-4 rounded-lg text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              subTab === 'history'
                ? 'bg-[#0B1F3A] text-white'
                : 'text-slate-700 hover:text-slate-900'
            }`}
          >
            Sales History ({sales.length})
          </button>
        </div>
      </div>

      {subTab === 'new' ? (
        products.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center">
            <ShoppingBag className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <h2 className="font-display font-bold text-lg text-[#0B1F3A]">
              Add Stock Before Making a Sale
            </h2>
            <p className="text-sm text-slate-500 mt-1 mb-5">
              You need at least one product in stock to record sales and generate receipts.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('stock')}
              className="min-h-[48px] px-6 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-sm cursor-pointer"
            >
              Go to Stock
            </button>
          </div>
        ) : (
          <form onSubmit={handleCheckout} className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Left / Main POS Entry */}
            <div className="lg:col-span-7 space-y-4">
              <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
                <h2 className="font-display font-bold text-base text-[#0B1F3A]">
                  1. Select Product &amp; Quantity
                </h2>

                <div>
                  <label
                    htmlFor="sale-product-select"
                    className="block text-sm font-semibold text-slate-700 mb-1.5"
                  >
                    Product
                  </label>
                  <select
                    id="sale-product-select"
                    value={selectedProductId}
                    onChange={(e) => {
                      setSelectedProductId(e.target.value);
                      setQtyInput(1);
                      setError('');
                    }}
                    className="w-full h-12 px-4 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  >
                    <option value="">-- Choose a product --</option>
                    {inStockProducts.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} — {formatNaira(p.sellingPrice)} ({p.quantity} left)
                      </option>
                    ))}
                  </select>
                </div>

                {selectedProduct && (
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-slate-600">Unit Price</span>
                      <span className="font-display font-bold text-[#0B1F3A] tabular-nums">
                        {formatNaira(selectedProduct.sellingPrice)}
                      </span>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                        Quantity (Available: {maxAddableQty})
                      </label>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setQtyInput((q) => Math.max(1, q - 1))}
                          aria-label="Decrease quantity"
                          className="min-w-[48px] min-h-[48px] rounded-xl border border-slate-300 bg-white hover:bg-slate-100 flex items-center justify-center text-slate-800 cursor-pointer"
                        >
                          <Minus className="w-5 h-5" />
                        </button>
                        <input
                          type="number"
                          min="1"
                          max={maxAddableQty}
                          value={qtyInput}
                          onChange={(e) => {
                            const val = parseInt(e.target.value, 10);
                            if (Number.isNaN(val)) {
                              setQtyInput(1);
                            } else {
                              setQtyInput(Math.max(1, Math.min(val, maxAddableQty)));
                            }
                          }}
                          className="flex-1 h-12 text-center rounded-xl border border-slate-300 bg-white font-display font-bold text-lg text-[#0B1F3A] tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setQtyInput((q) => Math.min(maxAddableQty, q + 1))
                          }
                          aria-label="Increase quantity"
                          className="min-w-[48px] min-h-[48px] rounded-xl border border-slate-300 bg-white hover:bg-slate-100 flex items-center justify-center text-slate-800 cursor-pointer"
                        >
                          <Plus className="w-5 h-5" />
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-200">
                      <span className="text-sm font-medium text-slate-700">Item Subtotal</span>
                      <span className="font-display font-bold text-lg text-emerald-700 tabular-nums">
                        {formatNaira(selectedProduct.sellingPrice * Math.min(qtyInput, maxAddableQty))}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={handleAddToCart}
                      className="w-full min-h-[46px] rounded-xl border border-[#0B1F3A] bg-white hover:bg-[#0B1F3A] hover:text-white text-[#0B1F3A] font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Add Item &amp; Pick Another</span>
                    </button>
                  </div>
                )}

                {/* Queued Cart Items */}
                {cart.length > 0 && (
                  <div className="pt-2 space-y-2">
                    <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                      Added Items ({cart.length})
                    </p>
                    <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                      {cart.map((item) => (
                        <div
                          key={item.productId}
                          className="p-3 bg-white flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <p className="font-semibold text-sm text-slate-900 truncate">
                              {item.productName}
                            </p>
                            <p className="text-xs text-slate-500 tabular-nums">
                              {item.quantity} × {formatNaira(item.sellingPrice)}
                            </p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="font-bold text-sm text-[#0B1F3A] tabular-nums">
                              {formatNaira(item.subtotal)}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleRemoveCartItem(item.productId)}
                              aria-label={`Remove ${item.productName}`}
                              className="min-w-[40px] min-h-[40px] rounded-lg text-red-600 hover:bg-red-50 flex items-center justify-center cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Payment Method & Customer */}
              <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
                <h2 className="font-display font-bold text-base text-[#0B1F3A]">
                  2. Payment Method &amp; Customer
                </h2>

                <div className="grid grid-cols-3 gap-2.5">
                  {(
                    [
                      { id: 'Cash', icon: Banknote },
                      { id: 'Transfer', icon: Landmark },
                      { id: 'Credit', icon: CreditCard },
                    ] as const
                  ).map(({ id, icon: Icon }) => {
                    const active = paymentMethod === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => {
                          setPaymentMethod(id);
                          setError('');
                        }}
                        className={`min-h-[54px] px-3 rounded-xl font-semibold text-sm flex flex-col sm:flex-row items-center justify-center gap-1.5 border transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#0B1F3A] border-[#0B1F3A] text-white'
                            : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        <span>{id}</span>
                      </button>
                    );
                  })}
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="sale-customer-select"
                      className="text-sm font-semibold text-slate-700"
                    >
                      {paymentMethod === 'Credit'
                        ? 'Customer (Required for Credit)'
                        : 'Customer (Optional)'}
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowQuickCustomer((v) => !v)}
                      className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 flex items-center gap-1 min-h-[36px] px-2 cursor-pointer"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>{showQuickCustomer ? 'Cancel' : 'New Customer'}</span>
                    </button>
                  </div>

                  {showQuickCustomer && (
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 mb-3 space-y-2.5">
                      <p className="text-xs font-semibold text-[#0B1F3A]">
                        Quick Add Customer
                      </p>
                      <input
                        type="text"
                        value={newCustName}
                        onChange={(e) => setNewCustName(e.target.value)}
                        placeholder="Customer full name"
                        className="w-full h-11 px-3 rounded-lg border border-slate-300 bg-white text-sm"
                      />
                      <div className="flex gap-2">
                        <input
                          type="tel"
                          value={newCustPhone}
                          onChange={(e) => setNewCustPhone(e.target.value)}
                          placeholder="Phone number"
                          className="flex-1 h-11 px-3 rounded-lg border border-slate-300 bg-white text-sm"
                        />
                        <button
                          type="button"
                          onClick={handleSaveQuickCustomer}
                          className="min-h-[44px] px-4 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer"
                        >
                          Save
                        </button>
                      </div>
                    </div>
                  )}

                  <select
                    id="sale-customer-select"
                    value={customerId}
                    onChange={(e) => setCustomerId(e.target.value)}
                    className="w-full h-12 px-4 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  >
                    <option value="">
                      {paymentMethod === 'Credit'
                        ? '-- Select customer owing --'
                        : 'Walk-in Customer'}
                    </option>
                    {customers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} {c.phone ? `(${c.phone})` : ''}
                      </option>
                    ))}
                  </select>
                </div>

                {paymentMethod === 'Credit' && (
                  <div>
                    <label
                      htmlFor="credit-deposit"
                      className="block text-sm font-semibold text-slate-700 mb-1.5"
                    >
                      Amount Paid Upfront (₦)
                    </label>
                    <input
                      id="credit-deposit"
                      type="number"
                      min="0"
                      max={grandTotal}
                      step="any"
                      value={initialPaidInput}
                      onChange={(e) => setInitialPaidInput(e.target.value)}
                      placeholder="0 (Leave blank for full credit)"
                      className="w-full h-12 px-4 rounded-xl border border-slate-300 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600"
                    />
                  </div>
                )}

                <div>
                  <label
                    htmlFor="sale-date"
                    className="block text-sm font-semibold text-slate-700 mb-1.5"
                  >
                    Sale Date
                  </label>
                  <input
                    id="sale-date"
                    type="date"
                    value={saleDate}
                    onChange={(e) => setSaleDate(e.target.value)}
                    className="w-full h-12 px-4 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
              </div>
            </div>

            {/* Right / Sticky Summary & Checkout */}
            <div className="lg:col-span-5">
              <div className="bg-[#0B1F3A] text-white rounded-2xl p-6 space-y-5 lg:sticky lg:top-20">
                <div>
                  <p className="text-xs text-slate-300">Auto Total</p>
                  <p className="font-display text-3xl sm:text-4xl font-bold tabular-nums tracking-tight mt-1">
                    {formatNaira(grandTotal, true)}
                  </p>
                  <p className="text-xs text-emerald-300 mt-1.5 tabular-nums">
                    Estimated Profit: {formatNaira(totalProfit, true)} ·{' '}
                    {effectiveItems.reduce((s, i) => s + i.quantity, 0)} units
                  </p>
                </div>

                <div className="border-t border-white/15 pt-4 space-y-2 text-sm">
                  <div className="flex justify-between text-slate-300">
                    <span>Payment Mode</span>
                    <span className="font-semibold text-white">{paymentMethod}</span>
                  </div>
                  {paymentMethod === 'Credit' && (
                    <div className="flex justify-between text-amber-300">
                      <span>Balance to Debt Ledger</span>
                      <span className="font-semibold tabular-nums">
                        {formatNaira(
                          Math.max(0, grandTotal - (Number(initialPaidInput) || 0)),
                          true
                        )}
                      </span>
                    </div>
                  )}
                </div>

                {error && (
                  <div
                    role="alert"
                    className="rounded-xl bg-red-500/20 border border-red-400/50 px-4 py-3 text-sm text-red-100"
                  >
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full min-h-[54px] rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-[0.99] text-white font-display font-bold text-base flex items-center justify-center gap-2 transition-all cursor-pointer shadow-md"
                >
                  <Receipt className="w-5 h-5 shrink-0" />
                  <span>Complete Sale &amp; Receipt</span>
                </button>
              </div>
            </div>
          </form>
        )
      ) : (
        /* Sales History View */
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-4">
            <div className="relative">
              <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                placeholder="Search by receipt #, product, customer, or method..."
                className="w-full h-12 pl-11 pr-4 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
          </div>

          {filteredHistory.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center">
              <p className="text-sm text-slate-500">
                {sales.length === 0
                  ? 'No sales recorded yet.'
                  : 'No sales match your search query.'}
              </p>
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100 overflow-hidden">
              {filteredHistory.map((sale) => (
                <div
                  key={sale.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono font-semibold text-[#0B1F3A]">
                        {sale.receiptNumber}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{sale.paymentMethod}</span>
                      {sale.customerName && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-medium text-slate-700">
                            {sale.customerName}
                          </span>
                        </>
                      )}
                    </div>
                    <p className="font-semibold text-sm text-slate-900 mt-1">
                      {sale.items.map((i) => `${i.productName} ×${i.quantity}`).join(', ')}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {formatDisplayDateTime(sale.createdAt)}
                    </p>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                    <div className="text-left sm:text-right">
                      <p className="font-display font-bold text-base text-[#0B1F3A] tabular-nums">
                        {formatNaira(sale.totalAmount)}
                      </p>
                      <p className="text-xs text-emerald-700 font-medium tabular-nums">
                        Profit: {formatNaira(sale.totalProfit)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenReceipt(sale)}
                      className="min-h-[44px] px-4 rounded-xl bg-[#0B1F3A] hover:bg-[#132f57] text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                    >
                      <Receipt className="w-4 h-4" />
                      <span>Receipt</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
