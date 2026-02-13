import { eq, and, desc, sql, gte, lt } from "drizzle-orm";
import { db } from "./db";
import {
  businesses,
  users,
  areas,
  villages,
  customers,
  loans,
  payments,
  expenses,
  capitalEntries,
  ledgerEvents,
} from "@shared/schema";
import type {
  Business,
  User,
  Area,
  Village,
  Customer,
  Loan,
  Payment,
  Expense,
  CapitalEntry,
  LedgerEvent,
} from "@shared/schema";

export async function createBusiness(name: string): Promise<Business> {
  const [biz] = await db.insert(businesses).values({ name }).returning();
  return biz;
}

export async function getBusiness(id: string): Promise<Business | undefined> {
  const [biz] = await db.select().from(businesses).where(eq(businesses.id, id));
  return biz;
}

export async function createUser(
  name: string,
  email: string,
  passwordHash: string,
  role: string,
  businessId: string
): Promise<User> {
  const [user] = await db
    .insert(users)
    .values({ name, email, passwordHash, role, businessId })
    .returning();
  return user;
}

export async function getUserByEmail(email: string): Promise<User | undefined> {
  const [user] = await db.select().from(users).where(eq(users.email, email));
  return user;
}

export async function getUserById(id: string): Promise<User | undefined> {
  const [user] = await db.select().from(users).where(eq(users.id, id));
  return user;
}

export async function getAreas(businessId: string): Promise<Area[]> {
  return db.select().from(areas).where(eq(areas.businessId, businessId)).orderBy(desc(areas.createdAt));
}

export async function getArea(id: string, businessId: string): Promise<Area | undefined> {
  const [area] = await db
    .select()
    .from(areas)
    .where(and(eq(areas.id, id), eq(areas.businessId, businessId)));
  return area;
}

export async function createArea(
  businessId: string,
  name: string,
  isExisting: boolean,
  openingBalance: number
): Promise<Area> {
  const [area] = await db
    .insert(areas)
    .values({
      businessId,
      name,
      isExisting,
      openingBalance: String(openingBalance),
    })
    .returning();

  if (isExisting && openingBalance > 0) {
    await addEvent(area.id, businessId, "ONBOARDING_BALANCE", {
      amount: openingBalance,
      description: "Opening balance (BF)",
    });
  }

  return area;
}

export async function deleteArea(id: string, businessId: string): Promise<void> {
  await db.delete(ledgerEvents).where(and(eq(ledgerEvents.areaId, id), eq(ledgerEvents.businessId, businessId)));
  await db.delete(capitalEntries).where(and(eq(capitalEntries.areaId, id), eq(capitalEntries.businessId, businessId)));
  await db.delete(expenses).where(and(eq(expenses.areaId, id), eq(expenses.businessId, businessId)));
  await db.delete(payments).where(and(eq(payments.areaId, id), eq(payments.businessId, businessId)));
  await db.delete(loans).where(and(eq(loans.areaId, id), eq(loans.businessId, businessId)));
  await db.delete(customers).where(and(eq(customers.areaId, id), eq(customers.businessId, businessId)));
  await db.delete(villages).where(and(eq(villages.areaId, id), eq(villages.businessId, businessId)));
  await db.delete(areas).where(and(eq(areas.id, id), eq(areas.businessId, businessId)));
}

export async function getVillages(areaId: string, businessId: string): Promise<Village[]> {
  return db
    .select()
    .from(villages)
    .where(and(eq(villages.areaId, areaId), eq(villages.businessId, businessId)))
    .orderBy(villages.createdAt);
}

export async function createVillage(areaId: string, businessId: string, name: string): Promise<Village> {
  const [village] = await db
    .insert(villages)
    .values({ areaId, businessId, name })
    .returning();
  return village;
}

