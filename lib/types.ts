export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: string;
}

export interface AuthBusiness {
  id: string;
  name: string;
}

export interface Area {
  id: string;
  businessId: string;
  name: string;
  isExisting: boolean;
  openingBalance: string;
  createdAt: string;
}

export interface Village {
  id: string;
  areaId: string;
  businessId: string;
  name: string;
  createdAt: string;
}

export interface Customer {
  id: string;
  villageId: string;
  areaId: string;
  businessId: string;
  name: string;
  phone: string;
  serialNumber: number;
  createdAt: string;
}

export interface Loan {
  id: string;
  customerId: string;
  areaId: string;
  villageId: string;
  businessId: string;
  loanAmount: string;
  payableAmount: string;
  totalInstallments: number;
  paidInstallments: number;
  paidAmount: string;
  isRenewal: boolean;
  isCompleted: boolean;
  createdAt: string;
}

export interface Payment {
  id: string;
  loanId: string;
  customerId: string;
  areaId: string;
  businessId: string;
  paymentMode: string;
  onlineAmount: string;
  offlineAmount: string;
  totalAmount: string;
  installmentNumber: number;
  timestamp: string;
}

export interface LedgerEvent {
  id: string;
  type: string;
  areaId: string;
  businessId: string;
  data: Record<string, unknown>;
  timestamp: string;
}

export interface DashboardData {
  openingBalance: number;
  totalGiven: number;
  totalCollectedOnline: number;
  totalCollectedOffline: number;
  totalCollected: number;
  vk: number;
  expenses: number;
  capitalAdded: number;
  closingBalance: number;
}
