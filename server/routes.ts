import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "node:http";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import * as storage from "./storage";
import { registerSchema, loginSchema } from "@shared/schema";

const JWT_SECRET = process.env.SESSION_SECRET || "dev-secret-change-me";

interface AuthRequest extends Request {
  user?: { id: string; businessId: string; role: string };
}

function authMiddleware(req: AuthRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Not authenticated" });
  }
  const token = authHeader.slice(7);
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as {
      userId: string;
      businessId: string;
      role: string;
    };
    req.user = { id: decoded.userId, businessId: decoded.businessId, role: decoded.role };
    next();
  } catch {
    return res.status(401).json({ message: "Invalid token" });
  }
}

export async function registerRoutes(app: Express): Promise<Server> {
  app.post("/api/auth/register", async (req: Request, res: Response) => {
    try {
      const parsed = registerSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid input", errors: parsed.error.flatten() });
      }
      const { name, email, password, businessName } = parsed.data;

      const existing = await storage.getUserByEmail(email);
      if (existing) {
        return res.status(409).json({ message: "Email already registered" });
      }

      const passwordHash = await bcrypt.hash(password, 10);
      const business = await storage.createBusiness(businessName);
      const user = await storage.createUser(name, email, passwordHash, "owner", business.id);

      const token = jwt.sign(
        { userId: user.id, businessId: business.id, role: user.role },
        JWT_SECRET,
        { expiresIn: "30d" }
      );

      return res.json({
        token,
        user: { id: user.id, name: user.name, email: user.email, role: user.role },
        business: { id: business.id, name: business.name },
      });
    } catch (err) {
      console.error("Register error:", err);
      return res.status(500).json({ message: "Server error" });
    }
  });

  app.post("/api/auth/login", async (req: Request, res: Response) => {
    try {
      const parsed = loginSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid input" });
      }
      const { email, password } = parsed.data;

      const user = await storage.getUserByEmail(email);
      if (!user) {
        return res.status(401).json({ message: "Invalid credentials" });
      }
      if (!user.isActive) {
        return res.status(403).json({ message: "Account disabled" });
      }

      const valid = await bcrypt.compare(password, user.passwordHash);
      if (!valid) {
        return res.status(401).json({ message: "Invalid credentials" });
      }

      const business = await storage.getBusiness(user.businessId);

      const token = jwt.sign(
        { userId: user.id, businessId: user.businessId, role: user.role },
        JWT_SECRET,
        { expiresIn: "30d" }
      );

      return res.json({
        token,
        user: { id: user.id, name: user.name, email: user.email, role: user.role },
        business: { id: business?.id, name: business?.name },
      });
    } catch (err) {
      console.error("Login error:", err);
      return res.status(500).json({ message: "Server error" });
    }
  });

  app.get("/api/auth/me", authMiddleware as any, async (req: AuthRequest, res: Response) => {
    try {
      const user = await storage.getUserById(req.user!.id);
      if (!user) return res.status(404).json({ message: "User not found" });
      const business = await storage.getBusiness(user.businessId);
      return res.json({
        user: { id: user.id, name: user.name, email: user.email, role: user.role },
        business: { id: business?.id, name: business?.name },
      });
    } catch (err) {
      return res.status(500).json({ message: "Server error" });
    }
  });

  // Areas
  app.get("/api/areas", authMiddleware as any, async (req: AuthRequest, res: Response) => {
    const result = await storage.getAreas(req.user!.businessId);
    return res.json(result);
  });

  app.post("/api/areas", authMiddleware as any, async (req: AuthRequest, res: Response) => {
    const { name, isExisting, openingBalance } = req.body;
    const area = await storage.createArea(req.user!.businessId, name, isExisting, openingBalance || 0);
    return res.json(area);
  });

  app.delete("/api/areas/:id", authMiddleware as any, async (req: AuthRequest, res: Response) => {
    await storage.deleteArea(req.params.id, req.user!.businessId);
    return res.json({ success: true });
  });

  // Villages
  app.get("/api/areas/:areaId/villages", authMiddleware as any, async (req: AuthRequest, res: Response) => {
    const result = await storage.getVillages(req.params.areaId, req.user!.businessId);
    return res.json(result);
  });

  app.post("/api/areas/:areaId/villages", authMiddleware as any, async (req: AuthRequest, res: Response) => {
    const village = await storage.createVillage(req.params.areaId, req.user!.businessId, req.body.name);
    return res.json(village);
  });

  app.delete("/api/villages/:id", authMiddleware as any, async (req: AuthRequest, res: Response) => {
    await storage.deleteVillage(req.params.id, req.user!.businessId);
    return res.json({ success: true });
  });

  // Customers
  app.get("/api/areas/:areaId/customers", authMiddleware as any, async (req: AuthRequest, res: Response) => {
    const result = await storage.getCustomersByArea(req.params.areaId, req.user!.businessId);
    return res.json(result);
  });

  app.get("/api/customers/:id", authMiddleware as any, async (req: AuthRequest, res: Response) => {
    const customer = await storage.getCustomer(req.params.id, req.user!.businessId);
    if (!customer) return res.status(404).json({ message: "Customer not found" });
    return res.json(customer);
  });

  app.post("/api/customers", authMiddleware as any, async (req: AuthRequest, res: Response) => {
    const {
      villageId,
      areaId,
      name,
      phone,
      loanAmount,
      payableAmount,
      totalInstallments,
      paidInstallments,
      paidAmount,
      isOnboarding,
    } = req.body;
    const result = await storage.createCustomer(
      villageId,
      areaId,
      req.user!.businessId,
      name,
      phone || "",
      loanAmount,
      payableAmount,
      totalInstallments,
      paidInstallments || 0,
      paidAmount || 0,
      isOnboarding || false
    );
    return res.json(result);
  });

  app.delete("/api/customers/:id", authMiddleware as any, async (req: AuthRequest, res: Response) => {
    await storage.deleteCustomer(req.params.id, req.user!.businessId);
    return res.json({ success: true });
  });

  // Loans
  app.get("/api/customers/:id/loans", authMiddleware as any, async (req: AuthRequest, res: Response) => {
    const result = await storage.getAllLoans(req.params.id);
    return res.json(result);
  });

  app.get("/api/customers/:id/active-loan", authMiddleware as any, async (req: AuthRequest, res: Response) => {
    const loan = await storage.getActiveLoan(req.params.id);
    return res.json(loan || null);
  });

  app.post("/api/loans/renew", authMiddleware as any, async (req: AuthRequest, res: Response) => {
    const { customerId, areaId, villageId, loanAmount, payableAmount, totalInstallments } = req.body;
    const loan = await storage.renewLoan(
      customerId,
      areaId,
      villageId,
      req.user!.businessId,
      loanAmount,
      payableAmount,
      totalInstallments
    );
    return res.json(loan);
  });

  // Payments
  app.post("/api/payments", authMiddleware as any, async (req: AuthRequest, res: Response) => {
    const { loanId, customerId, areaId, onlineAmount, offlineAmount } = req.body;
    const payment = await storage.recordPayment(
      loanId,
      customerId,
      areaId,
      req.user!.businessId,
      onlineAmount || 0,
      offlineAmount || 0
    );
    return res.json(payment);
  });

  app.get("/api/customers/:id/payments", authMiddleware as any, async (req: AuthRequest, res: Response) => {
    const result = await storage.getPaymentsByCustomer(req.params.id);
    return res.json(result);
  });

  // Expenses
  app.post("/api/expenses", authMiddleware as any, async (req: AuthRequest, res: Response) => {
    const { areaId, description, amount } = req.body;
    const expense = await storage.addExpenseRecord(areaId, req.user!.businessId, description, amount);
    return res.json(expense);
  });

  // Capital
  app.post("/api/capital", authMiddleware as any, async (req: AuthRequest, res: Response) => {
    const { areaId, amount, description } = req.body;
    const entry = await storage.addCapitalRecord(areaId, req.user!.businessId, amount, description || "Capital added");
    return res.json(entry);
  });

  // Dashboard
  app.get("/api/areas/:areaId/dashboard", authMiddleware as any, async (req: AuthRequest, res: Response) => {
    const dateStr = (req.query.date as string) || todayString();
    const result = await storage.calculateDashboard(req.params.areaId, req.user!.businessId, dateStr);
    return res.json(result);
  });

  // Events/History
  app.get("/api/areas/:areaId/events", authMiddleware as any, async (req: AuthRequest, res: Response) => {
    const result = await storage.getEvents(req.params.areaId, req.user!.businessId);
    return res.json(result);
  });

  // Village by ID
  app.get("/api/villages/:id", authMiddleware as any, async (req: AuthRequest, res: Response) => {
    const village = await storage.getVillageById(req.params.id);
    return res.json(village || null);
  });

  const httpServer = createServer(app);
  return httpServer;
}

function todayString(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