export async function deleteVillage(id: string, businessId: string): Promise<void> {
  const villageCustomers = await db
    .select()
    .from(customers)
    .where(and(eq(customers.villageId, id), eq(customers.businessId, businessId)));

  for (const c of villageCustomers) {
    await db.delete(payments).where(eq(payments.customerId, c.id));
    await db.delete(loans).where(eq(loans.customerId, c.id));
  }
  await db.delete(customers).where(and(eq(customers.villageId, id), eq(customers.businessId, businessId)));
  await db.delete(villages).where(and(eq(villages.id, id), eq(villages.businessId, businessId)));
}

export async function getCustomersByArea(areaId: string, businessId: string): Promise<Customer[]> {
  return db
    .select()
    .from(customers)
    .where(and(eq(customers.areaId, areaId), eq(customers.businessId, businessId)))
    .orderBy(customers.serialNumber);
}

export async function getCustomersByVillage(villageId: string, businessId: string): Promise<Customer[]> {
  return db
    .select()
    .from(customers)
    .where(and(eq(customers.villageId, villageId), eq(customers.businessId, businessId)))
    .orderBy(customers.serialNumber);
}

export async function getCustomer(id: string, businessId: string): Promise<Customer | undefined> {
  const [c] = await db
    .select()
    .from(customers)
    .where(and(eq(customers.id, id), eq(customers.businessId, businessId)));
  return c;
}

export async function getNextSerialNumber(villageId: string): Promise<number> {
  const result = await db
    .select({ max: sql<number>`COALESCE(MAX(${customers.serialNumber}), 0)` })
    .from(customers)
    .where(eq(customers.villageId, villageId));
  return (result[0]?.max || 0) + 1;
}

export async function createCustomer(
  villageId: string,
  areaId: string,
  businessId: string,
  name: string,
  phone: string,
  loanAmount: number,
  payableAmount: number,
  totalInstallments: number,
  paidInstallments: number = 0,
  paidAmount: number = 0,
  isOnboarding: boolean = false
): Promise<{ customer: Customer; loan: Loan }> {
  const serialNumber = await getNextSerialNumber(villageId);

  const [customer] = await db
    .insert(customers)
    .values({ villageId, areaId, businessId, name, phone, serialNumber })
    .returning();

  const isCompleted = paidAmount >= payableAmount;

  const [loan] = await db
    .insert(loans)
    .values({
      customerId: customer.id,
      areaId,
      villageId,
      businessId,
      loanAmount: String(loanAmount),
      payableAmount: String(payableAmount),
      totalInstallments,
      paidInstallments,
      paidAmount: String(paidAmount),
      isRenewal: false,
      isCompleted,
    })
    .returning();

  if (!isOnboarding) {
    await addEvent(areaId, businessId, "NEW_LOAN", {
      customerId: customer.id,
      customerName: name,
      loanId: loan.id,
      loanAmount,
      payableAmount,
      totalInstallments,
    });
  }

  return { customer, loan };
}

export async function deleteCustomer(id: string, businessId: string): Promise<void> {
  await db.delete(payments).where(and(eq(payments.customerId, id), eq(payments.businessId, businessId)));
  await db.delete(loans).where(and(eq(loans.customerId, id), eq(loans.businessId, businessId)));
  await db.delete(customers).where(and(eq(customers.id, id), eq(customers.businessId, businessId)));
}

export async function getActiveLoan(customerId: string): Promise<Loan | undefined> {
  const [loan] = await db
    .select()
    .from(loans)
    .where(and(eq(loans.customerId, customerId), eq(loans.isCompleted, false)))
    .orderBy(desc(loans.createdAt))
    .limit(1);
  return loan;
}

export async function getAllLoans(customerId: string): Promise<Loan[]> {
  return db
    .select()
    .from(loans)
    .where(eq(loans.customerId, customerId))
    .orderBy(desc(loans.createdAt));
}

