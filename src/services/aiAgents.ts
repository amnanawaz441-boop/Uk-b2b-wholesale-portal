import {
  AlertItem,
  BuyerAccount,
  CustomerRiskReport,
  Lead,
  LeadScore,
  LeadStatus,
  Order,
  Product,
  RmaClaim,
  StockCategory,
} from '../types/b2b';
import { formatGBP } from './invoiceGenerator';

const UK_VAT_REGEX = /^GB\d{9}(\d{3})?$/i;
const DISPOSABLE_DOMAINS = ['tempmail.xyz', 'mailinator.com', 'guerrillamail.com', 'throwaway.email', 'fake.com'];

export interface LeadQualificationOutput {
  isQualified: boolean;
  status: LeadStatus;
  score: LeadScore;
  assignedCreditLimit: number;
  paymentTerms: 'Net-30' | 'None';
  reason: string;
}

/**
 * Lead Qualification Agent (Step 0):
 * Verifies UK VAT syntax, email domain quality, and estimated monthly volume.
 */
export function runLeadQualificationAgent(input: {
  companyName: string;
  vatNumber: string;
  email: string;
  estimatedMonthlyVolume: number;
}): LeadQualificationOutput {
  const cleanVat = input.vatNumber.replace(/\s+/g, '').toUpperCase();
  const domain = input.email.split('@')[1]?.toLowerCase() ?? '';
  const validVat = UK_VAT_REGEX.test(cleanVat);
  const isDisposable = !domain || DISPOSABLE_DOMAINS.includes(domain);
  const validCompany = input.companyName.trim().length >= 3;

  if (!validVat || isDisposable || !validCompany || input.estimatedMonthlyVolume < 1000) {
    const reasons: string[] = [];
    if (!validVat) reasons.push('Invalid UK VAT ID (expected GB + 9 or 12 digits)');
    if (isDisposable) reasons.push('Unverified or disposable email domain');
    if (!validCompany) reasons.push('Incomplete company name');
    if (input.estimatedMonthlyVolume < 1000) reasons.push('Monthly volume below £1,000 wholesale minimum');

    return {
      isQualified: false,
      status: 'Disqualified',
      score: 'Low',
      assignedCreditLimit: 0,
      paymentTerms: 'None',
      reason: `Disqualified: ${reasons.join('; ')}.`,
    };
  }

  const isHot = input.estimatedMonthlyVolume >= 25000;
  const score: LeadScore = isHot ? 'Hot' : 'Warm';
  const assignedCreditLimit = isHot ? 20000 : 10000;

  return {
    isQualified: true,
    status: 'Approved Buyer',
    score,
    assignedCreditLimit,
    paymentTerms: 'Net-30',
    reason: `UK VAT ${cleanVat} verified. Scored ${score} (${formatGBP(
      input.estimatedMonthlyVolume
    )}/mo est.). Auto-approved with ${formatGBP(assignedCreditLimit)} Net-30 facility.`,
  };
}

/**
 * Pricing & Tier helper used by Catalog & Smart Cart.
 */
export function calculateUnitPricing(product: Product, quantity: number) {
  let tierPrice = product.basePrice;
  let tierLabel = 'Standard MOQ Tier';

  if (quantity >= 20) {
    tierPrice = product.tier20PlusPrice;
    tierLabel = '20+ Bulk Tier';
  } else if (quantity >= 5) {
    tierPrice = product.tier5to19Price;
    tierLabel = '5-19 Units Tier';
  }

  const finalUnitPrice = product.clearanceDiscountActive
    ? Number((tierPrice * 0.9).toFixed(2))
    : tierPrice;

  return {
    baseUnitPrice: product.basePrice,
    unitPrice: finalUnitPrice,
    tierLabel,
    clearanceDiscountApplied: product.clearanceDiscountActive,
  };
}

/**
 * Agent 1: Customer History, Risk & Credit Profiler
 * Evaluates past orders, overdue lock status, and 5x anomaly order spikes.
 */
export function runAgent1RiskProfiler(
  buyer: BuyerAccount,
  orderTotal: number
): CustomerRiskReport {
  const isReturning = buyer.pastOrdersCount > 0;
  const buyerType = isReturning ? 'Returning UK Buyer' : 'New UK Buyer';

  const baseline = buyer.averageOrderValue > 0 ? buyer.averageOrderValue : 4000;
  const anomalyDetected = orderTotal >= baseline * 5;
  const overdueLockTriggered = buyer.overdueLocked;

  let riskLevel: 'Low' | 'Elevated' | 'High' = 'Low';
  if (overdueLockTriggered || anomalyDetected) {
    riskLevel = anomalyDetected && overdueLockTriggered ? 'High' : 'Elevated';
  }

  const summaryBadge = isReturning
    ? `Returning UK Retailer | ${buyer.pastOrdersCount} Past Orders | ${buyer.onTimePaymentRate}% On-Time Payment | ${
        overdueLockTriggered ? 'Overdue Lock Active' : 'Clean Record'
      }`
    : `New UK Trade Buyer | Verified VAT ${buyer.vatNumber} | ${
        overdueLockTriggered ? 'Overdue Lock Active' : 'Initial Credit Cleared'
      }`;

  return {
    buyerType,
    summaryBadge,
    riskLevel,
    overdueLockTriggered,
    anomalyDetected,
    anomalyDetails: anomalyDetected
      ? `Order value ${formatGBP(orderTotal)} is ${(orderTotal / baseline).toFixed(
          1
        )}x above buyer baseline (${formatGBP(baseline)}).`
      : undefined,
  };
}

