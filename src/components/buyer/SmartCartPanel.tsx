import { useState } from 'react';
import {
  Bot,
  CheckCircle2,
  CreditCard,
  Lock,
  Send,
  ShoppingCart,
  Unlock,
} from 'lucide-react';
import { useB2BStore } from '../../context/B2BStoreContext';
import { calculateUnitPricing } from '../../services/aiAgents';
import { formatGBP } from '../../services/invoiceGenerator';
import { PaymentMode, Product } from '../../types/b2b';

interface LineItem {
  product: Product;
  itemQty: number;
  isPreOrder: boolean;
  unitPrice: number;
  baseUnitPrice: number;
  tierLabel: string;
  clearanceDiscountApplied: boolean;
  lineTotal: number;
  baseLineTotal: number;
  stockWarning: boolean;
}

export function SmartCartPanel() {
  const {
    cart,
    products,
    activeBuyer,
    removeFromCart,
    placeOrder,
    toggleBuyerOverdueLock,
    setActiveView,
  } = useB2BStore();

  const [paymentMode, setPaymentMode] = useState<PaymentMode>('Net-30');
  const [placing, setPlacing] = useState(false);
  const [lastOrderResult, setLastOrderResult] = useState<
    { success: boolean; orderNumber?: string; message?: string } | null
  >(null);

  // Build typed cart line items
  const lineItems: LineItem[] = cart.flatMap((item) => {
    const product = products.find((p) => p.id === item.productId);
    if (!product) return [];
    const pricing = calculateUnitPricing(product, item.quantity);
    const lineTotal = Number((pricing.unitPrice * item.quantity).toFixed(2));
    const baseLineTotal = Number((pricing.baseUnitPrice * item.quantity).toFixed(2));
    const stockWarning = !item.isPreOrder && item.quantity > product.stock;
    return [
      {
        product,
        itemQty: item.quantity,
        isPreOrder: item.isPreOrder || stockWarning,
        unitPrice: pricing.unitPrice,
        baseUnitPrice: pricing.baseUnitPrice,
        tierLabel: pricing.tierLabel,
        clearanceDiscountApplied: pricing.clearanceDiscountApplied,
        lineTotal,
        baseLineTotal,
        stockWarning,
      } satisfies LineItem,
    ];
  });

  const subtotal = lineItems.reduce((s, l) => s + l.lineTotal, 0);
  const discountSavings = lineItems.reduce(
    (s, l) => s + Math.max(0, l.baseLineTotal - l.lineTotal),
    0
  );
  const serviceCharge = subtotal > 5000 ? 45 : 25;
  const vatAmount = Number(((subtotal + serviceCharge) * 0.2).toFixed(2));
  const total = Number((subtotal + serviceCharge + vatAmount).toFixed(2));

  const creditAvailable = activeBuyer.creditLimit - activeBuyer.creditUsed;
  const creditPct = Math.min(
    100,
    Math.round((activeBuyer.creditUsed / activeBuyer.creditLimit) * 100)
  );

  const effectivePaymentMode: PaymentMode =
    activeBuyer.overdueLocked &&
    (paymentMode === 'Net-30' || paymentMode === 'Net-60')
      ? 'Advance'
      : paymentMode;

  const handlePlaceOrder = async () => {
    if (cart.length === 0) return;
    setPlacing(true);
    setLastOrderResult(null);
    try {
      const order = await placeOrder(paymentMode);
      if (order) {
        setLastOrderResult({ success: true, orderNumber: order.orderNumber });
      } else {
        setLastOrderResult({ success: false, message: 'Cart was empty or agent error.' });
      }
    } finally {
      setPlacing(false);
    }
  };

  if (cart.length === 0 && !lastOrderResult) {
    return (
      <div className="b2b-card flex flex-col items-center justify-center gap-3 p-10 text-center">
        <ShoppingCart className="h-10 w-10 text-slate-600" />
        <div className="text-sm font-semibold text-slate-400">Your smart cart is empty</div>
        <div className="text-xs text-slate-500">
          Add products from the catalog. MOQ is enforced automatically.
        </div>
      </div>
    );
  }

  if (lastOrderResult?.success) {
    return (
      <div className="b2b-card p-6 text-center">
        <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-400" />
        <h3 className="mt-3 text-lg font-bold text-white">Order Placed Successfully!</h3>
        <p className="mt-1 text-sm text-slate-300">
          <span className="font-mono font-bold text-sky-300">{lastOrderResult.orderNumber}</span>{' '}
          has been sent to the Warehouse Queue with Agent 1 risk report attached.
        </p>
        <div className="mt-4 flex justify-center gap-3">
          <button
            type="button"
            onClick={() => setLastOrderResult(null)}
            className="b2b-btn-secondary"
          >
            New Order
          </button>
          <button
            type="button"
            onClick={() => setActiveView('buyer')}
            className="b2b-btn-primary"
          >
            Back to Buyer Portal
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="b2b-card">
      {/* Header */}
      <div className="flex items-center gap-3 border-b border-slate-800 px-5 py-4">
        <ShoppingCart className="h-5 w-5 text-sky-400" />
        <div>
          <h3 className="font-bold text-white">Smart Cart & Order Summary</h3>
          <p className="text-xs text-slate-400">
            Tiered pricing • 20% UK VAT auto-calculated • MOQ enforced
          </p>
        </div>
      </div>

      {/* Line items */}
      <div className="divide-y divide-slate-800/70">
        {lineItems.map((line) => (
          <div key={line.product.id} className="px-5 py-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold leading-tight text-white">
                  {line.product.name}
                </div>
                <div className="mt-0.5 text-xs text-slate-400">
                  {line.tierLabel}
                  {line.clearanceDiscountApplied && (
                    <span className="ml-2 font-semibold text-orange-300">+10% Clearance</span>
                  )}{' '}
                  • {line.product.warrantyMonths}M Warranty
                  {line.isPreOrder && (
                    <span className="ml-2 rounded bg-amber-500/20 px-1 font-semibold text-amber-300">
                      PRE-ORDER
                    </span>
                  )}
                </div>
                {line.stockWarning && (
                  <div className="mt-1 flex items-center gap-1 text-[11px] text-amber-300">
                    <Bot className="h-3 w-3" />
                    AI Inventory Alert: Qty exceeds stock ({line.product.stock}). Marked Pre-Order.
                  </div>
                )}
              </div>
              <div className="shrink-0 text-right">
                <div className="text-sm font-bold text-white">
                  {line.itemQty} × {formatGBP(line.unitPrice)}
                </div>
                <div className="text-sm font-bold text-sky-300">{formatGBP(line.lineTotal)}</div>
              </div>
            </div>
            <div className="mt-1.5 flex justify-end">
              <button
                type="button"
                onClick={() => removeFromCart(line.product.id)}
                className="text-[11px] text-rose-400 hover:text-rose-300"
              >
                Remove
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Totals */}
      <div className="space-y-2 border-t border-slate-800 px-5 py-4 text-sm">
        <div className="flex justify-between text-slate-300">
          <span>Subtotal (Ex-VAT)</span>
          <span>{formatGBP(subtotal)}</span>
        </div>
        {discountSavings > 0 && (
          <div className="flex justify-between text-xs text-emerald-400">
            <span>Volume Discount Savings</span>
            <span>−{formatGBP(discountSavings)}</span>
          </div>
        )}
        <div className="flex justify-between text-slate-300">
          <span>Handling & Courier</span>
          <span>{formatGBP(serviceCharge)}</span>
        </div>
        <div className="flex justify-between text-slate-300">
          <span>UK VAT (20%)</span>
          <span>{formatGBP(vatAmount)}</span>
        </div>
        <div className="flex justify-between border-t border-slate-700 pt-2 text-base font-bold text-white">
          <span>Total (GBP)</span>
          <span className="text-sky-300">{formatGBP(total)}</span>
        </div>
      </div>

      {/* Payment Mode */}
      <div className="space-y-3 border-t border-slate-800 px-5 py-4">
        <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          Payment Terms
        </div>
        <div className="flex flex-wrap gap-2">
          {(['Net-30', 'Net-60', 'COD'] as PaymentMode[]).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setPaymentMode(mode)}
              disabled={
                activeBuyer.overdueLocked && (mode === 'Net-30' || mode === 'Net-60')
              }
              className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                paymentMode === mode
                  ? 'border-sky-500/60 bg-sky-500/15 text-sky-200'
                  : 'border-slate-700 bg-slate-800/60 text-slate-300 hover:border-slate-600 disabled:opacity-40'
              }`}
            >
              {mode}
            </button>
          ))}
        </div>

        {activeBuyer.overdueLocked && (
          <div className="flex items-center gap-2 rounded-lg border border-rose-500/40 bg-rose-500/10 p-2.5 text-xs text-rose-200">
            <Lock className="h-3.5 w-3.5 shrink-0 text-rose-400" />
            <span>
              <strong>Overdue Lock Active</strong> — Net-30/60 disabled. Auto-switched to{' '}
              <strong>Advance</strong> payment. CEO can unlock from Command Center.
            </span>
          </div>
        )}
        {effectivePaymentMode !== paymentMode && (
          <div className="text-[11px] text-amber-300">
            ⚠ Payment mode overridden to <strong>Advance</strong> due to overdue lock.
          </div>
        )}

        {/* Credit Limit Bar */}
        <div className="space-y-1">
          <div className="flex justify-between text-xs text-slate-400">
            <span className="flex items-center gap-1">
              <CreditCard className="h-3.5 w-3.5 text-sky-400" />
              Credit Facility ({activeBuyer.companyName.split(' ').slice(0, 2).join(' ')})
            </span>
            <span className="font-semibold text-slate-300">
              {formatGBP(activeBuyer.creditUsed)} used / {formatGBP(activeBuyer.creditLimit)} limit
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className={`h-full rounded-full transition-all ${
                creditPct >= 90
                  ? 'bg-rose-500'
                  : creditPct >= 70
                  ? 'bg-amber-500'
                  : 'bg-sky-500'
              }`}
              style={{ width: `${creditPct}%` }}
            />
          </div>
          <div className="text-right text-[11px] text-emerald-300">
            {formatGBP(creditAvailable)} available
          </div>
        </div>

        {/* Overdue Lock Toggle (demo) */}
        <div className="flex items-center justify-between rounded-lg border border-slate-700 bg-slate-900 px-3 py-2">
          <span className="text-xs text-slate-400">
            Simulate Overdue Lock{' '}
            <span className="text-[10px] text-slate-500">(Agent 1 Credit Check Demo)</span>
          </span>
          <button
            type="button"
            onClick={() => toggleBuyerOverdueLock(activeBuyer.id)}
            className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
              activeBuyer.overdueLocked
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                : 'border-rose-500/40 bg-rose-500/10 text-rose-300'
            }`}
          >
            {activeBuyer.overdueLocked ? (
              <>
                <Unlock className="h-3 w-3" /> Unlock
              </>
            ) : (
              <>
                <Lock className="h-3 w-3" /> Lock
              </>
            )}
          </button>
        </div>
      </div>

      {/* Place Order */}
      <div className="border-t border-slate-800 px-5 py-4">
        <button
          type="button"
          onClick={handlePlaceOrder}
          disabled={placing || cart.length === 0}
          className="b2b-btn-primary w-full py-3 text-sm"
        >
          <Send className="h-4 w-4" />
          {placing
            ? 'Agent 1 Risk Profiling...'
            : `Place Order (${formatGBP(total)}) → Warehouse Queue`}
        </button>
        <p className="mt-2 text-center text-[11px] text-slate-500">
          Triggers Agent 1 (Customer History & Risk Profiler) + optional Webhook 1
        </p>
      </div>
    </div>
  );
}
