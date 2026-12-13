import { useState } from 'react';
import {
  Bot,
  CheckCircle2,
  Download,
  FileText,
  RefreshCw,
  Tag,
  XCircle,
} from 'lucide-react';
import { useB2BStore } from '../../context/B2BStoreContext';
import { formatGBP, downloadUkVatInvoice } from '../../services/invoiceGenerator';
import { RmaClaimModal } from './RmaClaimModal';

export function BuyerHistoryTab() {
  const { orders, rmas, activeBuyer } = useB2BStore();
  const [rmaOpen, setRmaOpen] = useState(false);

  const buyerOrders = orders.filter((o) => o.buyerId === activeBuyer.id);
  const buyerRmas = rmas.filter((r) => r.buyerId === activeBuyer.id);

  const statusColors: Record<string, string> = {
    'Approved & Dispatched': 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300',
    'Pending Warehouse': 'border-amber-500/40 bg-amber-500/10 text-amber-300',
    Rejected: 'border-rose-500/40 bg-rose-500/10 text-rose-300',
  };

  const rmaStatusColors: Record<string, string> = {
    'Approved & Replaced': 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300',
    'Pending Warehouse': 'border-amber-500/40 bg-amber-500/10 text-amber-300',
    Rejected: 'border-rose-500/40 bg-rose-500/10 text-rose-300',
  };

  return (
    <>
      <div className="space-y-6">
        {/* Summary cards */}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {[
            {
              label: 'Total Orders',
              value: buyerOrders.length,
              color: 'text-sky-300',
            },
            {
              label: 'On-Time Payment',
              value: `${activeBuyer.onTimePaymentRate}%`,
              color: 'text-emerald-300',
            },
            {
              label: 'Credit Available',
              value: formatGBP(activeBuyer.creditLimit - activeBuyer.creditUsed),
              color: 'text-sky-300',
            },
            {
              label: 'Open RMA Claims',
              value: buyerRmas.filter((r) => r.status === 'Pending Warehouse').length,
              color: 'text-amber-300',
            },
          ].map((s) => (
            <div key={s.label} className="b2b-card p-4">
              <div className="text-xs text-slate-400">{s.label}</div>
              <div className={`mt-1 text-xl font-bold ${s.color}`}>{s.value}</div>
            </div>
          ))}
        </div>

        {/* Past Orders */}
        <div className="b2b-card overflow-hidden">
          <div className="flex items-center justify-between gap-4 border-b border-slate-800 px-5 py-4">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-sky-400" />
              <h3 className="font-bold text-white">Past Orders & UK VAT Invoices</h3>
            </div>
            <button
              type="button"
              onClick={() => setRmaOpen(true)}
              className="b2b-btn-primary text-xs"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Claim Warranty / RMA
            </button>
          </div>

          {buyerOrders.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No orders placed yet. Use the Catalog tab to place your first order.
            </div>
          ) : (
            <div className="divide-y divide-slate-800/70">
              {buyerOrders.map((order) => (
                <div key={order.id} className="px-5 py-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm font-bold text-white">
                          {order.orderNumber}
                        </span>
                        <span
                          className={`inline-block rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                            statusColors[order.status] ??
                            'border-slate-600 bg-slate-800 text-slate-300'
                          }`}
                        >
                          {order.status}
                        </span>
                        {order.riskReport.anomalyDetected && (
                          <span className="text-[11px] font-semibold text-rose-400">
                            🔴 Anomaly Flagged
                          </span>
                        )}
                      </div>
                      <div className="mt-1 text-xs text-slate-400">
                        {new Date(order.createdAt).toLocaleDateString('en-GB', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}{' '}
                        • {order.paymentMode} •{' '}
                        {order.items.map((i) => `${i.quantity}× ${i.productName.split(' ').slice(0, 3).join(' ')}`).join(', ')}
                      </div>
                      {order.status === 'Approved & Dispatched' && (
                        <div className="mt-1 text-[11px] text-emerald-300">
                          Invoice: {order.invoiceNumber} • Dispatched by{' '}
                          {order.processedBy}
                        </div>
                      )}
                      {order.status === 'Rejected' && order.rejectionReason && (
                        <div className="mt-1 text-[11px] text-rose-300">
                          Rejection reason: {order.rejectionReason}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <div className="text-sm font-bold text-sky-300">
                          {formatGBP(order.totalAmount)}
                        </div>
                        <div className="text-[11px] text-slate-400">incl. 20% VAT</div>
                        {order.discountSavings > 0 && (
                          <div className="flex items-center gap-1 text-[10px] text-emerald-300">
                            <Tag className="h-2.5 w-2.5" />
                            Saved {formatGBP(order.discountSavings)}
                          </div>
                        )}
                      </div>
                      {order.status === 'Approved & Dispatched' && (
                        <button
                          type="button"
                          onClick={() => downloadUkVatInvoice(order)}
                          className="b2b-btn-secondary text-xs"
                          title="Download UK 20% VAT Invoice"
                        >
                          <Download className="h-3.5 w-3.5" />
                          Invoice
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* RMA Claims */}
        {buyerRmas.length > 0 && (
          <div className="b2b-card overflow-hidden">
            <div className="flex items-center gap-2 border-b border-slate-800 px-5 py-4">
              <Bot className="h-4 w-4 text-sky-400" />
              <h3 className="font-bold text-white">
                Warranty / RMA Claims (Agent 2 Verified)
              </h3>
            </div>
            <div className="divide-y divide-slate-800/70">
              {buyerRmas.map((rma) => (
                <div key={rma.id} className="px-5 py-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm font-bold text-white">
                          {rma.rmaNumber}
                        </span>
                        <span
                          className={`inline-block rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                            rmaStatusColors[rma.status] ??
                            'border-slate-600 bg-slate-800 text-slate-300'
                          }`}
                        >
                          {rma.status}
                        </span>
                        {rma.warrantyValid ? (
                          <span className="flex items-center gap-1 text-[11px] text-emerald-300">
                            <CheckCircle2 className="h-3 w-3" /> Warranty Valid
                          </span>
                        ) : (
                          <span className="flex items-center gap-1 text-[11px] text-rose-300">
                            <XCircle className="h-3 w-3" /> Warranty Expired / Not Matched
                          </span>
                        )}
                      </div>
                      <div className="mt-1 text-xs text-slate-400">
                        {rma.productName} • IMEI/Serial:{' '}
                        <span className="font-mono">{rma.serialOrImei}</span>
                      </div>
                      <div className="mt-1 text-[11px] text-sky-300">
                        AI: {rma.aiVerificationSummary}
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-400">
                        Reason: {rma.reason}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <RmaClaimModal open={rmaOpen} onClose={() => setRmaOpen(false)} />
    </>
  );
}
