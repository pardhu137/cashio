import { sql } from "drizzle-orm";
import {
  pgTable,
  text,
  varchar,
  integer,
  boolean,
  numeric,
  timestamp,
  uuid,
  jsonb,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const businesses = pgTable("businesses", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const users = pgTable("users", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: text("role").notNull().default("collector"),
  businessId: uuid("business_id").references(() => businesses.id).notNull(),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const areas = pgTable("areas", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  businessId: uuid("business_id").references(() => businesses.id).notNull(),
  name: text("name").notNull(),
  isExisting: boolean("is_existing").notNull().default(false),
  openingBalance: numeric("opening_balance", { precision: 12, scale: 2 }).notNull().default("0"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const villages = pgTable("villages", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  areaId: uuid("area_id").references(() => areas.id).notNull(),
  businessId: uuid("business_id").references(() => businesses.id).notNull(),
  name: text("name").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const customers = pgTable("customers", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  villageId: uuid("village_id").references(() => villages.id).notNull(),
  areaId: uuid("area_id").references(() => areas.id).notNull(),
  businessId: uuid("business_id").references(() => businesses.id).notNull(),
  name: text("name").notNull(),
  phone: text("phone").default(""),
  serialNumber: integer("serial_number").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const loans = pgTable("loans", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  customerId: uuid("customer_id").references(() => customers.id).notNull(),
  areaId: uuid("area_id").references(() => areas.id).notNull(),
  villageId: uuid("village_id").references(() => villages.id).notNull(),
  businessId: uuid("business_id").references(() => businesses.id).notNull(),
  loanAmount: numeric("loan_amount", { precision: 12, scale: 2 }).notNull(),
  payableAmount: numeric("payable_amount", { precision: 12, scale: 2 }).notNull(),
  totalInstallments: integer("total_installments").notNull(),
  paidInstallments: integer("paid_installments").notNull().default(0),
  paidAmount: numeric("paid_amount", { precision: 12, scale: 2 }).notNull().default("0"),
  isRenewal: boolean("is_renewal").notNull().default(false),
  isCompleted: boolean("is_completed").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const payments = pgTable("payments", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  loanId: uuid("loan_id").references(() => loans.id).notNull(),
  customerId: uuid("customer_id").references(() => customers.id).notNull(),
  areaId: uuid("area_id").references(() => areas.id).notNull(),
  businessId: uuid("business_id").references(() => businesses.id).notNull(),
  paymentMode: text("payment_mode").notNull().default("offline"),
  onlineAmount: numeric("online_amount", { precision: 12, scale: 2 }).notNull().default("0"),
  offlineAmount: numeric("offline_amount", { precision: 12, scale: 2 }).notNull().default("0"),
  totalAmount: numeric("total_amount", { precision: 12, scale: 2 }).notNull(),
  installmentNumber: integer("installment_number").notNull(),
  timestamp: timestamp("timestamp").defaultNow().notNull(),
});

export const expenses = pgTable("expenses", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  areaId: uuid("area_id").references(() => areas.id).notNull(),
  businessId: uuid("business_id").references(() => businesses.id).notNull(),
  description: text("description").notNull(),
  amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
  timestamp: timestamp("timestamp").defaultNow().notNull(),
});

export const capitalEntries = pgTable("capital_entries", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  areaId: uuid("area_id").references(() => areas.id).notNull(),
  businessId: uuid("business_id").references(() => businesses.id).notNull(),
  amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
  description: text("description").notNull().default("Capital added"),
  timestamp: timestamp("timestamp").defaultNow().notNull(),
});

export const ledgerEvents = pgTable("ledger_events", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  type: text("type").notNull(),
  areaId: uuid("area_id").references(() => areas.id).notNull(),
  businessId: uuid("business_id").references(() => businesses.id).notNull(),
  data: jsonb("data").notNull().default({}),
  timestamp: timestamp("timestamp").defaultNow().notNull(),
});

export const registerSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  password: z.string().min(4),
  businessName: z.string().min(1),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export type Business = typeof businesses.$inferSelect;
export type User = typeof users.$inferSelect;
export type Area = typeof areas.$inferSelect;
export type Village = typeof villages.$inferSelect;
export type Customer = typeof customers.$inferSelect;
export type Loan = typeof loans.$inferSelect;
export type Payment = typeof payments.$inferSelect;
export type Expense = typeof expenses.$inferSelect;
export type CapitalEntry = typeof capitalEntries.$inferSelect;
export type LedgerEvent = typeof ledgerEvents.$inferSelect;