export async function getLoansByArea(areaId: string, businessId: string): Promise<Loan[]> {
  return db
    .select()
    .from(loans)
    .where(and(eq(loans.areaId, areaId), eq(loans.businessId, businessId)));
}

export async function renewLoan(
  customerId: string,
  areaId: string,
  villageId: string,
  businessId: string,
  loanAmount: number,
  payableAmount: number,
  totalInstallments: number
): Promise<Loan> {
  const [loan] = await db
    .insert(loans)
    .values({
      customerId,
      areaId,
      villageId,
      businessId,
      loanAmount: String(loanAmount),
      payableAmount: String(payableAmount),
      totalInstallments,
      paidInstallments: 0,
      paidAmount: "0",
      isRenewal: true,
      isCompleted: false,
    })
    .returning();

  const customer = await getCustomer(customerId, businessId);

  await addEvent(areaId, businessId, "RENEW_LOAN", {
    customerId,
    customerName: customer?.name || "",
    loanId: loan.id,
    loanAmount,
    payableAmount,
    totalInstallments,
  });

  return loan;
}

export async function recordPayment(
  loanId: string,
  customerId: string,
  areaId: string,
  businessId: string,
  onlineAmount: number,
  offlineAmount: number
): Promise<Payment> {
  const [loan] = await db.select().from(loans).where(eq(loans.id, loanId));
  if (!loan) throw new Error("Loan not found");

  const totalPayment = onlineAmount + offlineAmount;
  const newPaid = Number(loan.paidAmount) + totalPayment;
  const newInstallments = loan.paidInstallments + 1;
  const isCompleted = newPaid >= Number(loan.payableAmount);

  await db
    .update(loans)
    .set({
      paidAmount: String(newPaid),
      paidInstallments: newInstallments,
      isCompleted,
    })
    .where(eq(loans.id, loanId));

  let paymentMode = "offline";
  if (onlineAmount > 0 && offlineAmount > 0) paymentMode = "mixed";
  else if (onlineAmount > 0) paymentMode = "online";

  const [payment] = await db
    .insert(payments)
    .values({
      loanId,
      customerId,
      areaId,
      businessId,
      paymentMode,
      onlineAmount: String(onlineAmount),
      offlineAmount: String(offlineAmount),
      totalAmount: String(totalPayment),
      installmentNumber: newInstallments,
    })
    .returning();

  const customer = await getCustomer(customerId, businessId);

  await addEvent(areaId, businessId, "INSTALLMENT_PAYMENT", {
    customerId,
    customerName: customer?.name || "",
    loanId,
    paymentMode,
    onlineAmount,
    offlineAmount,
    totalAmount: totalPayment,
    installmentNumber: newInstallments,
    remainingAmount: Number(loan.payableAmount) - newPaid,
  });

  return payment;
}

export async function addExpenseRecord(
  areaId: string,
  businessId: string,
  description: string,
  amount: number
): Promise<Expense> {
  const [expense] = await db
    .insert(expenses)
    .values({ areaId, businessId, description, amount: String(amount) })
    .returning();

  await addEvent(areaId, businessId, "EXPENSE", { description, amount });
  return expense;
}

export async function getExpensesByArea(areaId: string, businessId: string): Promise<Expense[]> {
  return db
    .select()
    .from(expenses)
    .where(and(eq(expenses.areaId, areaId), eq(expenses.businessId, businessId)));
}

export async function addCapitalRecord(
  areaId: string,
  businessId: string,
  amount: number,
  description: string
): Promise<CapitalEntry> {
  const [entry] = await db
    .insert(capitalEntries)
    .values({ areaId, businessId, amount: String(amount), description })
    .returning();

  await addEvent(areaId, businessId, "CAPITAL_ADDED", { amount, description });
  return entry;
}

export async function getCapitalByArea(areaId: string, businessId: string): Promise<CapitalEntry[]> {
  return db
    .select()
    .from(capitalEntries)
    .where(and(eq(capitalEntries.areaId, areaId), eq(capitalEntries.businessId, businessId)));
}

