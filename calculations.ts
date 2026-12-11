import {
  Customer,
  DebtPayment,
  Expense,
  Product,
  ReportRow,
  ReportSummary,
  Sale,
} from '../types/business';
import {
  formatDisplayDate,
  getLocalTodayISO,
  getMonthBounds,
  formatMonthLabel,
} from './format';

export interface CustomerLedgerSummary {
  customer: Customer;
  totalCreditSales: number;
  totalInitialDeposit: number;
  totalRepayments: number;
  balanceOwing: number;
  creditSales: Sale[];
  payments: DebtPayment[];
}

export function computeCustomerLedgers(
  customers: Customer[],
  sales: Sale[],
  debtPayments: DebtPayment[]
): CustomerLedgerSummary[] {
  return customers.map((customer) => {
    const creditSales = sales
      .filter((s) => s.customerId === customer.id && s.paymentMethod === 'Credit')
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    const payments = debtPayments
      .filter((p) => p.customerId === customer.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    const totalCreditSales = creditSales.reduce((sum, s) => sum + s.totalAmount, 0);
    const totalInitialDeposit = creditSales.reduce((sum, s) => sum + s.amountPaid, 0);
    const totalRepayments = payments.reduce((sum, p) => sum + p.amount, 0);
    const balanceOwing = Math.max(0, totalCreditSales - totalInitialDeposit - totalRepayments);

    return {
      customer,
      totalCreditSales,
      totalInitialDeposit,
      totalRepayments,
      balanceOwing,
      creditSales,
      payments,
    };
  });
}

export function computeDashboardStats(
  products: Product[],
  sales: Sale[],
  customers: Customer[],
  debtPayments: DebtPayment[],
  expenses: Expense[]
) {
  const today = getLocalTodayISO();
  const currentMonth = today.slice(0, 7);

  const todaysSalesList = sales.filter((s) => s.date === today);
  const todaysSalesTotal = todaysSalesList.reduce((sum, s) => sum + s.totalAmount, 0);
  const todaysProfitTotal = todaysSalesList.reduce((sum, s) => sum + s.totalProfit, 0);

  const totalStockCostValue = products.reduce(
    (sum, p) => sum + p.costPrice * p.quantity,
    0
  );
  const totalStockRetailValue = products.reduce(
    (sum, p) => sum + p.sellingPrice * p.quantity,
    0
  );
  const lowStockProducts = products.filter((p) => p.quantity <= p.lowStockThreshold);

  const ledgers = computeCustomerLedgers(customers, sales, debtPayments);
  const owingLedgers = ledgers.filter((l) => l.balanceOwing > 0);
  const totalDebtorsAmount = owingLedgers.reduce((sum, l) => sum + l.balanceOwing, 0);

  const todaysExpenses = expenses
    .filter((e) => e.date === today)
    .reduce((sum, e) => sum + e.amount, 0);
  const monthlyExpenses = expenses
    .filter((e) => e.date.startsWith(currentMonth))
    .reduce((sum, e) => sum + e.amount, 0);

  return {
    today,
    todaysSalesTotal,
    todaysSalesCount: todaysSalesList.length,
    todaysProfitTotal,
    totalStockCostValue,
    totalStockRetailValue,
    totalProductsCount: products.length,
    lowStockProducts,
    totalDebtorsAmount,
    debtorsCount: owingLedgers.length,
    todaysExpenses,
    monthlyExpenses,
  };
}

export type ReportMode = 'daily' | 'monthly' | 'custom';

export function buildReportSummary(
  mode: ReportMode,
  options: {
    dailyDate: string;
    monthISO: string;
    customStart: string;
    customEnd: string;
  },
  sales: Sale[],
  expenses: Expense[]
): ReportSummary {
  let startDate = options.dailyDate;
  let endDate = options.dailyDate;
  let periodLabel = formatDisplayDate(options.dailyDate);

  if (mode === 'monthly') {
    const bounds = getMonthBounds(options.monthISO);
    startDate = bounds.start;
    endDate = bounds.end;
    periodLabel = formatMonthLabel(options.monthISO);
  } else if (mode === 'custom') {
    const a = options.customStart || getLocalTodayISO();
    const b = options.customEnd || getLocalTodayISO();
    startDate = a <= b ? a : b;
    endDate = a <= b ? b : a;
    periodLabel = `${formatDisplayDate(startDate)} - ${formatDisplayDate(endDate)}`;
  }

  const filteredSales = sales.filter((s) => s.date >= startDate && s.date <= endDate);
  const filteredExpenses = expenses.filter((e) => e.date >= startDate && e.date <= endDate);

  const totalSales = filteredSales.reduce((sum, s) => sum + s.totalAmount, 0);
  const totalProfit = filteredSales.reduce((sum, s) => sum + s.totalProfit, 0);
  const totalExpenses = filteredExpenses.reduce((sum, e) => sum + e.amount, 0);
  const netProfit = totalProfit - totalExpenses;

  const rowMap = new Map<string, ReportRow>();

  const ensureRow = (dateKey: string): ReportRow => {
    const existing = rowMap.get(dateKey);
    if (existing) return existing;
    const row: ReportRow = {
      key: dateKey,
      label: formatDisplayDate(dateKey),
      sales: 0,
      profit: 0,
      expenses: 0,
      netProfit: 0,
      salesCount: 0,
      expensesCount: 0,
    };
    rowMap.set(dateKey, row);
    return row;
  };

  for (const s of filteredSales) {
    const row = ensureRow(s.date);
    row.sales += s.totalAmount;
    row.profit += s.totalProfit;
    row.salesCount += 1;
  }

  for (const e of filteredExpenses) {
    const row = ensureRow(e.date);
    row.expenses += e.amount;
    row.expensesCount += 1;
  }

  const rows = Array.from(rowMap.values())
    .map((r) => ({
      ...r,
      netProfit: r.profit - r.expenses,
    }))
    .sort((a, b) => a.key.localeCompare(b.key));

  return {
    periodLabel,
    startDate,
    endDate,
    totalSales,
    totalProfit,
    totalExpenses,
    netProfit,
    salesCount: filteredSales.length,
    expensesCount: filteredExpenses.length,
    rows,
  };
}
