import { Customer, DebtPayment, Expense, Product, Sale } from '../types/business';

const KEYS = {
  AUTH: 'maceche_auth_session_v1',
  PRODUCTS: 'maceche_products_v1',
  SALES: 'maceche_sales_v1',
  CUSTOMERS: 'maceche_customers_v1',
  DEBT_PAYMENTS: 'maceche_debt_payments_v1',
  EXPENSES: 'maceche_expenses_v1',
} as const;

function readArray<T>(key: string): T[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeArray<T>(key: string, items: T[]): void {
  try {
    localStorage.setItem(key, JSON.stringify(items));
  } catch (err) {
    console.error('Failed saving offline data:', err);
  }
}

export function loadAuthSession(): boolean {
  try {
    return localStorage.getItem(KEYS.AUTH) === 'authenticated';
  } catch {
    return false;
  }
}

export function saveAuthSession(isAuthenticated: boolean): void {
  try {
    if (isAuthenticated) {
      localStorage.setItem(KEYS.AUTH, 'authenticated');
    } else {
      localStorage.removeItem(KEYS.AUTH);
    }
  } catch {
    // Ignore storage error
  }
}

export const storage = {
  getProducts: (): Product[] => readArray<Product>(KEYS.PRODUCTS),
  saveProducts: (items: Product[]) => writeArray(KEYS.PRODUCTS, items),

  getSales: (): Sale[] => readArray<Sale>(KEYS.SALES),
  saveSales: (items: Sale[]) => writeArray(KEYS.SALES, items),

  getCustomers: (): Customer[] => readArray<Customer>(KEYS.CUSTOMERS),
  saveCustomers: (items: Customer[]) => writeArray(KEYS.CUSTOMERS, items),

  getDebtPayments: (): DebtPayment[] => readArray<DebtPayment>(KEYS.DEBT_PAYMENTS),
  saveDebtPayments: (items: DebtPayment[]) => writeArray(KEYS.DEBT_PAYMENTS, items),

  getExpenses: (): Expense[] => readArray<Expense>(KEYS.EXPENSES),
  saveExpenses: (items: Expense[]) => writeArray(KEYS.EXPENSES, items),
};
