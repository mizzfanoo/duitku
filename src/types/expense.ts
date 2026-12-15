export type Language = 'ms' | 'en';

export type ExpensePriority = 'penting' | 'tak-penting';

export type AppView = 'today' | 'add' | 'yearly' | 'admin';

export interface ExpenseReceipt {
  name: string;
  dataUrl: string;
}

export interface ExpenseItem {
  id: string;
  amount: number;
  note: string;
  priority: ExpensePriority;
  /** Local ISO date string YYYY-MM-DD */
  date: string;
  /** Formatted time e.g. 12:45 PM */
  time: string;
  /** Material symbol name */
  icon: string;
  receipt: ExpenseReceipt | null;
  createdAt: number;
}

export interface MonthlySummary {
  monthIndex: number; // 0 - 11
  year: number;
  monthLabel: string;
  shortRangeLabel: string;
  total: number;
  pentingTotal: number;
  takPentingTotal: number;
  dominantCategory: ExpensePriority;
  receiptCount: number;
  summaryText: string;
  icon: string;
  items: ExpenseItem[];
}

export interface UserProfileData {
  displayName: string;
  avatarUrl: string | null;
}

export interface AdminUserRecord {
  uid: string;
  displayName: string;
  avatarUrl: string | null;
  expenses: ExpenseItem[];
  totalSpent: number;
  pentingTotal: number;
  takPentingTotal: number;
}