async function addEvent(
  areaId: string,
  businessId: string,
  type: string,
  data: Record<string, unknown>
): Promise<LedgerEvent> {
  const [event] = await db
    .insert(ledgerEvents)
    .values({ type, areaId, businessId, data })
    .returning();
  return event;
}

export async function getEvents(areaId: string, businessId: string): Promise<LedgerEvent[]> {
  return db
    .select()
    .from(ledgerEvents)
    .where(and(eq(ledgerEvents.areaId, areaId), eq(ledgerEvents.businessId, businessId)))
    .orderBy(desc(ledgerEvents.timestamp));
}

export async function getEventsByDate(
  areaId: string,
  businessId: string,
  dateStr: string
): Promise<LedgerEvent[]> {
  const startDate = new Date(dateStr + "T00:00:00");
  const endDate = new Date(dateStr + "T23:59:59.999");
  return db
    .select()
    .from(ledgerEvents)
    .where(
      and(
        eq(ledgerEvents.areaId, areaId),
        eq(ledgerEvents.businessId, businessId),
        gte(ledgerEvents.timestamp, startDate),
        lt(ledgerEvents.timestamp, new Date(endDate.getTime() + 1))
      )
    )
    .orderBy(desc(ledgerEvents.timestamp));
}

export async function calculateDashboard(
  areaId: string,
  businessId: string,
  dateStr: string
): Promise<{
  openingBalance: number;
  totalGiven: number;
  totalCollectedOnline: number;
  totalCollectedOffline: number;
  totalCollected: number;
  vk: number;
  expenses: number;
  capitalAdded: number;
  closingBalance: number;
}> {
  const area = await getArea(areaId, businessId);
  const openingBalance = Number(area?.openingBalance || 0);

  const dateEvents = await getEventsByDate(areaId, businessId, dateStr);

  let totalGiven = 0;
  let totalCollectedOnline = 0;
  let totalCollectedOffline = 0;
  let vk = 0;
  let expensesTotal = 0;
  let capitalAdded = 0;

  for (const event of dateEvents) {
    const data = event.data as Record<string, unknown>;
    switch (event.type) {
      case "NEW_LOAN":
      case "RENEW_LOAN":
        totalGiven += Number(data.loanAmount || 0);
        vk += Number(data.payableAmount || 0) - Number(data.loanAmount || 0);
        break;
      case "INSTALLMENT_PAYMENT":
        totalCollectedOnline += Number(data.onlineAmount || 0);
        totalCollectedOffline += Number(data.offlineAmount || 0);
        break;
      case "EXPENSE":
        expensesTotal += Number(data.amount || 0);
        break;
      case "CAPITAL_ADDED":
        capitalAdded += Number(data.amount || 0);
        break;
    }
  }

  const totalCollected = totalCollectedOnline + totalCollectedOffline;
  const closingBalance = openingBalance + totalCollected + capitalAdded - totalGiven - expensesTotal;

  return {
    openingBalance,
    totalGiven,
    totalCollectedOnline,
    totalCollectedOffline,
    totalCollected,
    vk,
    expenses: expensesTotal,
    capitalAdded,
    closingBalance,
  };
}

export async function getPaymentsByCustomer(customerId: string): Promise<Payment[]> {
  return db
    .select()
    .from(payments)
    .where(eq(payments.customerId, customerId))
    .orderBy(desc(payments.timestamp));
}

export async function getPaymentsByArea(areaId: string, businessId: string): Promise<Payment[]> {
  return db
    .select()
    .from(payments)
    .where(and(eq(payments.areaId, areaId), eq(payments.businessId, businessId)))
    .orderBy(desc(payments.timestamp));
}

export async function getVillageById(id: string): Promise<Village | undefined> {
  const [v] = await db.select().from(villages).where(eq(villages.id, id));
  return v;
}
