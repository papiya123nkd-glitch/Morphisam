export interface UserProfile {
  uid: string;
  name: string; // Owner Name
  shopName: string;
  mobile: string;
  address: string;
  upiId: string;
  gstNumber?: string;
  email?: string;
  signature?: string; // Base64 signature image
  createdAt: string;
  dailySalesGoal?: number;
  language?: Language;
  role?: string;
}

export interface Product {
  id: string;
  userId: string;
  name: string;
  sku?: string;
  price: number; // Selling Price
  costPrice?: number;
  stock: number;
  category: string;
  unit: string;
  stockUnit?: string;
  qrCode?: string;
  barcode?: string;
  createdAt?: any;
  updatedAt?: any;
}

export interface TransactionItem {
  productId: string;
  name: string;
  quantity: number;
  price: number;
  unit: string;
  costPrice?: number;
  isReturned?: boolean;
}

export type TransactionType = 'sale' | 'expense' | 'credit_collection';
export type PaymentMethod = 'cash' | 'online' | 'credit';
export type TransactionStatus = 'pending' | 'collected' | 'completed';

export interface Transaction {
  id: string;
  userId: string;
  type: TransactionType;
  amount: number;
  date: string;
  note: string;
  customerName?: string;
  customerMobile?: string;
  customerId?: string;
  category?: string; // For expenses
  items?: TransactionItem[]; // For sales
  discount?: number; // Total discount in Rs
  gstPercentage?: number;
  gstAmount?: number;
  paymentMethod?: PaymentMethod;
  status?: TransactionStatus;
  collectedDate?: string;
  collectedMethod?: 'cash' | 'online';
  isReturned?: boolean;
  warrantyMonths?: number;
  source?: 'app' | 'device';
  isRecurring?: boolean;
  frequency?: 'weekly' | 'monthly' | 'yearly';
  nextRecurringDate?: string;
  createdAt?: any;
  updatedAt?: any;
}

export interface Customer {
  id: string;
  userId: string;
  numericId?: number;
  name: string;
  mobile: string;
  type?: 'customer' | 'vendor';
  totalSpent: number;
  creditAmount: number;
  creditLimit?: number | null;
  lastVisit: string;
  joinDate?: string;
}

export interface Banner {
  id: string;
  title: string;
  subtitle: string;
  color: string;
  image: string;
  actionButtonName?: string;
  redirectUrl?: string;
  createdAt: string;
}

export interface AdminSettings {
  totalUsers: number;
  lastUpdated: string;
}

export interface RawMaterial {
  id: string;
  userId: string;
  name: string;
  quantity: number; // The size/weight value e.g. 1
  unit: string;     // The unit e.g. "kg"
  stock: number;    // Number of items in stock
  minStock?: number;
  barcode?: string;
  costPrice?: number;
  createdAt?: any;
  updatedAt?: any;
}

export type Language = 'en' | 'hi' | 'bn' | 'mr' | 'as' | 'gu';

export type Tab = 'home' | 'sales' | 'inventory' | 'customers' | 'expenses' | 'reports' | 'settings' | 'bills';

export interface AppSettings {
  language: Language;
}