/**
 * Agent 2: RMA / Warranty Verification Agent
 * Cross-checks Serial/IMEI against dispatched orders and warranty period.
 */
export function runAgent2RmaVerifier(
  serialOrImei: string,
  buyerId: string,
  orders: Order[],
  products: Product[]
): {
  found: boolean;
  matchedOrder?: Order;
  matchedProduct?: Product;
  warrantyValid: boolean;
  summary: string;
} {
  const cleanCode = serialOrImei.trim();
  for (const ord of orders) {
    if (ord.status !== 'Approved & Dispatched') continue;
    for (const item of ord.items) {
      if (item.assignedImeis.includes(cleanCode)) {
        const product = products.find((p) => p.id === item.productId);
        const purchaseMs = new Date(ord.processedAt || ord.createdAt).getTime();
        const warrantyMs = item.warrantyMonths * 30 * 24 * 3600 * 1000;
        const warrantyValid = Date.now() - purchaseMs <= warrantyMs;

        return {
          found: true,
          matchedOrder: ord,
          matchedProduct: product,
          warrantyValid,
          summary: `Verified IMEI/Serial ${cleanCode} against ${ord.orderNumber} (${ord.buyerName}). ${
            warrantyValid
              ? `Within ${item.warrantyMonths}-Month UK Warranty window.`
              : `Warranty period (${item.warrantyMonths}M) expired.`
          }`,
        };
      }
    }
  }

  const fallbackOrder = orders.find(
    (o) => o.buyerId === buyerId && o.status === 'Approved & Dispatched'
  );
  return {
    found: false,
    matchedOrder: fallbackOrder,
    warrantyValid: false,
    summary: `Unmatched IMEI/Serial "${cleanCode}" — flagged for manual Warehouse inspection.`,
  };
}

/**
 * Categorizes product inventory for Agent 3 & Warehouse Monitor.
 */
export function getStockCategory(product: Product): StockCategory {
  if (product.stock <= 0) return 'Out of Stock';
  if (product.unsoldDays > 60) return 'Dead Stock';
  if (product.stock < 10) return 'Low Stock';
  return 'High Stock';
}

/**
 * Agent 3: Stock & Dead-Stock Monitor (1-Minute Scheduled Check)
 */
export function runAgent3StockMonitor(products: Product[]): {
  lowStockProducts: Product[];
  outOfStockProducts: Product[];
  deadStockProducts: Product[];
  generatedAlerts: Omit<AlertItem, 'id' | 'timestamp' | 'acknowledged'>[];
} {
  const lowStockProducts = products.filter((p) => p.stock > 0 && p.stock < 10);
  const outOfStockProducts = products.filter((p) => p.stock <= 0);
  const deadStockProducts = products.filter((p) => p.unsoldDays > 60 && p.stock > 0);

  const generatedAlerts: Omit<AlertItem, 'id' | 'timestamp' | 'acknowledged'>[] = [];

  lowStockProducts.forEach((p) => {
    generatedAlerts.push({
      sourceAgent: 'Agent 3 (1-Min Stock Monitor)',
      severity: 'warning',
      title: `Low Stock (<10): ${p.name}`,
      message: `${p.stock} units left (${p.sku}). Estimated restock lead time: ${p.restockEtaDays} business days.`,
    });
  });

  outOfStockProducts.forEach((p) => {
    generatedAlerts.push({
      sourceAgent: 'Agent 3 (1-Min Stock Monitor)',
      severity: 'critical',
      title: `Out of Stock: ${p.name}`,
      message: `0 units available (${p.sku}). Buyer pre-orders enabled with ${p.restockEtaDays}-day restock ETA.`,
    });
  });

  deadStockProducts.forEach((p) => {
    generatedAlerts.push({
      sourceAgent: 'Agent 3 (Dead-Stock Monitor)',
      severity: 'info',
      title: `Dead Stock (>60 Days): ${p.name}`,
      message: `${p.stock} units unsold for ${p.unsoldDays} days. Recommend/apply 10% AI Clearance Discount.`,
    });
  });

  return {
    lowStockProducts,
    outOfStockProducts,
    deadStockProducts,
    generatedAlerts,
  };
}

