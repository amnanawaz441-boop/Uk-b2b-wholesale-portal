import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  INITIAL_ALERTS,
  INITIAL_AUDIT_LOGS,
  INITIAL_BUYERS,
  INITIAL_COPILOT_MESSAGES,
  INITIAL_LEADS,
  INITIAL_ORDERS,
  INITIAL_PRODUCTS,
  INITIAL_RMAS,
  INITIAL_USERS,
  INITIAL_WAREHOUSE_LOGS,
  INITIAL_WEBHOOKS,
} from '../data/seedData';
import {
  answerCeoCopilotQuery,
  calculateUnitPricing,
  runAgent1RiskProfiler,
  runAgent2RmaVerifier,
  runAgent3StockMonitor,
  runLeadQualificationAgent,
} from '../services/aiAgents';
import { formatGBP } from '../services/invoiceGenerator';
import { dispatchWebhook } from '../services/webhookService';
import {
  AlertItem,
  AuditCategory,
  AuditLog,
  BuyerAccount,
  CartItem,
  CopilotMessage,
  EmailNotification,
  Lead,
  Order,
  OrderItem,
  PaymentMode,
  Product,
  RmaClaim,
  RoleView,
  TeamRole,
  TeamUser,
  WarehouseLogEntry,
  WebhookConfig,
} from '../types/b2b';

interface KpiSummary {
  newCrmLeads: number;
  yesterdaysSales: number;
  netProfitAfterVat: number;
  approvedOrders: number;
  pendingApprovals: number;
  rejectedOrders: number;
}

interface B2BStoreContextValue {
  activeView: RoleView;
  setActiveView: (view: RoleView) => void;
  products: Product[];
  buyers: BuyerAccount[];
  activeBuyerId: string;
  setActiveBuyerId: (id: string) => void;
  activeBuyer: BuyerAccount;
  leads: Lead[];
  orders: Order[];
  rmas: RmaClaim[];
  users: TeamUser[];
  auditLogs: AuditLog[];
  alerts: AlertItem[];
  warehouseLogs: WarehouseLogEntry[];
  notifications: EmailNotification[];
  webhooks: WebhookConfig;
  setWebhooks: (next: WebhookConfig) => void;
  cart: CartItem[];
  kpis: KpiSummary;
  copilotMessages: CopilotMessage[];
  lastMonitorRun: string;

  // Actions
  submitLeadApplication: (input: {
    companyName: string;
    vatNumber: string;
    email: string;
    estimatedMonthlyVolume: number;
  }) => Promise<Lead>;
  addToCart: (productId: string, quantity: number, isPreOrder?: boolean) => void;
  updateCartQuantity: (productId: string, quantity: number) => void;
  toggleCartPreOrder: (productId: string, isPreOrder: boolean) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  toggleBuyerOverdueLock: (buyerId: string) => void;
  ceoUnlockBuyerCredit: (buyerId: string) => void;
  placeOrder: (paymentMode: PaymentMode) => Promise<Order | null>;
  submitRmaClaim: (input: {
    serialOrImei: string;
    reason: string;
  }) => Promise<RmaClaim>;
  approveAndDispatchOrder: (orderId: string, imeisByProduct: Record<string, string[]>) => Promise<void>;
  rejectOrder: (orderId: string, reason: string) => void;
  resolveRmaClaim: (rmaId: string, decision: 'Approved & Replaced' | 'Rejected', notes: string) => void;
  restockProduct: (productId: string, addedQty: number) => void;
  toggleClearanceDiscount: (productId: string) => void;
  generateAiWarehouseSummary: () => string;
  generateCeoEndOfDaySummary: () => string;
  addTeamUser: (name: string, email: string, role: TeamRole) => void;
  removeTeamUser: (userId: string) => void;
  acknowledgeAlert: (alertId: string) => void;
  triggerAgent3MonitorNow: () => void;
  askCeoCopilot: (question: string) => Promise<void>;
  dismissNotification: (id: string) => void;
}

const B2BStoreContext = createContext<B2BStoreContextValue | undefined>(undefined);

