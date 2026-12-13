import { useState } from 'react';
import { Bot, X } from 'lucide-react';
import { useB2BStore } from '../../context/B2BStoreContext';

interface AiWarehouseSummaryModalProps {
  open: boolean;
  onClose: () => void;
}

export function AiWarehouseSummaryModal({ open, onClose }: AiWarehouseSummaryModalProps) {
  const { generateAiWarehouseSummary } = useB2BStore();
  const [summary, setSummary] = useState('');
  const [generated, setGenerated] = useState(false);

  const handleGenerate = () => {
    setSummary(generateAiWarehouseSummary());
    setGenerated(true);
  };

  const handleClose = () => {
    setGenerated(false);
    setSummary('');
    onClose();
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
      <div className="b2b-card w-full max-w-2xl border-slate-700/80 p-6">
        <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-sky-500/15 text-sky-400">
              <Bot className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">AI Warehouse Executive Snapshot</h2>
              <p className="text-xs text-slate-400">
                1-click instant health report on stock, dead-stock, and pending action items.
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

        <div className="mt-5">
          {!generated ? (
            <div className="text-center">
              <Bot className="mx-auto h-14 w-14 text-sky-400 opacity-70" />
              <p className="mt-3 text-sm text-slate-300">
                Click below to generate an instant AI analysis of your complete warehouse health.
              </p>
              <button
                type="button"
                onClick={handleGenerate}
                className="b2b-btn-primary mt-4 px-6 py-2.5"
              >
                <Bot className="h-4 w-4" /> Generate AI Warehouse Summary
              </button>
            </div>
          ) : (
            <>
              <div className="rounded-xl border border-sky-500/30 bg-slate-950/80 p-4">
                <pre className="whitespace-pre-wrap font-mono text-xs leading-relaxed text-slate-200">
                  {summary}
                </pre>
              </div>
              <div className="mt-4 flex justify-between gap-3">
                <button
                  type="button"
                  onClick={handleGenerate}
                  className="b2b-btn-secondary text-xs"
                >
                  Refresh
                </button>
                <button type="button" onClick={handleClose} className="b2b-btn-primary">
                  Done
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
