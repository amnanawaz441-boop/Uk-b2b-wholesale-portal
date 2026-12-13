import { useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { useB2BStore } from '../../context/B2BStoreContext';
import { Order, RmaClaim } from '../../types/b2b';

interface RejectReasonModalProps {
  target: Order | RmaClaim | null;
  type: 'order' | 'rma';
  onClose: () => void;
}

function isOrder(item: Order | RmaClaim): item is Order {
  return 'orderNumber' in item && 'buyerVat' in item;
}

export function RejectReasonModal({ target, type, onClose }: RejectReasonModalProps) {
  const { rejectOrder, resolveRmaClaim } = useB2BStore();
  const [reason, setReason] = useState('');

  if (!target) return null;

  const ref = isOrder(target) ? target.orderNumber : target.rmaNumber;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanReason = reason.trim() || 'Rejected by Warehouse.';
    if (type === 'order' && isOrder(target)) {
      rejectOrder(target.id, cleanReason);
    } else if (type === 'rma' && !isOrder(target)) {
      resolveRmaClaim(target.id, 'Rejected', cleanReason);
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
      <div className="b2b-card w-full max-w-md border-rose-500/40 p-6">
        <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-rose-500/15 text-rose-400">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">
                Reject {type === 'order' ? 'Order' : 'RMA'}: {ref}
              </h2>
              <p className="text-xs text-slate-400">
                A rejection reason is required. The Buyer and CEO will be automatically notified.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-300">
              Rejection Reason
            </label>
            <textarea
              required
              rows={4}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Insufficient stock for pre-order fulfilment / Payment verification required..."
              className="b2b-input resize-none"
              autoFocus
            />
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className="b2b-btn-secondary flex-1">
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg border border-rose-500/60 bg-rose-500/15 px-4 py-2 text-sm font-semibold text-rose-200 hover:bg-rose-500/25 transition"
            >
              <AlertTriangle className="h-4 w-4" /> Confirm Rejection
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
