import React, { createContext, useContext, useState, useCallback, useMemo, ReactNode, useEffect } from 'react';
import type { Area, Village, Customer, Loan, LedgerEvent, Payment, DashboardData } from './types';
import * as api from './api';
import { useAuth } from './auth';

interface AppContextValue {
  areas: Area[];
  isLoading: boolean;
  refreshAreas: () => Promise<void>;
  createArea: (name: string, isExisting: boolean, openingBalance: number) => Promise<Area>;
  deleteArea: (areaId: string) => Promise<void>;
  getVillages: (areaId: string) => Promise<Village[]>;
  createVillage: (areaId: string, name: string) => Promise<Village>;
  deleteVillage: (villageId: string) => Promise<void>;
  getCustomers: (areaId: string) => Promise<Customer[]>;
  getCustomer: (customerId: string) => Promise<Customer | null>;
  createCustomer: (
    villageId: string,
    areaId: string,
    name: string,
    phone: string,
    loanAmount: number,
    payableAmount: number,
    totalInstallments: number,
    alreadyPaidInstallments?: number,
    alreadyPaidAmount?: number,
    isOnboarding?: boolean
  ) => Promise<{ customer: Customer; loan: Loan }>;
  deleteCustomer: (customerId: string) => Promise<void>;
  getActiveLoan: (customerId: string) => Promise<Loan | null>;
  getAllLoans: (customerId: string) => Promise<Loan[]>;
  renewLoan: (
    customerId: string,
    areaId: string,
    villageId: string,
    loanAmount: number,
    payableAmount: number,
    totalInstallments: number
  ) => Promise<Loan>;
  recordPayment: (
    loanId: string,
    customerId: string,
    areaId: string,
    onlineAmount: number,
    offlineAmount: number
  ) => Promise<Payment>;
  addExpense: (areaId: string, description: string, amount: number) => Promise<void>;
  addCapital: (areaId: string, amount: number, description: string) => Promise<void>;
  getDashboard: (areaId: string, date?: string) => Promise<DashboardData>;
  getEvents: (areaId: string) => Promise<LedgerEvent[]>;
  getPayments: (customerId: string) => Promise<Payment[]>;
  getVillageById: (villageId: string) => Promise<Village | null>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth();
  const [areas, setAreas] = useState<Area[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const refreshAreas = useCallback(async () => {
    try {
      const a = await api.fetchAreas();
      setAreas(a);
    } catch (e) {
      console.log('Failed to fetch areas:', e);
    }
    setIsLoading(false);
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      refreshAreas();
    } else {
      setAreas([]);
      setIsLoading(false);
    }
  }, [isAuthenticated, refreshAreas]);

  const createAreaFn = useCallback(async (name: string, isExisting: boolean, openingBalance: number) => {
    const area = await api.createArea(name, isExisting, openingBalance);
    await refreshAreas();
    return area;
  }, [refreshAreas]);

  const deleteAreaFn = useCallback(async (areaId: string) => {
    await api.deleteArea(areaId);
    await refreshAreas();
  }, [refreshAreas]);

  const getVillages = useCallback(async (areaId: string) => {
    return api.fetchVillages(areaId);
  }, []);

  const createVillage = useCallback(async (areaId: string, name: string) => {
    return api.createVillage(areaId, name);
  }, []);

  const deleteVillage = useCallback(async (villageId: string) => {
    return api.deleteVillage(villageId);
  }, []);

  const getCustomers = useCallback(async (areaId: string) => {
    return api.fetchCustomersByArea(areaId);
  }, []);

  const getCustomer = useCallback(async (customerId: string) => {
    return api.fetchCustomer(customerId);
  }, []);

  const createCustomer = useCallback(async (
    villageId: string,
    areaId: string,
    name: string,
    phone: string,
    loanAmount: number,
    payableAmount: number,
    totalInstallments: number,
    alreadyPaidInstallments?: number,
    alreadyPaidAmount?: number,
    isOnboarding?: boolean
  ) => {
    return api.createCustomer({
      villageId,
      areaId,
      name,
      phone,
      loanAmount,
      payableAmount,
      totalInstallments,
      paidInstallments: alreadyPaidInstallments,
      paidAmount: alreadyPaidAmount,
      isOnboarding,
    });
  }, []);

  const deleteCustomer = useCallback(async (customerId: string) => {
    return api.deleteCustomer(customerId);
  }, []);

  const getActiveLoan = useCallback(async (customerId: string) => {
    return api.fetchActiveLoan(customerId);
  }, []);

  const getAllLoans = useCallback(async (customerId: string) => {
    return api.fetchAllLoans(customerId);
  }, []);

  const renewLoan = useCallback(async (
    customerId: string,
    areaId: string,
    villageId: string,
    loanAmount: number,
    payableAmount: number,
    totalInstallments: number
  ) => {
    return api.renewLoan({ customerId, areaId, villageId, loanAmount, payableAmount, totalInstallments });
  }, []);

  const recordPayment = useCallback(async (
    loanId: string,
    customerId: string,
    areaId: string,
    onlineAmount: number,
    offlineAmount: number
  ) => {
    return api.recordPayment({ loanId, customerId, areaId, onlineAmount, offlineAmount });
  }, []);

  const addExpenseFn = useCallback(async (areaId: string, description: string, amount: number) => {
    await api.addExpense(areaId, description, amount);
  }, []);

  const addCapitalFn = useCallback(async (areaId: string, amount: number, description: string) => {
    await api.addCapital(areaId, amount, description);
  }, []);

  const getDashboard = useCallback(async (areaId: string, date?: string) => {
    return api.fetchDashboard(areaId, date);
  }, []);

  const getEvents = useCallback(async (areaId: string) => {
    return api.fetchEvents(areaId);
  }, []);

  const getPayments = useCallback(async (customerId: string) => {
    return api.fetchPayments(customerId);
  }, []);

  const getVillageById = useCallback(async (villageId: string) => {
    return api.fetchVillageById(villageId);
  }, []);

  const value = useMemo(() => ({
    areas,
    isLoading,
    refreshAreas,
    createArea: createAreaFn,
    deleteArea: deleteAreaFn,
    getVillages,
    createVillage,
    deleteVillage,
    getCustomers,
    getCustomer,
    createCustomer,
    deleteCustomer,
    getActiveLoan,
    getAllLoans,
    renewLoan,
    recordPayment,
    addExpense: addExpenseFn,
    addCapital: addCapitalFn,
    getDashboard,
    getEvents,
    getPayments,
    getVillageById,
  }), [areas, isLoading, refreshAreas, createAreaFn, deleteAreaFn, getVillages, createVillage, deleteVillage, getCustomers, getCustomer, createCustomer, deleteCustomer, getActiveLoan, getAllLoans, renewLoan, recordPayment, addExpenseFn, addCapitalFn, getDashboard, getEvents, getPayments, getVillageById]);

  return (
    <AppContext.Provider value={value}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within AppProvider');
  return context;
}
