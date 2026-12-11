import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  CreditCard,
  Phone,
  Plus,
  Search,
  Users,
  X,
} from 'lucide-react';
import { Customer, DebtPayment, Sale } from '../types/business';
import { computeCustomerLedgers, CustomerLedgerSummary } from '../utils/calculations';
import {
  formatDisplayDate,
  formatNaira,
  generateId,
  getLocalTodayISO,
} from '../utils/format';

interface DebtorsViewProps {
  customers: Customer[];
  sales: Sale[];
  debtPayments: DebtPayment[];
  onAddCustomer: (customer: Customer) => void;
  onRecordPayment: (payment: DebtPayment) => void;
}

export const DebtorsView: React.FC<DebtorsViewProps> = ({
  customers,
  sales,
  debtPayments,
  onAddCustomer,
  onRecordPayment,
}) => {
  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState<'owing' | 'all'>('owing');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Add Customer modal
  const [addOpen, setAddOpen] = useState(false);
  const [custName, setCustName] = useState('');
  const [custPhone, setCustPhone] = useState('');
  const [custError, setCustError] = useState('');

  // Record Payment modal
  const [paymentTarget, setPaymentTarget] = useState<CustomerLedgerSummary | null>(null);
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState<'Cash' | 'Transfer'>('Cash');
  const [payDate, setPayDate] = useState(getLocalTodayISO());
  const [payNote, setPayNote] = useState('');
  const [payError, setPayError] = useState('');

  const ledgers = useMemo(
    () => computeCustomerLedgers(customers, sales, debtPayments),
    [customers, sales, debtPayments]
  );

  const totalOwing = useMemo(
    () => ledgers.reduce((sum, l) => sum + l.balanceOwing, 0),
    [ledgers]
  );
  const owingCount = useMemo(
    () => ledgers.filter((l) => l.balanceOwing > 0).length,
    [ledgers]
  );

  const filteredLedgers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ledgers
      .filter((l) => {
        if (filterMode === 'owing' && l.balanceOwing <= 0) return false;
        if (
          q &&
          !l.customer.name.toLowerCase().includes(q) &&
          !l.customer.phone.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => b.balanceOwing - a.balanceOwing || a.customer.name.localeCompare(b.customer.name));
  }, [ledgers, filterMode, search]);

  const handleSaveCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = custName.trim();
    const cleanPhone = custPhone.trim();
    if (!cleanName) {
      setCustError('Customer name is required.');
      return;
    }
    if (!cleanPhone) {
      setCustError('Phone number is required.');
      return;
    }

    onAddCustomer({
      id: generateId('cust'),
      name: cleanName,
      phone: cleanPhone,
      createdAt: new Date().toISOString(),
    });
    setCustName('');
    setCustPhone('');
    setCustError('');
    setAddOpen(false);
  };

  const openPaymentModal = (ledger: CustomerLedgerSummary) => {
    setPaymentTarget(ledger);
    setPayAmount(String(ledger.balanceOwing));
    setPayMethod('Cash');
    setPayDate(getLocalTodayISO());
    setPayNote('');
    setPayError('');
  };

  const handleSavePayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentTarget) return;
    const amt = Number(payAmount);
    if (Number.isNaN(amt) || amt <= 0) {
      setPayError('Enter a valid payment amount greater than 0.');
      return;
    }
    if (amt > paymentTarget.balanceOwing) {
      setPayError(
        `Payment cannot exceed the current balance of ${formatNaira(paymentTarget.balanceOwing)}.`
      );
      return;
    }

    onRecordPayment({
      id: generateId('pay'),
      customerId: paymentTarget.customer.id,
      customerName: paymentTarget.customer.name,
      amount: amt,
      method: payMethod,
      date: payDate || getLocalTodayISO(),
      note: payNote.trim(),
      createdAt: new Date().toISOString(),
    });
    setPaymentTarget(null);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-slate-500 tabular-nums">
            {customers.length} {customers.length === 1 ? 'customer' : 'customers'} · {owingCount} owing
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1F3A] tracking-tight mt-0.5">
            Customers &amp; Debtors
          </h1>
        </div>
        <button
          type="button"
          onClick={() => {
            setCustError('');
            setAddOpen(true);
          }}
          className="min-h-[48px] px-5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-display font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="w-5 h-5 shrink-0" />
          <span>Add Customer</span>
        </button>
      </div>

      {/* Summary Banner */}
      <div className="bg-[#0B1F3A] text-white rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs text-slate-300">Total Outstanding Debt</p>
          <p className="font-display text-3xl font-bold tabular-nums mt-1">
            {formatNaira(totalOwing, true)}
          </p>
        </div>
        <div className="text-sm text-slate-300 tabular-nums">
          <span className="font-semibold text-white">{owingCount}</span>{' '}
          {owingCount === 1 ? 'debtor' : 'debtors'} currently owing
        </div>
      </div>

      {/* Filter & Search */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
        <div className="relative">
          <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search customer name or phone..."
            className="w-full h-12 pl-11 pr-4 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
          <button
            type="button"
            onClick={() => setFilterMode('owing')}
            className={`flex-1 min-h-[40px] px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              filterMode === 'owing'
                ? 'bg-[#0B1F3A] text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Owing ({owingCount})
          </button>
          <button
            type="button"
            onClick={() => setFilterMode('all')}
            className={`flex-1 min-h-[40px] px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              filterMode === 'all'
                ? 'bg-[#0B1F3A] text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            All Customers ({customers.length})
          </button>
        </div>
      </div>

      {/* Debtors List */}
      {filteredLedgers.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center">
          <Users className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h2 className="font-display font-bold text-lg text-[#0B1F3A]">
            {customers.length === 0
              ? 'No Customers Added Yet'
              : filterMode === 'owing'
              ? 'No Debtors Owing'
              : 'No Matching Customers'}
          </h2>
          <p className="text-sm text-slate-500 mt-1 mb-5">
            {customers.length === 0
              ? 'Add customers with their name and phone number to track credit sales and repayments.'
              : filterMode === 'owing'
              ? 'All customers have settled their balances.'
              : 'Try searching with a different name or phone number.'}
          </p>
          {customers.length === 0 && (
            <button
              type="button"
              onClick={() => setAddOpen(true)}
              className="min-h-[48px] px-5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-sm cursor-pointer"
            >
              Add First Customer
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredLedgers.map((ledger) => {
            const isOwing = ledger.balanceOwing > 0;
            const isExpanded = expandedId === ledger.customer.id;
            const totalPaid = ledger.totalInitialDeposit + ledger.totalRepayments;

            return (
              <div
                key={ledger.customer.id}
                className="bg-white border border-slate-200 rounded-2xl overflow-hidden"
              >
                <div className="p-5 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="font-display font-bold text-base text-[#0B1F3A] truncate">
                        {ledger.customer.name}
                      </h3>
                      <div className="flex items-center gap-2 text-xs text-slate-500 mt-1">
                        {ledger.customer.phone ? (
                          <a
                            href={`tel:${ledger.customer.phone}`}
                            className="inline-flex items-center gap-1 text-[#0B1F3A] font-medium hover:underline"
                          >
                            <Phone className="w-3.5 h-3.5" />
                            <span>{ledger.customer.phone}</span>
                          </a>
                        ) : (
                          <span>No phone</span>
                        )}
                        <span aria-hidden="true">·</span>
                        <span
                          className={`font-semibold ${
                            isOwing ? 'text-red-700' : 'text-emerald-700'
                          }`}
                        >
                          {isOwing ? 'Owing' : 'Settled'}
                        </span>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <p className="text-[11px] text-slate-500">Balance Owing</p>
                      <p
                        className={`font-display text-xl font-bold tabular-nums ${
                          isOwing ? 'text-red-700' : 'text-emerald-700'
                        }`}
                      >
                        {formatNaira(ledger.balanceOwing)}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-100 text-xs">
                    <div>
                      <span className="text-slate-500">Total Credit Taken</span>
                      <p className="font-semibold text-slate-900 tabular-nums mt-0.5">
                        {formatNaira(ledger.totalCreditSales)}
                      </p>
                    </div>
                    <div>
                      <span className="text-slate-500">Total Paid</span>
                      <p className="font-semibold text-emerald-700 tabular-nums mt-0.5">
                        {formatNaira(totalPaid)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 pt-1">
                    {isOwing && (
                      <button
                        type="button"
                        onClick={() => openPaymentModal(ledger)}
                        className="flex-1 min-h-[48px] px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <CreditCard className="w-4 h-4 shrink-0" />
                        <span>Record Payment</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedId(isExpanded ? null : ledger.customer.id)
                      }
                      className={`${
                        isOwing ? '' : 'flex-1'
                      } min-h-[48px] px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer`}
                    >
                      <span>History</span>
                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="bg-slate-50 border-t border-slate-200 p-4 space-y-4">
                    <div>
                      <p className="text-xs font-semibold text-[#0B1F3A] mb-2">
                        Credit Sales ({ledger.creditSales.length})
                      </p>
                      {ledger.creditSales.length === 0 ? (
                        <p className="text-xs text-slate-500">No credit purchases recorded.</p>
                      ) : (
                        <div className="space-y-1.5">
                          {ledger.creditSales.map((s) => (
                            <div
                              key={s.id}
                              className="bg-white border border-slate-200 rounded-xl px-3 py-2 flex items-center justify-between text-xs"
                            >
                              <div>
                                <p className="font-medium text-slate-900">
                                  {s.items.map((i) => `${i.productName} ×${i.quantity}`).join(', ')}
                                </p>
                                <p className="text-slate-500">
                                  {s.receiptNumber} · {formatDisplayDate(s.date)}
                                </p>
                              </div>
                              <span className="font-bold text-[#0B1F3A] tabular-nums">
                                {formatNaira(s.totalAmount)}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div>
                      <p className="text-xs font-semibold text-[#0B1F3A] mb-2">
                        Repayments ({ledger.payments.length})
                      </p>
                      {ledger.payments.length === 0 ? (
                        <p className="text-xs text-slate-500">No repayments recorded yet.</p>
                      ) : (
                        <div className="space-y-1.5">
                          {ledger.payments.map((p) => (
                            <div
                              key={p.id}
                              className="bg-white border border-slate-200 rounded-xl px-3 py-2 flex items-center justify-between text-xs"
                            >
                              <div>
                                <p className="font-medium text-slate-900">
                                  {p.method} Payment{p.note ? ` · ${p.note}` : ''}
                                </p>
                                <p className="text-slate-500">{formatDisplayDate(p.date)}</p>
                              </div>
                              <span className="font-bold text-emerald-700 tabular-nums">
                                +{formatNaira(p.amount)}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Add Customer Modal */}
      {addOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Add Customer"
        >
          <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl shadow-xl overflow-hidden">
            <div className="px-5 py-4 bg-[#0B1F3A] text-white flex items-center justify-between">
              <h2 className="font-display font-bold text-base">Add New Customer</h2>
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                aria-label="Close modal"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-slate-200 hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCustomer} className="p-5 space-y-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">
                  Customer Name
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={custName}
                  onChange={(e) => setCustName(e.target.value)}
                  placeholder="Enter full name"
                  className="w-full h-12 px-4 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">
                  Phone Number
                </label>
                <input
                  type="tel"
                  required
                  value={custPhone}
                  onChange={(e) => setCustPhone(e.target.value)}
                  placeholder="e.g. 0803 000 0000"
                  className="w-full h-12 px-4 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              {custError && (
                <p className="text-sm font-medium text-red-700 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5">
                  {custError}
                </p>
              )}

              <div className="flex gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setAddOpen(false)}
                  className="flex-1 min-h-[48px] rounded-xl border border-slate-300 bg-white text-slate-700 font-semibold text-sm cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 min-h-[48px] rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-sm cursor-pointer"
                >
                  Save Customer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Record Payment Modal */}
      {paymentTarget && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Record Debt Payment"
        >
          <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl shadow-xl overflow-hidden">
            <div className="px-5 py-4 bg-[#0B1F3A] text-white flex items-center justify-between">
              <div>
                <h2 className="font-display font-bold text-base">Record Payment</h2>
                <p className="text-xs text-slate-300">{paymentTarget.customer.name}</p>
              </div>
              <button
                type="button"
                onClick={() => setPaymentTarget(null)}
                aria-label="Close payment modal"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-slate-200 hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSavePayment} className="p-5 space-y-4">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 flex items-center justify-between text-sm">
                <span className="text-slate-600">Current Balance Owing</span>
                <span className="font-display font-bold text-red-700 tabular-nums">
                  {formatNaira(paymentTarget.balanceOwing, true)}
                </span>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">
                  Amount Paid (₦)
                </label>
                <input
                  type="number"
                  min="1"
                  max={paymentTarget.balanceOwing}
                  step="any"
                  required
                  autoFocus
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  className="w-full h-12 px-4 rounded-xl border border-slate-300 text-base font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Method
                  </label>
                  <select
                    value={payMethod}
                    onChange={(e) => setPayMethod(e.target.value as 'Cash' | 'Transfer')}
                    className="w-full h-11 px-3 rounded-xl border border-slate-300 bg-white text-sm"
                  >
                    <option value="Cash">Cash</option>
                    <option value="Transfer">Transfer</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Date
                  </label>
                  <input
                    type="date"
                    value={payDate}
                    onChange={(e) => setPayDate(e.target.value)}
                    className="w-full h-11 px-3 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Note (Optional)
                </label>
                <input
                  type="text"
                  value={payNote}
                  onChange={(e) => setPayNote(e.target.value)}
                  placeholder="e.g. Part payment"
                  className="w-full h-11 px-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              {payError && (
                <p className="text-sm font-medium text-red-700 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5">
                  {payError}
                </p>
              )}

              <div className="flex gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setPaymentTarget(null)}
                  className="flex-1 min-h-[48px] rounded-xl border border-slate-300 bg-white text-slate-700 font-semibold text-sm cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 min-h-[48px] rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-sm cursor-pointer"
                >
                  Confirm Payment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