/**
 * CEO AI Copilot interactive Q&A engine backed by live application state.
 * Supports both English and Roman Urdu prompts.
 */
export function answerCeoCopilotQuery(
  query: string,
  state: {
    products: Product[];
    orders: Order[];
    leads: Lead[];
    rmas: RmaClaim[];
    buyers: BuyerAccount[];
  }
): string {
  const q = query.toLowerCase();
  const approvedOrders = state.orders.filter((o) => o.status === 'Approved & Dispatched');
  const pendingOrders = state.orders.filter((o) => o.status === 'Pending Warehouse');
  const rejectedOrders = state.orders.filter((o) => o.status === 'Rejected');
  const totalNetProfit = approvedOrders.reduce((acc, o) => acc + o.estimatedNetProfit, 0);
  const totalApprovedRevenue = approvedOrders.reduce((acc, o) => acc + o.totalAmount, 0);
  const totalVatCollected = approvedOrders.reduce((acc, o) => acc + o.vatAmount, 0);

  const lowStock = state.products.filter((p) => p.stock > 0 && p.stock < 10);
  const outStock = state.products.filter((p) => p.stock <= 0);
  const deadStock = state.products.filter((p) => p.unsoldDays > 60 && p.stock > 0);
  const hotLeads = state.leads.filter((l) => l.score === 'Hot');
  const lockedBuyers = state.buyers.filter((b) => b.overdueLocked);
  const anomalies = state.orders.filter((o) => o.riskReport.anomalyDetected);

  const sections: string[] = [];

  if (q.includes('profit') || q.includes('munafa') || q.includes('vat') || q.includes('sales') || q.includes('aaj')) {
    sections.push(
      `• Net Profit (After 20% UK VAT): ${formatGBP(totalNetProfit)} across ${approvedOrders.length} approved orders (Gross Sales: ${formatGBP(
        totalApprovedRevenue
      )}, UK VAT: ${formatGBP(totalVatCollected)}).`
    );
  }

  if (q.includes('dead') || q.includes('clearance') || q.includes('stock') || q.includes('inventory')) {
    const totalUnits = state.products.reduce((s, p) => s + p.stock, 0);
    const totalValue = state.products.reduce((s, p) => s + p.stock * p.basePrice, 0);
    sections.push(
      `• Live Inventory: ${totalUnits} total units valued at ${formatGBP(totalValue)}. Low Stock (<10): ${
        lowStock.map((p) => `${p.name} (${p.stock})`).join(', ') || 'None'
      }. Out of Stock: ${outStock.map((p) => p.name).join(', ') || 'None'}.`
    );
    sections.push(
      `• Dead Stock (>60 days): ${
        deadStock.map((p) => `${p.name} (${p.unsoldDays}d, 10% clearance ${p.clearanceDiscountActive ? 'ACTIVE' : 'suggested'})`).join(', ') || 'None'
      }.`
    );
  }

  if (q.includes('pending') || q.includes('order') || q.includes('approval') || q.includes('rma') || q.includes('batao')) {
    sections.push(
      `• Orders & Queue: ${pendingOrders.length} Pending Warehouse (${
        pendingOrders.map((o) => `${o.orderNumber} ${formatGBP(o.totalAmount)}`).join(', ') || 'None'
      }), ${approvedOrders.length} Approved, ${rejectedOrders.length} Rejected, and ${
        state.rmas.filter((r) => r.status === 'Pending Warehouse').length
      } Pending RMAs.`
    );
  }

  if (q.includes('lead') || q.includes('crm') || q.includes('buyer') || q.includes('hot')) {
    sections.push(
      `• CRM Pipeline: ${state.leads.length} total leads (${hotLeads.length} Hot, ${
        state.leads.filter((l) => l.status === 'Approved Buyer').length
      } Approved Buyers, ${state.leads.filter((l) => l.status === 'Disqualified').length} Disqualified).`
    );
  }

  if (q.includes('risk') || q.includes('anomaly') || q.includes('overdue') || q.includes('alert') || q.includes('lock')) {
    sections.push(
      `• Risk & Anomalies: ${anomalies.length} 5x order spike anomalies detected; ${lockedBuyers.length} overdue-locked buyers (${
        lockedBuyers.map((b) => b.companyName).join(', ') || 'None'
      }).`
    );
  }

  if (sections.length === 0) {
    return [
      `Live Executive Snapshot:`,
      `• Net Profit (After 20% VAT): ${formatGBP(totalNetProfit)} | Approved Orders: ${approvedOrders.length} | Pending: ${pendingOrders.length} | Rejected: ${rejectedOrders.length}`,
      `• Stock Health: ${lowStock.length} Low Stock, ${outStock.length} Out of Stock, ${deadStock.length} Dead Stock (>60d)`,
      `• CRM Leads: ${state.leads.length} total (${hotLeads.length} Hot) | Overdue Locks: ${lockedBuyers.length}`,
    ].join('\n');
  }

  return sections.join('\n');
}
