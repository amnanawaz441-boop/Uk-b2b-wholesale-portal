import { useState } from 'react';
import {
  Bot,
  CheckCircle2,
  Inbox,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Truck,
  XCircle,
} from 'lucide-react';
import { useB2BStore } from '../../context/B2BStoreContext';
import { formatGBP } from '../../services/invoiceGenerator';
import { Order, RmaClaim } from '../../types/b2b';
import { ApproveImeiModal } from './ApproveImeiModal';
import { RejectReasonModal } from './RejectReasonModal';

export function OrderRmaQueue() {
  const { orders, rmas, resolveRmaClaim } = useB2BStore();

  const [approveTarget, setApproveTarget] = useState<Order | null>(null);
  const [rejectTarget, setRejectTarget] = useState<{ item: Order | RmaClaim; type: 'order' | 'rma' } | null>(null);

  const pendingOrders = orders.filter((o) => o.status === 'Pending Warehouse');
  const pendingRmas = rmas.filter((r) => r.status === 'Pending Warehouse');

  return (
    <>
      {/* Pending Orders */}
      <div className="b2b-card overflow-hidden">
        <div className="flex items-center justify-between gap-3 border-b border-slate-800 px-5 py-4">
          <div className="flex items-center gap-2">
            <Inbox className="h-5 w-5 text-sky-400" />
            <div>
              <h3 className="font-bold text-white">Incoming Orders Queue</h3>
              <p className="text-xs text-slate-400">
                Review Agent 1 Risk Report → Assign IMEIs & Dispatch, or Reject with reason
              </p>
            </div>
          </div>
          <span
            className={`rounded-lg border px-2.5 py-1 text-xs font-bold ${
              pendingOrders.length > 0
                ? 'border-amber-500/40 bg-amber-500/10 text-amber-300'
                : 'border-slate-700 bg-slate-900 text-slate-400'
            }`}
          >
            {pendingOrders.length} Pending
          </span>
        </div>

        {pendingOrders.length === 0 ? (
          <div className="flex flex-col items-center gap-2 p-8 text-center">
            <CheckCircle2 className="h-8 w-8 text-emerald-500/50" />
            <p className="text-sm text-slate-500">Queue is clear. All orders processed.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-800/70">
            {pendingOrders.map((order) => (
              <div key={order.id} className="px-5 py-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-bold text-white">
                        {order.orderNumber}
                      </span>
                      <span className="rounded-full border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-[11px] font-semibold text-amber-300">
                        Pending Approval
                      </span>
                      {order.riskReport.anomalyDetected && (
                        <span className="rounded-full border border-rose-500/40 bg-rose-500/15 px-2 py-0.5 text-[11px] font-bold text-rose-300">
                          🔴 5x Anomaly
                        </span>
                      )}
                      {order.riskReport.overdueLockTriggered && (
                        <span className="rounded-full border border-orange-500/40 bg-orange-500/10 px-2 py-0.5 text-[11px] font-semibold text-orange-300">
                          Overdue Lock
                        </span>
                      )}
                    </div>

                    <div className="mt-1 text-xs text-slate-400">
                      {order.buyerName} • {order.paymentMode} •{' '}
                      {new Date(order.createdAt).toLocaleString('en-GB', {
                        day: '2-digit',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </div>

                    {/* Items */}
                    <div className="mt-2 space-y-1">
                      {order.items.map((item) => (
                        <div key={item.productId} className="text-xs text-slate-300">
                          {item.quantity}× {item.productName.split('(')[0].trim()} —{' '}
                          {formatGBP(item.unitPrice)} ({item.tierLabel}){' '}
                          {item.isPreOrder && (
                            <span className="ml-1 rounded bg-amber-500/20 px-1 text-[10px] font-semibold text-amber-300">
                              PRE-ORDER
                            </span>
                          )}
                        </div>
                      ))}
                    </div>

                    {/* Agent 1 Risk Badge */}
                    <div className="mt-2 flex items-start gap-1.5 rounded-lg border border-sky-500/30 bg-sky-500/10 px-3 py-2">
                      <Bot className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-400" />
                      <div>
                        <div className="text-[11px] font-semibold text-sky-300">
                          Agent 1 — Clean Customer History & Risk Report
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-300">
                          {order.riskReport.summaryBadge}
                        </div>
                        {order.riskReport.anomalyDetails && (
                          <div className="mt-0.5 text-[11px] font-semibold text-rose-300">
                            ⚠ {order.riskReport.anomalyDetails}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-col items-end gap-2">
                    <div className="text-right">
                      <div className="text-lg font-bold text-sky-300">
                        {formatGBP(order.totalAmount)}
                      </div>
                      <div className="text-[11px] text-slate-400">incl. 20% UK VAT</div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setRejectTarget({ item: order, type: 'order' })}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
                      >
                        <XCircle className="h-3.5 w-3.5" /> Reject
                      </button>
                      <button
                        type="button"
                        onClick={() => setApproveTarget(order)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20"
                      >
                        <Truck className="h-3.5 w-3.5" /> Approve & Dispatch
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Pending RMA Claims */}
      {pendingRmas.length > 0 && (
        <div className="b2b-card overflow-hidden">
          <div className="flex items-center gap-2 border-b border-slate-800 px-5 py-4">
            <RefreshCw className="h-5 w-5 text-sky-400" />
            <div>
              <h3 className="font-bold text-white">RMA / Warranty Claim Queue</h3>
              <p className="text-xs text-slate-400">
                Agent 2 verified claims — resolve with Approve or Reject
              </p>
            </div>
          </div>
          <div className="divide-y divide-slate-800/70">
            {pendingRmas.map((rma) => (
              <div key={rma.id} className="px-5 py-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-bold text-white">
                        {rma.rmaNumber}
                      </span>
                      {rma.warrantyValid ? (
                        <span className="flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-300">
                          <ShieldCheck className="h-3 w-3" /> Warranty Valid
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 rounded-full border border-rose-500/40 bg-rose-500/10 px-2 py-0.5 text-[11px] font-semibold text-rose-300">
                          <ShieldAlert className="h-3 w-3" /> Warranty Mismatch
                        </span>
                      )}
                    </div>
                    <div className="mt-1 text-xs text-slate-400">
                      {rma.buyerName} • {rma.productName.split('(')[0].trim()} •{' '}
                      IMEI/Serial:{' '}
                      <span className="font-mono text-sky-300">{rma.serialOrImei}</span>
                    </div>
                    <div className="mt-1 text-xs text-slate-300">Reason: {rma.reason}</div>
                    <div className="mt-1.5 flex items-start gap-1.5 rounded-lg border border-sky-500/30 bg-sky-500/10 px-3 py-2">
                      <Bot className="mt-0.5 h-3 w-3 shrink-0 text-sky-400" />
                      <span className="text-[11px] text-slate-300">
                        {rma.aiVerificationSummary}
                      </span>
                    </div>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <button
                      type="button"
                      onClick={() => setRejectTarget({ item: rma, type: 'rma' })}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
                    >
                      <XCircle className="h-3.5 w-3.5" /> Reject
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        resolveRmaClaim(rma.id, 'Approved & Replaced', 'Approved by Warehouse.')
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Approve & Replace
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <ApproveImeiModal order={approveTarget} onClose={() => setApproveTarget(null)} />
      <RejectReasonModal
        target={rejectTarget?.item ?? null}
        type={rejectTarget?.type ?? 'order'}
        onClose={() => setRejectTarget(null)}
      />
    </>
  );
}
