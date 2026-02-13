import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import type {
  Account,
  Area,
  Village,
  Customer,
  Loan,
  LedgerEvent,
  Payment,
  Expense,
  CapitalEntry,
  EventType,
  DashboardData,
} from './types';

const KEYS = {
  ACCOUNT: 'finance_account',
  AREAS: 'finance_areas',
  VILLAGES: 'finance_villages',
  CUSTOMERS: 'finance_customers',
  LOANS: 'finance_loans',
  EVENTS: 'finance_events',
  PAYMENTS: 'finance_payments',
  EXPENSES: 'finance_expenses',
  CAPITAL: 'finance_capital',
  IS_LOGGED_IN: 'finance_logged_in',
};

function generateId(): string {
  return Crypto.randomUUID();
}

function todayString(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

async function getItems<T>(key: string): Promise<T[]> {
  const data = await AsyncStorage.getItem(key);
  return data ? JSON.parse(data) : [];
}

async function setItems<T>(key: string, items: T[]): Promise<void> {
  await AsyncStorage.setItem(key, JSON.stringify(items));
}

export async function getAccount(): Promise<Account | null> {
  const data = await AsyncStorage.getItem(KEYS.ACCOUNT);
  return data ? JSON.parse(data) : null;
}

export async function createAccount(name: string, ownerName: string, pin: string): Promise<Account> {
  const account: Account = {
    id: generateId(),
    name,
    ownerName,
    pin,
    createdAt: new Date().toISOString(),
  };
  await AsyncStorage.setItem(KEYS.ACCOUNT, JSON.stringify(account));
  return account;
}

export async function verifyPin(pin: string): Promise<boolean> {
  const account = await getAccount();
  return account?.pin === pin;
}

export async function setLoggedIn(value: boolean): Promise<void> {
  await AsyncStorage.setItem(KEYS.IS_LOGGED_IN, JSON.stringify(value));
}

export async function isLoggedIn(): Promise<boolean> {
  const data = await AsyncStorage.getItem(KEYS.IS_LOGGED_IN);
  return data ? JSON.parse(data) : false;
}

export async function getAreas(): Promise<Area[]> {
  return getItems<Area>(KEYS.AREAS);
}

export async function createArea(
  accountId: string,
  name: string,
  isExisting: boolean,
  openingBalance: number
): Promise<Area> {
  const areas = await getAreas();
  const area: Area = {
    id: generateId(),
    accountId,
    name,
    isExisting,
    openingBalance,
    createdAt: new Date().toISOString(),
  };
  areas.push(area);
  await setItems(KEYS.AREAS, areas);

  if (isExisting && openingBalance > 0) {
    await addEvent({
      type: 'ONBOARDING_BALANCE',
      areaId: area.id,
      data: { amount: openingBalance, description: 'Opening balance (BF)' },
    });
  }

  return area;
}

export async function deleteArea(areaId: string): Promise<void> {
  const areas = await getAreas();
  await setItems(KEYS.AREAS, areas.filter(a => a.id !== areaId));

  const villages = await getVillages(areaId);
  for (const v of villages) {
    await deleteVillage(v.id);
  }

  const events = await getEvents();
  await setItems(KEYS.EVENTS, events.filter(e => e.areaId !== areaId));

  const expenses = await getExpenses(areaId);
  await setItems(KEYS.EXPENSES, (await getItems<Expense>(KEYS.EXPENSES)).filter(e => e.areaId !== areaId));

  const capital = await getItems<CapitalEntry>(KEYS.CAPITAL);
  await setItems(KEYS.CAPITAL, capital.filter(c => c.areaId !== areaId));
}

export async function getVillages(areaId: string): Promise<Village[]> {
  const villages = await getItems<Village>(KEYS.VILLAGES);
  return villages.filter(v => v.areaId === areaId);
}

export async function getAllVillages(): Promise<Village[]> {
  return getItems<Village>(KEYS.VILLAGES);
}

export async function createVillage(areaId: string, name: string): Promise<Village> {
  const villages = await getItems<Village>(KEYS.VILLAGES);
  const village: Village = {
    id: generateId(),
    areaId,
    name,
    createdAt: new Date().toISOString(),
  };
  villages.push(village);
  await setItems(KEYS.VILLAGES, villages);
  return village;
}

export async function deleteVillage(villageId: string): Promise<void> {
  const villages = await getItems<Village>(KEYS.VILLAGES);
  await setItems(KEYS.VILLAGES, villages.filter(v => v.id !== villageId));

  const customers = await getItems<Customer>(KEYS.CUSTOMERS);
  const villageCustomers = customers.filter(c => c.villageId === villageId);
  await setItems(KEYS.CUSTOMERS, customers.filter(c => c.villageId !== villageId));

  for (const cust of villageCustomers) {
    const loans = await getItems<Loan>(KEYS.LOANS);
    await setItems(KEYS.LOANS, loans.filter(l => l.customerId !== cust.id));

    const payments = await getItems<Payment>(KEYS.PAYMENTS);
    await setItems(KEYS.PAYMENTS, payments.filter(p => p.customerId !== cust.id));
  }
}

export async function getCustomers(areaId: string): Promise<Customer[]> {
  const customers = await getItems<Customer>(KEYS.CUSTOMERS);
  return customers.filter(c => c.areaId === areaId);
}

export async function getCustomersByVillage(villageId: string): Promise<Customer[]> {
  const customers = await getItems<Customer>(KEYS.CUSTOMERS);
  return customers.filter(c => c.villageId === villageId);
}

export async function getCustomer(customerId: string): Promise<Customer | null> {
  const customers = await getItems<Customer>(KEYS.CUSTOMERS);
  return customers.find(c => c.id === customerId) || null;
}

export async function getNextSerialNumber(villageId: string): Promise<number> {
  const customers = await getCustomersByVillage(villageId);
  if (customers.length === 0) return 1;
  return Math.max(...customers.map(c => c.serialNumber)) + 1;
}

export async function createCustomer(
  villageId: string,
  areaId: string,
  name: string,
  phone: string,
  loanAmount: number,
  payableAmount: number,
  totalInstallments: number,
  alreadyPaidInstallments: number = 0,
  alreadyPaidAmount: number = 0,
  isOnboarding: boolean = false
): Promise<{ customer: Customer; loan: Loan }> {
  const serialNumber = await getNextSerialNumber(villageId);

  const customer: Customer = {
    id: generateId(),
    villageId,
    areaId,
    name,
    phone,
    serialNumber,
    createdAt: new Date().toISOString(),
  };

  const customers = await getItems<Customer>(KEYS.CUSTOMERS);
  customers.push(customer);
  await setItems(KEYS.CUSTOMERS, customers);

  const loan: Loan = {
    id: generateId(),
    customerId: customer.id,
    areaId,
    villageId,
    loanAmount,
    payableAmount,
    totalInstallments,
    paidInstallments: alreadyPaidInstallments,
    paidAmount: alreadyPaidAmount,
    isRenewal: false,
    isCompleted: alreadyPaidAmount >= payableAmount,
    createdAt: new Date().toISOString(),
  };

  const loans = await getItems<Loan>(KEYS.LOANS);
  loans.push(loan);
  await setItems(KEYS.LOANS, loans);

  if (!isOnboarding) {
    await addEvent({
      type: 'NEW_LOAN',
      areaId,
      data: {
        customerId: customer.id,
        customerName: name,
        loanId: loan.id,
        loanAmount,
        payableAmount,
        totalInstallments,
        villageName: (await getVillageById(villageId))?.name || '',
      },
    });
  }

  return { customer, loan };
}

export async function deleteCustomer(customerId: string): Promise<void> {
  const customers = await getItems<Customer>(KEYS.CUSTOMERS);
  await setItems(KEYS.CUSTOMERS, customers.filter(c => c.id !== customerId));

  const loans = await getItems<Loan>(KEYS.LOANS);
  await setItems(KEYS.LOANS, loans.filter(l => l.customerId !== customerId));

  const payments = await getItems<Payment>(KEYS.PAYMENTS);
  await setItems(KEYS.PAYMENTS, payments.filter(p => p.customerId !== customerId));
}

export async function getVillageById(villageId: string): Promise<Village | null> {
  const villages = await getItems<Village>(KEYS.VILLAGES);
  return villages.find(v => v.id === villageId) || null;
}

export async function getActiveLoan(customerId: string): Promise<Loan | null> {
  const loans = await getItems<Loan>(KEYS.LOANS);
  const customerLoans = loans.filter(l => l.customerId === customerId && !l.isCompleted);
  return customerLoans.length > 0 ? customerLoans[customerLoans.length - 1] : null;
}

export async function getAllLoans(customerId: string): Promise<Loan[]> {
  const loans = await getItems<Loan>(KEYS.LOANS);
  return loans.filter(l => l.customerId === customerId).sort((a, b) =>
    new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export async function getLoansByArea(areaId: string): Promise<Loan[]> {
  const loans = await getItems<Loan>(KEYS.LOANS);
  return loans.filter(l => l.areaId === areaId);
}

export async function renewLoan(
  customerId: string,
  areaId: string,
  villageId: string,
  loanAmount: number,
  payableAmount: number,
  totalInstallments: number
): Promise<Loan> {
  const loan: Loan = {
    id: generateId(),
    customerId,
    areaId,
    villageId,
    loanAmount,
    payableAmount,
    totalInstallments,
    paidInstallments: 0,
    paidAmount: 0,
    isRenewal: true,
    isCompleted: false,
    createdAt: new Date().toISOString(),
  };

  const loans = await getItems<Loan>(KEYS.LOANS);
  loans.push(loan);
  await setItems(KEYS.LOANS, loans);

  const customer = await getCustomer(customerId);

  await addEvent({
    type: 'RENEW_LOAN',
    areaId,
    data: {
      customerId,
      customerName: customer?.name || '',
      loanId: loan.id,
      loanAmount,
      payableAmount,
      totalInstallments,
    },
  });

  return loan;
}

export async function recordPayment(
  loanId: string,
  customerId: string,
  areaId: string,
  onlineAmount: number,
  offlineAmount: number
): Promise<Payment> {
  const loans = await getItems<Loan>(KEYS.LOANS);
  const loanIndex = loans.findIndex(l => l.id === loanId);
  if (loanIndex === -1) throw new Error('Loan not found');

  const loan = loans[loanIndex];
  const totalPayment = onlineAmount + offlineAmount;

  loan.paidAmount += totalPayment;
  loan.paidInstallments += 1;

  if (loan.paidAmount >= loan.payableAmount) {
    loan.isCompleted = true;
  }

  loans[loanIndex] = loan;
  await setItems(KEYS.LOANS, loans);

  const payment: Payment = {
    id: generateId(),
    loanId,
    customerId,
    areaId,
    onlineAmount,
    offlineAmount,
    totalAmount: totalPayment,
    installmentNumber: loan.paidInstallments,
    timestamp: new Date().toISOString(),
  };

  const payments = await getItems<Payment>(KEYS.PAYMENTS);
  payments.push(payment);
  await setItems(KEYS.PAYMENTS, payments);

  const customer = await getCustomer(customerId);

  await addEvent({
    type: 'INSTALLMENT_PAYMENT',
    areaId,
    data: {
      customerId,
      customerName: customer?.name || '',
      loanId,
      onlineAmount,
      offlineAmount,
      totalAmount: totalPayment,
      installmentNumber: loan.paidInstallments,
      remainingAmount: loan.payableAmount - loan.paidAmount,
    },
  });

  return payment;
}

export async function addExpense(
  areaId: string,
  description: string,
  amount: number
): Promise<Expense> {
  const expense: Expense = {
    id: generateId(),
    areaId,
    description,
    amount,
    timestamp: new Date().toISOString(),
  };

  const expenses = await getItems<Expense>(KEYS.EXPENSES);
  expenses.push(expense);
  await setItems(KEYS.EXPENSES, expenses);

  await addEvent({
    type: 'EXPENSE',
    areaId,
    data: { description, amount },
  });

  return expense;
}

export async function getExpenses(areaId: string): Promise<Expense[]> {
  const expenses = await getItems<Expense>(KEYS.EXPENSES);
  return expenses.filter(e => e.areaId === areaId);
}

export async function addCapital(
  areaId: string,
  amount: number,
  description: string
): Promise<CapitalEntry> {
  const entry: CapitalEntry = {
    id: generateId(),
    areaId,
    amount,
    description,
    timestamp: new Date().toISOString(),
  };

  const capital = await getItems<CapitalEntry>(KEYS.CAPITAL);
  capital.push(entry);
  await setItems(KEYS.CAPITAL, capital);

  await addEvent({
    type: 'CAPITAL_ADDED',
    areaId,
    data: { amount, description },
  });

  return entry;
}

export async function getCapital(areaId: string): Promise<CapitalEntry[]> {
  const capital = await getItems<CapitalEntry>(KEYS.CAPITAL);
  return capital.filter(c => c.areaId === areaId);
}

async function addEvent(params: { type: EventType; areaId: string; data: Record<string, unknown> }): Promise<LedgerEvent> {
  const event: LedgerEvent = {
    id: generateId(),
    type: params.type,
    areaId: params.areaId,
    data: params.data,
    timestamp: new Date().toISOString(),
  };

  const events = await getItems<LedgerEvent>(KEYS.EVENTS);
  events.push(event);
  await setItems(KEYS.EVENTS, events);

  return event;
}

export async function getEvents(areaId?: string): Promise<LedgerEvent[]> {
  const events = await getItems<LedgerEvent>(KEYS.EVENTS);
  const filtered = areaId ? events.filter(e => e.areaId === areaId) : events;
  return filtered.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
}

export async function getEventsByDate(areaId: string, date: string): Promise<LedgerEvent[]> {
  const events = await getEvents(areaId);
  return events.filter(e => e.timestamp.startsWith(date));
}

export async function getEventsByType(areaId: string, type: EventType): Promise<LedgerEvent[]> {
  const events = await getEvents(areaId);
  return events.filter(e => e.type === type);
}

export async function calculateDashboard(areaId: string, date?: string): Promise<DashboardData> {
  const targetDate = date || todayString();
  const area = (await getAreas()).find(a => a.id === areaId);
  const openingBalance = area?.openingBalance || 0;

  const events = await getEvents(areaId);
  const dateEvents = events.filter(e => e.timestamp.startsWith(targetDate));

  let totalGiven = 0;
  let totalCollectedOnline = 0;
  let totalCollectedOffline = 0;
  let vk = 0;
  let expenses = 0;
  let capitalAdded = 0;

  for (const event of dateEvents) {
    switch (event.type) {
      case 'NEW_LOAN':
      case 'RENEW_LOAN':
        totalGiven += (event.data.loanAmount as number) || 0;
        vk += ((event.data.payableAmount as number) || 0) - ((event.data.loanAmount as number) || 0);
        break;
      case 'INSTALLMENT_PAYMENT':
        totalCollectedOnline += (event.data.onlineAmount as number) || 0;
        totalCollectedOffline += (event.data.offlineAmount as number) || 0;
        break;
      case 'EXPENSE':
        expenses += (event.data.amount as number) || 0;
        break;
      case 'CAPITAL_ADDED':
        capitalAdded += (event.data.amount as number) || 0;
        break;
    }
  }

  const totalCollected = totalCollectedOnline + totalCollectedOffline;
  const closingBalance = openingBalance + totalCollected + capitalAdded - totalGiven - expenses;

  return {
    openingBalance,
    totalGiven,
    totalCollectedOnline,
    totalCollectedOffline,
    totalCollected,
    vk,
    expenses,
    capitalAdded,
    closingBalance,
  };
}

export async function getPayments(customerId: string): Promise<Payment[]> {
  const payments = await getItems<Payment>(KEYS.PAYMENTS);
  return payments
    .filter(p => p.customerId === customerId)
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
}

export async function getPaymentsByArea(areaId: string): Promise<Payment[]> {
  const payments = await getItems<Payment>(KEYS.PAYMENTS);
  return payments
    .filter(p => p.areaId === areaId)
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
}
