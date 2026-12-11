import React, { useMemo, useState } from 'react';
import { Edit3, Plus, Search, Trash2, Wallet, X } from 'lucide-react';
import { Expense } from '../types/business';
import {
  formatDisplayDate,
  formatNaira,
  generateId,
  getLocalMonthISO,
  getLocalTodayISO,
} from '../utils/format';

interface ExpensesViewProps {
  expenses: Expense[];
  onAddExpense: (expense: Expense) => void;
  onUpdateExpense: (expense: Expense) => void;
  onDeleteExpense: (expenseId: string) => void;
}

const EXPENSE_CATEGORIES = [
  'Transport',
  'Utilities',
  'Supplies',
  'Rent',
  'Salaries',
  'Maintenance',
  'Packaging',
  'Other',
];

export const ExpensesView: React.FC<ExpensesViewProps> = ({
  expenses,
  onAddExpense,
  onUpdateExpense,
  onDeleteExpense,
}) => {
  const today = getLocalTodayISO();
  const currentMonth = getLocalMonthISO();

  const [filterPeriod, setFilterPeriod] = useState<'today' | 'month' | 'all'>('month');
  const [search, setSearch] = useState('');

  // Modal state
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Expense | null>(null);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Transport');
  const [date, setDate] = useState(today);
  const [error, setError] = useState('');

  const [deleteTarget, setDeleteTarget] = useState<Expense | null>(null);

  const todaysTotal = useMemo(
    () =>
      expenses
        .filter((e) => e.date === today)
        .reduce((sum, e) => sum + e.amount, 0),
    [expenses, today]
  );

  const monthTotal = useMemo(
    () =>
      expenses
        .filter((e) => e.date.startsWith(currentMonth))
        .reduce((sum, e) => sum + e.amount, 0),
    [expenses, currentMonth]
  );

  const filteredExpenses = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...expenses]
      .filter((e) => {
        if (filterPeriod === 'today' && e.date !== today) return false;
        if (filterPeriod === 'month' && !e.date.startsWith(currentMonth)) return false;
        if (q && !e.title.toLowerCase().includes(q) && !e.category.toLowerCase().includes(q)) {
          return false;
        }
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  }, [expenses, filterPeriod, search, today, currentMonth]);

  const openAdd = () => {
    setEditing(null);
    setTitle('');
    setAmount('');
    setCategory('Transport');
    setDate(getLocalTodayISO());
    setError('');
    setFormOpen(true);
  };

  const openEdit = (exp: Expense) => {
    setEditing(exp);
    setTitle(exp.title);
    setAmount(String(exp.amount));
    setCategory(exp.category);
    setDate(exp.date);
    setError('');
    setFormOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    const numAmount = Number(amount);
    const cleanCat = category.trim() || 'Other';

    if (!cleanTitle) {
      setError('Expense title is required.');
      return;
    }
    if (Number.isNaN(numAmount) || numAmount <= 0) {
      setError('Enter a valid amount greater than 0.');
      return;
    }
    if (!date) {
      setError('Please select a date.');
      return;
    }

    if (editing) {
      onUpdateExpense({
        ...editing,
        title: cleanTitle,
        amount: numAmount,
        category: cleanCat,
        date,
      });
    } else {
      onAddExpense({
        id: generateId('exp'),
        title: cleanTitle,
        amount: numAmount,
        category: cleanCat,
        date,
        createdAt: new Date().toISOString(),
      });
    }
    setFormOpen(false);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-slate-500 tabular-nums">
            {expenses.length} {expenses.length === 1 ? 'expense' : 'expenses'} recorded
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1F3A] tracking-tight mt-0.5">
            Business Expenses
          </h1>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="min-h-[48px] px-5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-display font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="w-5 h-5 shrink-0" />
          <span>Add Expense</span>
        </button>
      </div>

      {/* Today & Month Totals */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-[#0B1F3A] text-white rounded-2xl p-5">
          <p className="text-xs text-slate-300">Total for Today</p>
          <p className="font-display text-3xl font-bold tabular-nums mt-1.5">
            {formatNaira(todaysTotal, true)}
          </p>
          <p className="text-xs text-slate-300 mt-1">{formatDisplayDate(today)}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <p className="text-xs text-slate-500">Total for This Month</p>
          <p className="font-display text-3xl font-bold text-[#0B1F3A] tabular-nums mt-1.5">
            {formatNaira(monthTotal, true)}
          </p>
          <p className="text-xs text-slate-500 mt-1">Current calendar month</p>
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
            placeholder="Search expense title or category..."
            className="w-full h-12 pl-11 pr-4 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
          {[
            { id: 'today', label: 'Today' },
            { id: 'month', label: 'This Month' },
            { id: 'all', label: 'All Expenses' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterPeriod(tab.id as 'today' | 'month' | 'all')}
              className={`flex-1 min-h-[40px] px-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                filterPeriod === tab.id
                  ? 'bg-[#0B1F3A] text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* List */}
      {filteredExpenses.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center">
          <Wallet className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h2 className="font-display font-bold text-lg text-[#0B1F3A]">
            No Expenses Found
          </h2>
          <p className="text-sm text-slate-500 mt-1 mb-5">
            {expenses.length === 0
              ? 'Record shop rent, transport, fuel, or utility expenses to calculate true net profit.'
              : 'No expenses recorded in this filter.'}
          </p>
          <button
            type="button"
            onClick={openAdd}
            className="min-h-[48px] px-5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-sm cursor-pointer"
          >
            Add Expense
          </button>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100 overflow-hidden">
          {filteredExpenses.map((exp) => (
            <div
              key={exp.id}
              className="p-4 flex items-center justify-between gap-3 hover:bg-slate-50"
            >
              <div className="min-w-0">
                <p className="font-semibold text-sm text-slate-900 truncate">
                  {exp.title}
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  {exp.category} · {formatDisplayDate(exp.date)}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="font-display font-bold text-base text-[#0B1F3A] tabular-nums mr-1">
                  {formatNaira(exp.amount)}
                </span>
                <button
                  type="button"
                  onClick={() => openEdit(exp)}
                  aria-label={`Edit ${exp.title}`}
                  className="min-w-[42px] min-h-[42px] rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 flex items-center justify-center cursor-pointer"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(exp)}
                  aria-label={`Delete ${exp.title}`}
                  className="min-w-[42px] min-h-[42px] rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 flex items-center justify-center cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Expense Modal */}
      {formOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={editing ? 'Edit Expense' : 'Add Expense'}
        >
          <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl shadow-xl overflow-hidden">
            <div className="px-5 py-4 bg-[#0B1F3A] text-white flex items-center justify-between">
              <h2 className="font-display font-bold text-base">
                {editing ? 'Edit Expense' : 'Add New Expense'}
              </h2>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                aria-label="Close modal"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-slate-200 hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-5 space-y-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">
                  Expense Title
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Generator Fuel, Delivery Van"
                  className="w-full h-12 px-4 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">
                    Amount (₦)
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="any"
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="0"
                    className="w-full h-12 px-4 rounded-xl border border-slate-300 text-sm font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">
                    Date
                  </label>
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full h-12 px-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">
                  Category
                </label>
                <input
                  type="text"
                  list="expense-categories"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full h-12 px-4 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
                <datalist id="expense-categories">
                  {EXPENSE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat} />
                  ))}
                </datalist>
              </div>

              {error && (
                <p className="text-sm font-medium text-red-700 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5">
                  {error}
                </p>
              )}

              <div className="flex gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="flex-1 min-h-[48px] rounded-xl border border-slate-300 bg-white text-slate-700 font-semibold text-sm cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 min-h-[48px] rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-sm cursor-pointer"
                >
                  {editing ? 'Save Changes' : 'Save Expense'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Confirm Delete Expense"
        >
          <div className="bg-white w-full max-w-sm rounded-2xl p-5 shadow-xl space-y-4">
            <h2 className="font-display font-bold text-lg text-[#0B1F3A]">
              Delete Expense?
            </h2>
            <p className="text-sm text-slate-600">
              Remove <strong>{deleteTarget.title}</strong> ({formatNaira(deleteTarget.amount)}) from your expense records?
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="flex-1 min-h-[48px] rounded-xl border border-slate-300 bg-white text-slate-700 font-semibold text-sm cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteExpense(deleteTarget.id);
                  setDeleteTarget(null);
                }}
                className="flex-1 min-h-[48px] rounded-xl bg-red-600 hover:bg-red-700 text-white font-semibold text-sm cursor-pointer"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