const makeId = (prefix: string) => `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

export function B2BStoreProvider({ children }: { children: React.ReactNode }) {
  const [activeView, setActiveView] = useState<RoleView>('lead-crm');
  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);
  const [buyers, setBuyers] = useState<BuyerAccount[]>(INITIAL_BUYERS);
  const [activeBuyerId, setActiveBuyerId] = useState<string>(INITIAL_BUYERS[0].id);
  const [leads, setLeads] = useState<Lead[]>(INITIAL_LEADS);
  const [orders, setOrders] = useState<Order[]>(INITIAL_ORDERS);
  const [rmas, setRmas] = useState<RmaClaim[]>(INITIAL_RMAS);
  const [users, setUsers] = useState<TeamUser[]>(INITIAL_USERS);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>(INITIAL_AUDIT_LOGS);
  const [alerts, setAlerts] = useState<AlertItem[]>(INITIAL_ALERTS);
  const [warehouseLogs, setWarehouseLogs] = useState<WarehouseLogEntry[]>(INITIAL_WAREHOUSE_LOGS);
  const [notifications, setNotifications] = useState<EmailNotification[]>([]);
  const [webhooks, setWebhooks] = useState<WebhookConfig>(INITIAL_WEBHOOKS);
  const [cart, setCart] = useState<CartItem[]>([
    { productId: 'prod-iphone15pm', quantity: 5, isPreOrder: false },
  ]);
  const [copilotMessages, setCopilotMessages] = useState<CopilotMessage[]>(INITIAL_COPILOT_MESSAGES);
  const [lastMonitorRun, setLastMonitorRun] = useState<string>(new Date().toISOString());

  const activeBuyer = useMemo(
    () => buyers.find((b) => b.id === activeBuyerId) || buyers[0],
    [buyers, activeBuyerId]
  );

  const appendAudit = useCallback(
    (
      actorType: 'AI Agent' | 'Human',
      actorName: string,
      action: string,
      details: string,
      category: AuditCategory
    ) => {
      const entry: AuditLog = {
        id: makeId('log'),
        timestamp: new Date().toISOString(),
        actorType,
        actorName,
        action,
        details,
        category,
      };
      setAuditLogs((prev) => [entry, ...prev]);
    },
    []
  );

  const pushAlert = useCallback(
    (alert: Omit<AlertItem, 'id' | 'timestamp' | 'acknowledged'>) => {
      const item: AlertItem = {
        ...alert,
        id: makeId('alrt'),
        timestamp: new Date().toISOString(),
        acknowledged: false,
      };
      setAlerts((prev) => [item, ...prev].slice(0, 30));
    },
    []
  );

  const pushNotification = useCallback(
    (to: string, subject: string, preview: string, channel: EmailNotification['channel']) => {
      const note: EmailNotification = {
        id: makeId('mail'),
        timestamp: new Date().toISOString(),
        to,
        subject,
        preview,
        channel,
      };
      setNotifications((prev) => [note, ...prev].slice(0, 8));
    },
    []
  );

  const dismissNotification = useCallback((id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  }, []);

  // Agent 3: Scheduled 1-Minute Stock & Dead-Stock Monitor
  const triggerAgent3MonitorNow = useCallback(() => {
    const result = runAgent3StockMonitor(products);
    setLastMonitorRun(new Date().toISOString());

    if (result.generatedAlerts.length > 0) {
      const summaryAlert: AlertItem = {
        id: makeId('alrt'),
        timestamp: new Date().toISOString(),
        sourceAgent: 'Agent 3 (1-Min Stock Monitor)',
        severity: result.outOfStockProducts.length > 0 ? 'critical' : 'warning',
        title: `1-Min Inventory Pulse: ${result.lowStockProducts.length} Low | ${result.outOfStockProducts.length} Out | ${result.deadStockProducts.length} Dead`,
        message: [
          result.lowStockProducts.length > 0
            ? `Low: ${result.lowStockProducts.map((p) => `${p.name} (${p.stock})`).join(', ')}`
            : null,
          result.outOfStockProducts.length > 0
            ? `Out: ${result.outOfStockProducts.map((p) => p.name).join(', ')}`
            : null,
          result.deadStockProducts.length > 0
            ? `Dead (>60d): ${result.deadStockProducts.map((p) => p.name).join(', ')}`
            : null,
        ]
          .filter(Boolean)
          .join(' • '),
        acknowledged: false,
      };
      setAlerts((prev) => [summaryAlert, ...prev].slice(0, 30));
      appendAudit(
        'AI Agent',
        'Agent 3 (Stock & Dead-Stock Monitor)',
        'Scheduled 1-Min Scan',
        summaryAlert.message,
        'Inventory'
      );
    }
  }, [products, appendAudit]);

  useEffect(() => {
    const timer = setInterval(() => {
      triggerAgent3MonitorNow();
    }, 60000);
    return () => clearInterval(timer);
  }, [triggerAgent3MonitorNow]);

  // Step 0: Lead Generation & Agentic CRM
  const submitLeadApplication = useCallback(
    async (input: {
      companyName: string;
      vatNumber: string;
      email: string;
      estimatedMonthlyVolume: number;
    }): Promise<Lead> => {
      const evalResult = runLeadQualificationAgent(input);
      const leadId = makeId('lead');
      let autoBuyerId: string | undefined;

      if (evalResult.isQualified) {
        autoBuyerId = makeId('buyer');
        const newBuyer: BuyerAccount = {
          id: autoBuyerId,
          companyName: input.companyName.trim(),
          vatNumber: input.vatNumber.replace(/\s+/g, '').toUpperCase(),
          email: input.email.trim(),
          creditLimit: evalResult.assignedCreditLimit,
          creditUsed: 0,
          pastOrdersCount: 0,
          onTimePaymentRate: 100,
          averageOrderValue: Math.max(2500, Math.round(input.estimatedMonthlyVolume / 4)),
          overdueLocked: false,
          overdueAmount: 0,
          createdAt: new Date().toISOString(),
        };
        setBuyers((prev) => [newBuyer, ...prev]);
        setActiveBuyerId(autoBuyerId);

        pushNotification(
          input.email,
          'ApexUK B2B Portal Login & Credit Approved',
          `Welcome ${input.companyName}! Your ${formatGBP(
            evalResult.assignedCreditLimit
          )} Net-30 trade account is now active in View 1.`,
          'Email (Resend/Gmail)'
        );

        pushAlert({
          sourceAgent: 'Lead Qualification Agent',
          severity: evalResult.score === 'Hot' ? 'success' : 'info',
          title: `${evalResult.score} CRM Lead Approved: ${input.companyName}`,
          message: evalResult.reason,
          relatedBuyerId: autoBuyerId,
        });
      } else {
        pushNotification(
          input.email,
          'ApexUK Trade Account Application Update',
          `Thank you for applying. We could not verify your UK VAT / trade eligibility at this time (${evalResult.reason}).`,
          'Email (Resend/Gmail)'
        );
      }

      const newLead: Lead = {
        id: leadId,
        companyName: input.companyName.trim(),
        vatNumber: input.vatNumber.replace(/\s+/g, '').toUpperCase(),
        email: input.email.trim(),
        estimatedMonthlyVolume: input.estimatedMonthlyVolume,
        status: evalResult.status,
        score: evalResult.score,
        assignedCreditLimit: evalResult.assignedCreditLimit,
        paymentTerms: evalResult.paymentTerms,
        qualificationReason: evalResult.reason,
        createdAt: new Date().toISOString(),
        autoBuyerId,
      };

      setLeads((prev) => [newLead, ...prev]);

      appendAudit(
        'AI Agent',
        'Lead Qualification Agent',
        `Lead ${evalResult.status}: ${newLead.companyName}`,
        evalResult.reason,
        'CRM'
      );

      const whRes = await dispatchWebhook(webhooks, 'lead_application', {
        lead: newLead,
        evaluation: evalResult,
      });
      if (whRes.dispatched) {
        appendAudit('AI Agent', 'Webhook Dispatcher', 'Lead Webhook Triggered', whRes.statusText, 'Webhook');
      }

      return newLead;
    },
    [webhooks, appendAudit, pushAlert, pushNotification]
  );

  // Cart Actions
  const addToCart = useCallback(
    (productId: string, quantity: number, isPreOrder = false) => {
      const product = products.find((p) => p.id === productId);
      if (!product) return;
      const safeQty = Math.max(product.moq, quantity);

      setCart((prev) => {
        const existing = prev.find((c) => c.productId === productId);
        if (existing) {
          return prev.map((c) =>
            c.productId === productId
              ? { ...c, quantity: c.quantity + safeQty, isPreOrder: isPreOrder || c.isPreOrder }
              : c
          );
        }
        return [...prev, { productId, quantity: safeQty, isPreOrder }];
      });
    },
    [products]
  );

  const updateCartQuantity = useCallback(
    (productId: string, quantity: number) => {
      const product = products.find((p) => p.id === productId);
      if (!product) return;
      const safeQty = Math.max(product.moq, quantity);
      setCart((prev) =>
        prev.map((c) => (c.productId === productId ? { ...c, quantity: safeQty } : c))
      );
    },
    [products]
  );

  const toggleCartPreOrder = useCallback((productId: string, isPreOrder: boolean) => {
    setCart((prev) =>
      prev.map((c) => (c.productId === productId ? { ...c, isPreOrder } : c))
    );
  }, []);

  const removeFromCart = useCallback((productId: string) => {
    setCart((prev) => prev.filter((c) => c.productId !== productId));
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  // Overdue Lock Simulation & CEO Unlock
  const toggleBuyerOverdueLock = useCallback(
    (buyerId: string) => {
      setBuyers((prev) =>
        prev.map((b) => {
          if (b.id !== buyerId) return b;
          const nextLock = !b.overdueLocked;
          appendAudit(
            'Human',
            'Demo Simulator',
            nextLock ? 'Overdue Lock Enabled' : 'Overdue Lock Cleared',
            `${b.companyName} overdue lock ${nextLock ? 'activated' : 'cleared'} for credit risk demo.`,
            'Risk'
          );
          if (nextLock) {
            pushAlert({
              sourceAgent: 'Agent 1 (Credit Guard)',
              severity: 'warning',
              title: `Overdue Lock Triggered: ${b.companyName}`,
              message: `Net-30/60 auto-locked due to overdue balance. CEO can approve & unlock from User Management.`,
              relatedBuyerId: b.id,
            });
          }
          return {
            ...b,
            overdueLocked: nextLock,
            overdueAmount: nextLock ? 1850 : 0,
          };
        })
      );
    },
    [appendAudit, pushAlert]
  );

  const ceoUnlockBuyerCredit = useCallback(
    (buyerId: string) => {
      const buyer = buyers.find((b) => b.id === buyerId);
      if (!buyer) return;
      setBuyers((prev) =>
        prev.map((b) =>
          b.id === buyerId ? { ...b, overdueLocked: false, overdueAmount: 0 } : b
        )
      );
      appendAudit(
        'Human',
        'CEO (Arthur Pendelton)',
        'Credit Override & Unlock',
        `CEO manually unlocked Net-30/60 terms for ${buyer.companyName}.`,
        'CEO'
      );
      pushAlert({
        sourceAgent: 'CEO Command Override',
        severity: 'success',
        title: `Credit Unlocked: ${buyer.companyName}`,
        message: `CEO approved and unlocked Net-30/60 trade terms for ${buyer.companyName}.`,
      });
      pushNotification(
        buyer.email,
        'Trade Credit Terms Unlocked by Management',
        `Your Net-30/60 facility has been unlocked by the CEO.`,
        'Email (Resend/Gmail)'
      );
    },
    [buyers, appendAudit, pushAlert, pushNotification]
  );

  // Place Order -> Webhook 1 + Agent 1
  const placeOrder = useCallback(
    async (requestedPaymentMode: PaymentMode): Promise<Order | null> => {
      if (cart.length === 0) return null;

      let subtotal = 0;
      let discountSavings = 0;
      let totalCost = 0;

      const orderItems: OrderItem[] = [];

      for (const item of cart) {
        const product = products.find((p) => p.id === item.productId);
        if (!product) continue;
        const pricing = calculateUnitPricing(product, item.quantity);
        const lineTotal = Number((pricing.unitPrice * item.quantity).toFixed(2));
        const baseLineTotal = Number((pricing.baseUnitPrice * item.quantity).toFixed(2));

        subtotal += lineTotal;
        discountSavings += Math.max(0, Number((baseLineTotal - lineTotal).toFixed(2)));
        totalCost += product.costPrice * item.quantity;

        orderItems.push({
          productId: product.id,
          sku: product.sku,
          productName: product.name,
          quantity: item.quantity,
          baseUnitPrice: pricing.baseUnitPrice,
          unitPrice: pricing.unitPrice,
          tierLabel: pricing.tierLabel,
          clearanceDiscountApplied: pricing.clearanceDiscountApplied,
          warrantyMonths: product.warrantyMonths,
          isPreOrder: item.isPreOrder || product.stock < item.quantity,
          assignedImeis: [],
        });
      }

      const serviceCharge = Number((subtotal > 5000 ? 45 : 25).toFixed(2));
      const vatAmount = Number(((subtotal + serviceCharge) * 0.2).toFixed(2));
      const totalAmount = Number((subtotal + serviceCharge + vatAmount).toFixed(2));
      const estimatedNetProfit = Number((subtotal + serviceCharge - totalCost).toFixed(2));

      const riskReport = runAgent1RiskProfiler(activeBuyer, totalAmount);

      const effectivePaymentMode: PaymentMode =
        activeBuyer.overdueLocked &&
        (requestedPaymentMode === 'Net-30' || requestedPaymentMode === 'Net-60')
          ? 'Advance'
          : requestedPaymentMode;

      const orderNumber = `UK-ORD-2026-${Math.floor(1000 + Math.random() * 8999)}`;
      const newOrder: Order = {
        id: makeId('ord'),
        orderNumber,
        buyerId: activeBuyer.id,
        buyerName: activeBuyer.companyName,
        buyerVat: activeBuyer.vatNumber,
        buyerEmail: activeBuyer.email,
        items: orderItems,
        subtotal: Number(subtotal.toFixed(2)),
        discountSavings: Number(discountSavings.toFixed(2)),
        serviceCharge,
        vatAmount,
        totalAmount,
        estimatedNetProfit,
        paymentMode: effectivePaymentMode,
        status: 'Pending Warehouse',
        riskReport,
        createdAt: new Date().toISOString(),
      };

      setOrders((prev) => [newOrder, ...prev]);
      setCart([]);

      if (riskReport.overdueLockTriggered) {
        pushAlert({
          sourceAgent: 'Agent 1 (Overdue Check)',
          severity: 'warning',
          title: `Overdue Lock Enforced on ${orderNumber}`,
          message: `${activeBuyer.companyName} attempted ${requestedPaymentMode}; auto-switched to Advance. CEO can approve & unlock.`,
          relatedBuyerId: activeBuyer.id,
        });
      }

      if (riskReport.anomalyDetected) {
        pushAlert({
          sourceAgent: 'Agent 1 (5x Anomaly Detector)',
          severity: 'critical',
          title: `🔴 RED ALERT: 5x Order Spike (${orderNumber})`,
          message: riskReport.anomalyDetails || `Unusual order volume ${formatGBP(totalAmount)}.`,
        });
      } else if (totalAmount >= 10000) {
        pushAlert({
          sourceAgent: 'Agent 1 (High-Value Deal)',
          severity: 'success',
          title: `High-Value Deal Queued: ${orderNumber}`,
          message: `${activeBuyer.companyName} submitted ${formatGBP(totalAmount)} (${effectivePaymentMode}).`,
        });
      }

      appendAudit(
        'AI Agent',
        'Agent 1 (Risk & Credit Profiler)',
        `Order ${orderNumber} Profiled`,
        `${riskReport.summaryBadge}${
          riskReport.anomalyDetected ? ' | 🔴 5x ANOMALY FLAGGED' : ''
        } | Queued for Warehouse approval.`,
        'Order'
      );

      const whRes = await dispatchWebhook(webhooks, 'new_order', {
        order: newOrder,
        riskReport,
      });
      if (whRes.dispatched) {
        appendAudit('AI Agent', 'Webhook 1 (New Order)', 'Webhook Dispatched', whRes.statusText, 'Webhook');
      }

      return newOrder;
    },
    [cart, products, activeBuyer, webhooks, appendAudit, pushAlert]
  );

  // Claim Warranty / RMA -> Webhook 4 + Agent 2
  const submitRmaClaim = useCallback(
    async (input: { serialOrImei: string; reason: string }): Promise<RmaClaim> => {
      const verification = runAgent2RmaVerifier(input.serialOrImei, activeBuyer.id, orders, products);
      const rmaNumber = `RMA-UK-${Math.floor(400 + Math.random() * 599)}`;

      const claim: RmaClaim = {
        id: makeId('rma'),
        rmaNumber,
        buyerId: activeBuyer.id,
        buyerName: activeBuyer.companyName,
        orderId: verification.matchedOrder?.id || 'unmatched',
        orderNumber: verification.matchedOrder?.orderNumber || 'Manual Lookup',
        productId: verification.matchedProduct?.id || 'unknown',
        productName: verification.matchedProduct?.name || 'Electronics Hardware (Manual Check)',
        serialOrImei: input.serialOrImei.trim(),
        purchaseDate: verification.matchedOrder?.createdAt || new Date().toISOString(),
        warrantyMonths: verification.matchedProduct?.warrantyMonths || 12,
        warrantyValid: verification.warrantyValid,
        reason: input.reason.trim(),
        aiVerificationSummary: verification.summary,
        status: 'Pending Warehouse',
        createdAt: new Date().toISOString(),
      };

      setRmas((prev) => [claim, ...prev]);

      appendAudit(
        'AI Agent',
        'Agent 2 (RMA Verification Agent)',
        `RMA ${rmaNumber} Verified & Queued`,
        verification.summary,
        'RMA'
      );

      pushAlert({
        sourceAgent: 'Agent 2 (RMA Verifier)',
        severity: verification.warrantyValid ? 'info' : 'warning',
        title: `New RMA Claim: ${rmaNumber}`,
        message: `${activeBuyer.companyName} submitted IMEI/Serial ${claim.serialOrImei}. ${
          verification.warrantyValid ? 'Warranty Valid.' : 'Manual check required.'
        }`,
      });

      const whRes = await dispatchWebhook(webhooks, 'rma_claim', { claim, verification });
      if (whRes.dispatched) {
        appendAudit('AI Agent', 'Webhook 4 (RMA Claim)', 'Webhook Dispatched', whRes.statusText, 'Webhook');
      }

      return claim;
    },
    [activeBuyer, orders, products, webhooks, appendAudit, pushAlert]
  );

  // Warehouse Approve & Dispatch -> Webhook 2 (Billing & Dispatch Agent)
  const approveAndDispatchOrder = useCallback(
    async (orderId: string, imeisByProduct: Record<string, string[]>) => {
      const target = orders.find((o) => o.id === orderId);
      if (!target || target.status !== 'Pending Warehouse') return;

      const invoiceNumber = `INV-UK-${new Date().getFullYear()}-${target.orderNumber.slice(-4)}`;
      const updatedItems = target.items.map((item) => ({
        ...item,
        assignedImeis: imeisByProduct[item.productId] || [],
      }));

      // Deduct live stock
      setProducts((prev) =>
        prev.map((prod) => {
          const ordItem = updatedItems.find((i) => i.productId === prod.id);
          if (!ordItem) return prod;
          return {
            ...prod,
            stock: Math.max(0, prod.stock - ordItem.quantity),
            unsoldDays: 0,
          };
        })
      );

      // Update buyer history & credit utilization
      setBuyers((prev) =>
        prev.map((b) => {
          if (b.id !== target.buyerId) return b;
          const addsCredit = target.paymentMode === 'Net-30' || target.paymentMode === 'Net-60';
          const newCount = b.pastOrdersCount + 1;
          const nextAvg = Math.round((b.averageOrderValue * b.pastOrdersCount + target.totalAmount) / newCount);
          return {
            ...b,
            pastOrdersCount: newCount,
            averageOrderValue: nextAvg,
            creditUsed: addsCredit ? Math.min(b.creditLimit, b.creditUsed + target.totalAmount) : b.creditUsed,
          };
        })
      );

      const approvedOrder: Order = {
        ...target,
        items: updatedItems,
        status: 'Approved & Dispatched',
        invoiceNumber,
        processedAt: new Date().toISOString(),
        processedBy: 'Oliver Bennett (Warehouse Mate)',
      };

      setOrders((prev) => prev.map((o) => (o.id === orderId ? approvedOrder : o)));

      setWarehouseLogs((prev) => [
        {
          id: makeId('wlog'),
          timestamp: new Date().toISOString(),
          type: 'Approved',
          reference: target.orderNumber,
          summary: `Assigned IMEIs & dispatched ${target.orderNumber}. Generated ${invoiceNumber} (${formatGBP(
            target.totalAmount
          )}).`,
          actor: 'Oliver Bennett (Warehouse Mate)',
        },
        ...prev,
      ]);

      appendAudit(
        'Human',
        'Oliver Bennett (Warehouse Mate)',
        `Approved & Dispatched ${target.orderNumber}`,
        `Assigned IMEIs/Serials and triggered Billing & Dispatch Agent (${invoiceNumber}).`,
        'Warehouse'
      );

      appendAudit(
        'AI Agent',
        'Billing & Dispatch Agent',
        `UK 20% VAT Invoice Issued (${invoiceNumber})`,
        `Deducted live stock, emailed ${invoiceNumber} (${formatGBP(target.totalAmount)}, ${
          target.paymentMode
        }) to ${target.buyerEmail}, and updated Buyer Live History.`,
        'Order'
      );

      pushNotification(
        target.buyerEmail,
        `Order ${target.orderNumber} Dispatched — UK VAT Invoice ${invoiceNumber}`,
        `Your order (${formatGBP(target.totalAmount)} incl. 20% VAT, ${
          target.paymentMode
        }) has been dispatched with assigned IMEI/Serial numbers.`,
        'Email (Resend/Gmail)'
      );

      if (target.totalAmount >= 8000) {
        pushAlert({
          sourceAgent: 'Billing & Dispatch Agent',
          severity: 'success',
          title: `High-Value Deal Dispatched: ${target.orderNumber}`,
          message: `${target.buyerName} — ${formatGBP(target.totalAmount)} approved (Net Profit: ${formatGBP(
            target.estimatedNetProfit
          )}).`,
        });
      }

      const whRes = await dispatchWebhook(webhooks, 'billing_dispatch', {
        order: approvedOrder,
        invoiceNumber,
      });
      if (whRes.dispatched) {
        appendAudit('AI Agent', 'Webhook 2 (Billing & Dispatch)', 'Webhook Dispatched', whRes.statusText, 'Webhook');
      }
    },
    [orders, webhooks, appendAudit, pushAlert, pushNotification]
  );

  // Warehouse Reject Order -> Alert Agent
  const rejectOrder = useCallback(
    (orderId: string, reason: string) => {
      const target = orders.find((o) => o.id === orderId);
      if (!target || target.status !== 'Pending Warehouse') return;

      const cleanReason = reason.trim() || 'Warehouse verification failed.';
      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId
            ? {
                ...o,
                status: 'Rejected',
                rejectionReason: cleanReason,
                processedAt: new Date().toISOString(),
                processedBy: 'Oliver Bennett (Warehouse Mate)',
              }
            : o
        )
      );

      setWarehouseLogs((prev) => [
        {
          id: makeId('wlog'),
          timestamp: new Date().toISOString(),
          type: 'Rejected',
          reference: target.orderNumber,
          summary: `Rejected ${target.orderNumber}. Reason: ${cleanReason}`,
          actor: 'Oliver Bennett (Warehouse Mate)',
        },
        ...prev,
      ]);

      appendAudit(
        'Human',
        'Oliver Bennett (Warehouse Mate)',
        `Rejected ${target.orderNumber}`,
        `Reason: ${cleanReason}`,
        'Warehouse'
      );

      appendAudit(
        'AI Agent',
        'Alert Agent',
        `Rejection Alerts Sent (${target.orderNumber})`,
        `Notified Buyer (${target.buyerEmail}) and CEO AI Copilot of rejection.`,
        'Order'
      );

      pushAlert({
        sourceAgent: 'Alert Agent',
        severity: 'critical',
        title: `Order Rejected: ${target.orderNumber}`,
        message: `${target.buyerName} (${formatGBP(target.totalAmount)}) rejected by Warehouse: "${cleanReason}"`,
      });

      pushNotification(
        target.buyerEmail,
        `Order Update: ${target.orderNumber} Could Not Be Fulfilled`,
        `Warehouse note: ${cleanReason}`,
        'Email (Resend/Gmail)'
      );
    },
    [orders, appendAudit, pushAlert, pushNotification]
  );

  // Warehouse Resolve RMA
  const resolveRmaClaim = useCallback(
    (rmaId: string, decision: 'Approved & Replaced' | 'Rejected', notes: string) => {
      const target = rmas.find((r) => r.id === rmaId);
      if (!target) return;

      setRmas((prev) =>
        prev.map((r) =>
          r.id === rmaId
            ? {
                ...r,
                status: decision,
                warehouseNotes: notes,
                resolvedAt: new Date().toISOString(),
              }
            : r
        )
      );

      setWarehouseLogs((prev) => [
        {
          id: makeId('wlog'),
          timestamp: new Date().toISOString(),
          type: 'RMA',
          reference: target.rmaNumber,
          summary: `${decision} for IMEI ${target.serialOrImei}. Notes: ${notes || 'Processed by Warehouse'}`,
          actor: 'Oliver Bennett (Warehouse Mate)',
        },
        ...prev,
      ]);

      appendAudit(
        'Human',
        'Oliver Bennett (Warehouse Mate)',
        `RMA ${target.rmaNumber} ${decision}`,
        `IMEI ${target.serialOrImei} — ${notes || 'Standard warranty workflow'}`,
        'RMA'
      );

      pushNotification(
        activeBuyer.email,
        `RMA Claim ${target.rmaNumber} ${decision}`,
        `Serial/IMEI ${target.serialOrImei}: ${notes || decision}`,
        'Email (Resend/Gmail)'
      );
    },
    [rmas, activeBuyer.email, appendAudit, pushNotification]
  );

  // Warehouse Restock & Clearance Controls
  const restockProduct = useCallback(
    (productId: string, addedQty: number) => {
      if (addedQty <= 0) return;
      const product = products.find((p) => p.id === productId);
      if (!product) return;

      setProducts((prev) =>
        prev.map((p) =>
          p.id === productId ? { ...p, stock: p.stock + addedQty, unsoldDays: 0 } : p
        )
      );

      setWarehouseLogs((prev) => [
        {
          id: makeId('wlog'),
          timestamp: new Date().toISOString(),
          type: 'Restock',
          reference: product.sku,
          summary: `Stock In +${addedQty} units for ${product.name} (New Stock: ${product.stock + addedQty}).`,
          actor: 'Oliver Bennett (Warehouse Mate)',
        },
        ...prev,
      ]);

      appendAudit(
        'Human',
        'Oliver Bennett (Warehouse Mate)',
        `Stock In: +${addedQty} ${product.sku}`,
        `${product.name} replenished from ${product.stock} to ${product.stock + addedQty} units.`,
        'Inventory'
      );
    },
    [products, appendAudit]
  );

  const toggleClearanceDiscount = useCallback(
    (productId: string) => {
      const product = products.find((p) => p.id === productId);
      if (!product) return;
      const next = !product.clearanceDiscountActive;

      setProducts((prev) =>
        prev.map((p) =>
          p.id === productId ? { ...p, clearanceDiscountActive: next } : p
        )
      );

      appendAudit(
        'Human',
        'Warehouse / Operations',
        `10% Clearance Discount ${next ? 'Activated' : 'Removed'}`,
        `${product.name} (${product.sku}) clearance promo set to ${next ? 'ON' : 'OFF'}.`,
        'Inventory'
      );
    },
    [products, appendAudit]
  );

  const generateAiWarehouseSummary = useCallback(() => {
    const totalUnits = products.reduce((s, p) => s + p.stock, 0);
    const totalWholesaleVal = products.reduce((s, p) => s + p.stock * p.basePrice, 0);
    const low = products.filter((p) => p.stock > 0 && p.stock < 10);
    const out = products.filter((p) => p.stock <= 0);
    const dead = products.filter((p) => p.unsoldDays > 60 && p.stock > 0);
    const pendingOrd = orders.filter((o) => o.status === 'Pending Warehouse').length;
    const pendingRma = rmas.filter((r) => r.status === 'Pending Warehouse').length;

    const summary = [
      `AI Warehouse Executive Snapshot (${new Date().toLocaleTimeString('en-GB')}):`,
      `• Total Physical Stock: ${totalUnits} units across ${products.length} SKUs (Wholesale Value: ${formatGBP(totalWholesaleVal)}).`,
      `• Low Stock (<10): ${low.map((p) => `${p.name} (${p.stock})`).join(', ') || 'None'}.`,
      `• Out of Stock: ${out.map((p) => p.name).join(', ') || 'None'} (4-day restock ETA active).`,
      `• Dead Stock (>60 days): ${dead.map((p) => `${p.name} (${p.unsoldDays}d)`).join(', ') || 'None'} — 10% clearance recommended.`,
      `• Queue Action Required: ${pendingOrd} pending order(s) & ${pendingRma} pending RMA claim(s).`,
    ].join('\n');

    appendAudit('AI Agent', 'Warehouse Summary Agent', 'AI Warehouse Snapshot Generated', summary, 'Warehouse');
    return summary;
  }, [products, orders, rmas, appendAudit]);

  const generateCeoEndOfDaySummary = useCallback(() => {
    const approved = orders.filter((o) => o.status === 'Approved & Dispatched');
    const pending = orders.filter((o) => o.status === 'Pending Warehouse');
    const rejected = orders.filter((o) => o.status === 'Rejected');
    const grossSales = approved.reduce((s, o) => s + o.totalAmount, 0);
    const vatTotal = approved.reduce((s, o) => s + o.vatAmount, 0);
    const netProfit = approved.reduce((s, o) => s + o.estimatedNetProfit, 0);

    const report = [
      `End-of-Day UK B2B Executive Report (${new Date().toLocaleDateString('en-GB')}):`,
      `• Gross Approved Revenue (incl. 20% VAT): ${formatGBP(grossSales)} | UK VAT Collected: ${formatGBP(vatTotal)}`,
      `• Net Profit After 20% VAT: ${formatGBP(netProfit)}`,
      `• Order Throughput: ${approved.length} Approved | ${pending.length} Pending | ${rejected.length} Rejected`,
      `• CRM Pipeline: ${leads.length} Leads (${leads.filter((l) => l.status === 'Approved Buyer').length} Approved Buyers)`,
      `• Inventory Valuation: ${formatGBP(products.reduce((s, p) => s + p.stock * p.basePrice, 0))}`,
    ].join('\n');

    appendAudit('AI Agent', 'CEO EOD Reporter', 'End-of-Day Summary Generated', report, 'CEO');
    return report;
  }, [orders, leads, products, appendAudit]);

  // Team Management
  const addTeamUser = useCallback(
    (name: string, email: string, role: TeamRole) => {
      const user: TeamUser = {
        id: makeId('usr'),
        name: name.trim(),
        email: email.trim(),
        role,
        status: 'Active',
        createdAt: new Date().toISOString(),
      };
      setUsers((prev) => [user, ...prev]);
      appendAudit('Human', 'CEO (Arthur Pendelton)', `Added Team User (${role})`, `${user.name} <${user.email}>`, 'CEO');
    },
    [appendAudit]
  );

  const removeTeamUser = useCallback(
    (userId: string) => {
      const target = users.find((u) => u.id === userId);
      if (!target) return;
      setUsers((prev) => prev.filter((u) => u.id !== userId));
      appendAudit('Human', 'CEO (Arthur Pendelton)', `Removed Team User`, `${target.name} (${target.role})`, 'CEO');
    },
    [users, appendAudit]
  );

  const acknowledgeAlert = useCallback((alertId: string) => {
    setAlerts((prev) => prev.map((a) => (a.id === alertId ? { ...a, acknowledged: true } : a)));
  }, []);

  // CEO AI Copilot Chat (Webhook 3)
  const askCeoCopilot = useCallback(
    async (question: string) => {
      const clean = question.trim();
      if (!clean) return;
      const userMsg: CopilotMessage = {
        id: makeId('msg'),
        sender: 'ceo',
        text: clean,
        timestamp: new Date().toISOString(),
      };
      const answer = answerCeoCopilotQuery(clean, { products, orders, leads, rmas, buyers });
      const botMsg: CopilotMessage = {
        id: makeId('msg'),
        sender: 'copilot',
        text: answer,
        timestamp: new Date().toISOString(),
      };
      setCopilotMessages((prev) => [...prev, userMsg, botMsg]);

      const whRes = await dispatchWebhook(webhooks, 'ceo_copilot', {
        question: clean,
        answer,
      });
      if (whRes.dispatched) {
        appendAudit('AI Agent', 'Webhook 3 (CEO Copilot)', 'Copilot Query Forwarded', whRes.statusText, 'Webhook');
      }
    },
    [products, orders, leads, rmas, buyers, webhooks, appendAudit]
  );

  // Live KPIs auto-computed from state
  const kpis = useMemo<KpiSummary>(() => {
    const yesterdayCutoff = Date.now() - 48 * 3600 * 1000;
    const approved = orders.filter((o) => o.status === 'Approved & Dispatched');
    const yesterdayApproved = approved.filter(
      (o) => new Date(o.createdAt).getTime() >= yesterdayCutoff && new Date(o.createdAt).getTime() < Date.now() - 12 * 3600 * 1000
    );
    const yesterdaysSales = yesterdayApproved.reduce((s, o) => s + o.totalAmount, 0);
    const netProfitAfterVat = approved.reduce((s, o) => s + o.estimatedNetProfit, 0);

    return {
      newCrmLeads: leads.length,
      yesterdaysSales,
      netProfitAfterVat,
      approvedOrders: approved.length,
      pendingApprovals: orders.filter((o) => o.status === 'Pending Warehouse').length,
      rejectedOrders: orders.filter((o) => o.status === 'Rejected').length,
    };
  }, [orders, leads]);

  const value: B2BStoreContextValue = {
    activeView,
    setActiveView,
    products,
    buyers,
    activeBuyerId,
    setActiveBuyerId,
    activeBuyer,
    leads,
    orders,
    rmas,
    users,
    auditLogs,
    alerts,
    warehouseLogs,
    notifications,
    webhooks,
    setWebhooks,
    cart,
    kpis,
    copilotMessages,
    lastMonitorRun,
    submitLeadApplication,
    addToCart,
    updateCartQuantity,
    toggleCartPreOrder,
    removeFromCart,
    clearCart,
    toggleBuyerOverdueLock,
    ceoUnlockBuyerCredit,
    placeOrder,
    submitRmaClaim,
    approveAndDispatchOrder,
    rejectOrder,
    resolveRmaClaim,
    restockProduct,
    toggleClearanceDiscount,
    generateAiWarehouseSummary,
    generateCeoEndOfDaySummary,
    addTeamUser,
    removeTeamUser,
    acknowledgeAlert,
    triggerAgent3MonitorNow,
    askCeoCopilot,
    dismissNotification,
  };

  return <B2BStoreContext.Provider value={value}>{children}</B2BStoreContext.Provider>;
}

export function useB2BStore() {
  const ctx = useContext(B2BStoreContext);
  if (!ctx) throw new Error('useB2BStore must be used inside B2BStoreProvider');
  return ctx;
}
