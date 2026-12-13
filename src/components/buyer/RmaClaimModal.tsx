import { useState } from 'react';
import { Bot, RefreshCw, Send, X } from 'lucide-react';
import { useB2BStore } from '../../context/B2BStoreContext';

interface RmaClaimModalProps {
  open: boolean;
  onClose: () => void;
}

export function RmaClaimModal({ open, onClose }: RmaClaimModalProps) {
  const { submitRmaClaim } = useB2BStore();
  const [serial, setSerial] = useState('');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [rmaNumber, setRmaNumber] = useState('');

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!serial.trim()) return;
    setSubmitting(true);
    try {
      const claim = await submitRmaClaim({ serialOrImei: serial, reason });
      setRmaNumber(claim.rmaNumber);
      setSubmitted(true);
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    setSerial('');
    setReason('');
    setSubmitted(false);
    setRmaNumber('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
      <div className="b2b-card w-full max-w-lg border-slate-700/80 p-6">
        <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-sky-500/15 text-sky-400">
              <RefreshCw className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Claim Warranty / RMA Return</h2>
              <p className="text-xs text-slate-400">
                Agent 2 (RMA Verification) will verify your Serial/IMEI against dispatched orders.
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

        {submitted ? (
          <div className="mt-5 text-center">
            <Bot className="mx-auto h-12 w-12 text-sky-400" />
            <h3 className="mt-3 text-lg font-bold text-white">
              RMA Claim Submitted
            </h3>
            <p className="mt-1 text-sm text-slate-300">
              Claim <span className="font-mono font-bold text-sky-300">{rmaNumber}</span> has been verified by Agent 2 and routed to the Warehouse Queue.
            </p>
            <button
              type="button"
              onClick={handleClose}
              className="b2b-btn-primary mt-4"
            >
              Close
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                Serial / IMEI Number
              </label>
              <input
                required
                type="text"
                value={serial}
                onChange={(e) => setSerial(e.target.value)}
                placeholder="e.g. 358914091002119"
                className="b2b-input font-mono"
              />
              <p className="mt-1 text-[11px] text-slate-500">
                Use IMEI <span className="font-mono text-sky-400">358914091002119</span> from order UK-ORD-2026-9001 to test a valid match.
              </p>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                Reason for Return / Warranty Claim
              </label>
              <textarea
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Describe the fault or warranty issue..."
                className="b2b-input resize-none"
              />
            </div>

            <div className="flex gap-3 border-t border-slate-800 pt-4">
              <button
                type="button"
                onClick={handleClose}
                className="b2b-btn-secondary flex-1"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="b2b-btn-primary flex-1"
              >
                <Send className="h-4 w-4" />
                {submitting ? 'Agent 2 Verifying...' : 'Submit RMA Claim'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
