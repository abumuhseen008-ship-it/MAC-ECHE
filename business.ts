export type PaymentMethod = 'Cash' | 'Transfer' | 'Credit';

export type TabId = 'home' | 'stock' | 'sales' | 'debtors' | 'reports' | 'expenses';

export interface Product {
  id: string;
  name: string;
  category: string;
  costPrice: number;
  sellingPrice: number;
  quantity: number;
  lowStockThreshold: number;
  createdAt: string;
  updatedAt: string;
}

export interface SaleItem {
  productId: string;
  productName: string;
  quantity: number;
  costPrice: number;
  sellingPrice: number;
  subtotal: number;
  profit: number;
}

export interface Sale {
  id: string;
  receiptNumber: string;
  items: SaleItem[];
  totalAmount: number;
  totalCost: number;
  totalProfit: number;
  paymentMethod: PaymentMethod;
  customerId?: string;
  customerName?: string;
  amountPaid: number;
  balanceOwing: number;
  date: string;
  createdAt: string;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  createdAt: string;
}

export interface DebtPayment {
  id: string;
  customerId: string;
  customerName: string;
  amount: number;
  method: 'Cash' | 'Transfer';
  date: string;
  note: string;
  createdAt: string;
}

export interface Expense {
  id: string;
  title: string;
  amount: number;
  category: string;
  date: string;
  createdAt: string;
}

export interface ReportRow {
  key: string;
  label: string;
  sales: number;
  profit: number;
  expenses: number;
  netProfit: number;
  salesCount: number;
  expensesCount: number;
}

export interface ReportSummary {
  periodLabel: string;
  startDate: string;
  endDate: string;
  totalSales: number;
  totalProfit: number;
  totalExpenses: number;
  netProfit: number;
  salesCount: number;
  expensesCount: number;
  rows: ReportRow[];
}
