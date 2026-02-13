import { getApiUrl } from './query-client';
import { fetch } from 'expo/fetch';
import AsyncStorage from '@react-native-async-storage/async-storage';

const TOKEN_KEY = 'auth_token';

async function getToken(): Promise<string | null> {
  return AsyncStorage.getItem(TOKEN_KEY);
}

async function authFetch(path: string, options: RequestInit = {}): Promise<Response> {
  const token = await getToken();
  const baseUrl = getApiUrl();
  const url = new URL(path, baseUrl).toString();
  return fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });
}

export async function fetchAreas() {
  const res = await authFetch('/api/areas');
  if (!res.ok) throw new Error('Failed to fetch areas');
  return res.json();
}

export async function createArea(name: string, isExisting: boolean, openingBalance: number) {
  const res = await authFetch('/api/areas', {
    method: 'POST',
    body: JSON.stringify({ name, isExisting, openingBalance }),
  });
  if (!res.ok) throw new Error('Failed to create area');
  return res.json();
}

export async function deleteArea(areaId: string) {
  const res = await authFetch(`/api/areas/${areaId}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('Failed to delete area');
  return res.json();
}

export async function fetchVillages(areaId: string) {
  const res = await authFetch(`/api/areas/${areaId}/villages`);
  if (!res.ok) throw new Error('Failed to fetch villages');
  return res.json();
}

export async function createVillage(areaId: string, name: string) {
  const res = await authFetch(`/api/areas/${areaId}/villages`, {
    method: 'POST',
    body: JSON.stringify({ name }),
  });
  if (!res.ok) throw new Error('Failed to create village');
  return res.json();
}

export async function deleteVillage(villageId: string) {
  const res = await authFetch(`/api/villages/${villageId}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('Failed to delete village');
  return res.json();
}

export async function fetchCustomersByArea(areaId: string) {
  const res = await authFetch(`/api/areas/${areaId}/customers`);
  if (!res.ok) throw new Error('Failed to fetch customers');
  return res.json();
}

export async function fetchCustomer(id: string) {
  const res = await authFetch(`/api/customers/${id}`);
  if (!res.ok) throw new Error('Failed to fetch customer');
  return res.json();
}

export async function createCustomer(data: {
  villageId: string;
  areaId: string;
  name: string;
  phone: string;
  loanAmount: number;
  payableAmount: number;
  totalInstallments: number;
  paidInstallments?: number;
  paidAmount?: number;
  isOnboarding?: boolean;
}) {
  const res = await authFetch('/api/customers', {
    method: 'POST',
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('Failed to create customer');
  return res.json();
}

export async function deleteCustomer(id: string) {
  const res = await authFetch(`/api/customers/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('Failed to delete customer');
  return res.json();
}

export async function fetchActiveLoan(customerId: string) {
  const res = await authFetch(`/api/customers/${customerId}/active-loan`);
  if (!res.ok) throw new Error('Failed to fetch loan');
  return res.json();
}

export async function fetchAllLoans(customerId: string) {
  const res = await authFetch(`/api/customers/${customerId}/loans`);
  if (!res.ok) throw new Error('Failed to fetch loans');
  return res.json();
}

export async function renewLoan(data: {
  customerId: string;
  areaId: string;
  villageId: string;
  loanAmount: number;
  payableAmount: number;
  totalInstallments: number;
}) {
  const res = await authFetch('/api/loans/renew', {
    method: 'POST',
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('Failed to renew loan');
  return res.json();
}

export async function recordPayment(data: {
  loanId: string;
  customerId: string;
  areaId: string;
  onlineAmount: number;
  offlineAmount: number;
}) {
  const res = await authFetch('/api/payments', {
    method: 'POST',
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('Failed to record payment');
  return res.json();
}

export async function fetchPayments(customerId: string) {
  const res = await authFetch(`/api/customers/${customerId}/payments`);
  if (!res.ok) throw new Error('Failed to fetch payments');
  return res.json();
}

export async function addExpense(areaId: string, description: string, amount: number) {
  const res = await authFetch('/api/expenses', {
    method: 'POST',
    body: JSON.stringify({ areaId, description, amount }),
  });
  if (!res.ok) throw new Error('Failed to add expense');
  return res.json();
}

export async function addCapital(areaId: string, amount: number, description: string) {
  const res = await authFetch('/api/capital', {
    method: 'POST',
    body: JSON.stringify({ areaId, amount, description }),
  });
  if (!res.ok) throw new Error('Failed to add capital');
  return res.json();
}

export async function fetchDashboard(areaId: string, date?: string) {
  const params = date ? `?date=${date}` : '';
  const res = await authFetch(`/api/areas/${areaId}/dashboard${params}`);
  if (!res.ok) throw new Error('Failed to fetch dashboard');
  return res.json();
}

export async function fetchEvents(areaId: string) {
  const res = await authFetch(`/api/areas/${areaId}/events`);
  if (!res.ok) throw new Error('Failed to fetch events');
  return res.json();
}

export async function fetchVillageById(id: string) {
  const res = await authFetch(`/api/villages/${id}`);
  if (!res.ok) throw new Error('Failed to fetch village');
  return res.json();
}
