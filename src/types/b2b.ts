export type RoleView = 'lead-crm' | 'crm-pipeline' | 'buyer' | 'warehouse' | 'ceo';
export type DemoRole = 'Buyer' | 'Warehouse' | 'CEO/Admin';

export type LeadStatus = 'New' | 'Qualified' | 'Approved Buyer' | 'Disqualified';
export type LeadScore = 'Hot' | 'Warm' | 'Low';

export interface Lead {
  id: string;
  companyName: string;
  vatNumber: string;
  email: string;
  estimatedMonthlyVolume: number;
  status: LeadStatus;
  score: LeadScore;
  assignedCreditLimit: number;
  paymentTerms: 'Net-30' | 'None';
  qualificationReason: string;
  createdAt: string;
  autoBuyerId?: string;
}

export type StockCategory = 'High Stock' | 'Low Stock' | 'Out of Stock' | 'Dead Stock';

export interface Product {
  id: string;
  sku: string;
  name: string;
  brand: string;
  category: string;
  warrantyMonths: 12 | 24;
  stock: number;
  moq: number;
  costPrice: number;
  basePrice: number;
  tier5to19Price: number;
  tier20PlusPrice: number;
  unsoldDays: number;
  clearanceDiscountActive: boolean; // 10% AI dead-stock clearance
  restockEtaDays: number; // e.g. 4 Business Days
}

export interface BuyerAccount {
  id: string;
  companyName: string;
  vatNumber: string;
  email: string;
  creditLimit: number;
  creditUsed: number;
  pastOrdersCount: number;
  onTimePaymentRate: number;
  averageOrderValue: number;
  overdueLocked: boolean;
  overdueAmount: number;
  createdAt: string;
}

export type PaymentMode = 'Net-30' | 'Net-60' | 'COD' | 'Advance';

export interface CartItem {
  productId: string;
  quantity: number;
  isPreOrder: boolean;
}

export interface OrderItem {
  productId: string;
  sku: string;
  productName: string;
  quantity: number;
  baseUnitPrice: number;
  unitPrice: number;
  tierLabel: string;
  clearanceDiscountApplied: boolean;
  warrantyMonths: 12 | 24;
  isPreOrder: boolean;
  assignedImeis: string[];
}

export interface CustomerRiskReport {
  buyerType: 'New UK Buyer' | 'Returning UK Buyer';
  summaryBadge: string;
  riskLevel: 'Low' | 'Elevated' | 'High';
  overdueLockTriggered: boolean;
  anomalyDetected: boolean;
  anomalyDetails?: string;
}

export type OrderStatus = 'Pending Warehouse' | 'Approved & Dispatched' | 'Rejected';

export interface Order {
  id: string;
  orderNumber: string;
  buyerId: string;
  buyerName: string;
  buyerVat: string;
  buyerEmail: string;
  items: OrderItem[];
  subtotal: number;
  discountSavings: number;
  serviceCharge: number;
  vatAmount: number; // 20% UK VAT
  totalAmount: number;
  estimatedNetProfit: number;
  paymentMode: PaymentMode;
  status: OrderStatus;
  riskReport: CustomerRiskReport;
  rejectionReason?: string;
  invoiceNumber?: string;
  createdAt: string;
  processedAt?: string;
  processedBy?: string;
}

export type RmaStatus =
  | 'Pending Warehouse'
  | 'Approved & Replaced'
  | 'Rejected';

export interface RmaClaim {
  id: string;
  rmaNumber: string;
  buyerId: string;
  buyerName: string;
  orderId: string;
  orderNumber: string;
  productId: string;
  productName: string;
  serialOrImei: string;
  purchaseDate: string;
  warrantyMonths: 12 | 24;
  warrantyValid: boolean;
  reason: string;
  aiVerificationSummary: string;
  status: RmaStatus;
  warehouseNotes?: string;
  createdAt: string;
  resolvedAt?: string;
}

export type TeamRole = 'Warehouse Mate' | 'Sales' | 'Admin';

export interface TeamUser {
  id: string;
  name: string;
  email: string;
  role: TeamRole;
  status: 'Active' | 'Invited';
  createdAt: string;
}

export type AuditActorType = 'AI Agent' | 'Human';
export type AuditCategory =
  | 'CRM'
  | 'Order'
  | 'Risk'
  | 'Warehouse'
  | 'RMA'
  | 'Inventory'
  | 'CEO'
  | 'Webhook';

export interface AuditLog {
  id: string;
  timestamp: string;
  actorType: AuditActorType;
  actorName: string;
  action: string;
  details: string;
  category: AuditCategory;
}

export type AlertSeverity = 'info' | 'warning' | 'critical' | 'success';

export interface AlertItem {
  id: string;
  timestamp: string;
  sourceAgent: string;
  severity: AlertSeverity;
  title: string;
  message: string;
  relatedBuyerId?: string;
  acknowledged: boolean;
}

export interface WarehouseLogEntry {
  id: string;
  timestamp: string;
  type: 'Approved' | 'Rejected' | 'Restock' | 'RMA' | 'Summary';
  reference: string;
  summary: string;
  actor: string;
}

export interface EmailNotification {
  id: string;
  timestamp: string;
  to: string;
  subject: string;
  preview: string;
  channel: 'Email (Resend/Gmail)' | 'Copilot Alert' | 'Webhook';
}

export interface WebhookConfig {
  leadWebhookUrl: string;
  newOrderWebhookUrl: string; // Webhook 1
  billingDispatchWebhookUrl: string; // Webhook 2
  ceoCopilotWebhookUrl: string; // Webhook 3
  rmaClaimWebhookUrl: string; // Webhook 4
}

export interface CopilotMessage {
  id: string;
  sender: 'ceo' | 'copilot';
  text: string;
  timestamp: string;
}
