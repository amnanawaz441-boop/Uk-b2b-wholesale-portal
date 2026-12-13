import { useState } from 'react';
import { CheckCircle2, Hash, Truck, X } from 'lucide-react';
import { useB2BStore } from '../../context/B2BStoreContext';
import { formatGBP } from '../../services/invoiceGenerator';
import { Order } from '../../types/b2b';

interface ApproveImeiModalProps {
  order: Order | null;
  onClose: () => void;
}

export function ApproveImeiModal({ order, onClose }: ApproveImeiModalProps) {
  const { approveAndDispatchOrder } = useB2BStore();
  const [imeiInputs, setImeiInputs] = useState<Record<string, string>>({});
  const [approving, setApproving] = useState(false);
  const [approved, setApproved] = useState(false);

  if (!order) return null;

  const handleImeiChange = (productId: string, value: string) => {
    setImeiInputs((prev) => ({ ...prev, [productId]: value }));
  };

  const parseImeis = (productId: string, quantity: number): string[] => {
    const raw = imeiInputs[productId] || '';
    const parsed = raw
      .split(/[\n,;]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    // Auto-pad with generated serials if fewer entered than quantity
    while (parsed.length < quantity) {
      parsed.push(`SN${Date.now()}${Math.floor(Math.random() * 999)}`);
    }
    return parsed.slice(0, quantity);
  };

  const handleApprove = async () => {
    setApproving(true);
    const imeisByProduct: Record<string, string[]> = {};
    for (const item of order.items) {
      imeisByProduct[item.productId] = parseImeis(item.productId, item.quantity);
    }
    await approveAndDispatchOrder(order.id, imeisByProduct);
    setApproved(true);
    setApproving(false);
  };

  const handleClose = () => {
    setImeiInputs({});
    setApproved(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
      <div className="b2b-card w-full max-w-2xl border-slate-700/80 p-6 max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400">
              <Truck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">
                Approve & Dispatch: {order.orderNumber}
              </h2>
              <p className="text-xs text-slate-400">
                Assign IMEI/Serial numbers → triggers Billing & Dispatch Agent (Webhook 2) → UK
                VAT Invoice emailed to Buyer.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {approved ? (
          <div className="mt-5 text-center">
            <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-400" />
            <h3 className="mt-3 text-lg font-bold text-white">Order Dispatched!</h3>
            <p className="mt-1 text-sm text-slate-300">
              Stock deducted, UK 20% VAT Invoice generated and emailed. Buyer Live History
              updated.
            </p>
            <button type="button" onClick={handleClose} className="b2b-btn-primary mt-4">
              Close
            </button>
          </div>
        ) : (
          <>
            {/* Order summary */}
            <div className="mt-4 space-y-1 rounded-xl border border-slate-800 bg-slate-950/60 p-4 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-400">Buyer</span>
                <span className="font-semibold text-white">{order.buyerName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Total (incl. 20% VAT)</span>
                <span className="font-bold text-sky-300">{formatGBP(order.totalAmount)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Payment Terms</span>
                <span className="font-semibold text-white">{order.paymentMode}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Agent 1 Risk</span>
                <span
                  className={`font-semibold ${
                    order.riskReport.riskLevel === 'Low'
                      ? 'text-emerald-300'
                      : order.riskReport.riskLevel === 'Elevated'
                      ? 'text-amber-300'
                      : 'text-rose-300'
                  }`}
                >
                  {order.riskReport.summaryBadge}
                </span>
              </div>
            </div>

            {/* IMEI inputs per item */}
            <div className="mt-4 space-y-4">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                <Hash className="h-3.5 w-3.5 text-sky-400" />
                IMEI / Serial Number Assignment
              </div>
              {order.items.map((item) => (
                <div key={item.productId}>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-200">
                    {item.productName.split('(')[0].trim()} — {item.quantity} unit
                    {item.quantity > 1 ? 's' : ''} ({item.warrantyMonths}M Warranty)
                  </label>
                  <textarea
                    rows={3}
                    value={imeiInputs[item.productId] || ''}
                    onChange={(e) => handleImeiChange(item.productId, e.target.value)}
                    placeholder={`Enter ${item.quantity} IMEI/Serial number(s), one per line or comma-separated.\nLeave blank to auto-generate serials.`}
                    className="b2b-input resize-none font-mono text-xs"
                  />
                  <p className="mt-1 text-[11px] text-slate-500">
                    {item.quantity} serial(s) required. Auto-generated if left blank.
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-5 flex gap-3 border-t border-slate-800 pt-4">
              <button type="button" onClick={handleClose} className="b2b-btn-secondary flex-1">
                Cancel
              </button>
              <button
                type="button"
                onClick={handleApprove}
                disabled={approving}
                className="b2b-btn-primary flex-1"
              >
                <Truck className="h-4 w-4" />
                {approving ? 'Dispatching...' : `Approve & Dispatch → ${formatGBP(order.totalAmount)}`}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
