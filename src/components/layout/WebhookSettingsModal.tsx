import { useState } from 'react';
import { CheckCircle2, Link2, Webhook, X } from 'lucide-react';
import { useB2BStore } from '../../context/B2BStoreContext';
import { WebhookConfig } from '../../types/b2b';

interface WebhookSettingsModalProps {
  open: boolean;
  onClose: () => void;
}

export function WebhookSettingsModal({ open, onClose }: WebhookSettingsModalProps) {
  const { webhooks, setWebhooks } = useB2BStore();
  const [draft, setDraft] = useState<WebhookConfig>(webhooks);
  const [savedToast, setSavedToast] = useState(false);

  if (!open) return null;

  const fields: { key: keyof WebhookConfig; label: string; hint: string }[] = [
    {
      key: 'leadWebhookUrl',
      label: 'Step 0: Lead Qualification Webhook (n8n / Make.com)',
      hint: 'Triggered when a UK visitor submits the B2B Trade Account application.',
    },
    {
      key: 'newOrderWebhookUrl',
      label: 'Webhook 1: New Order & Risk Agent',
      hint: 'Triggered when Buyer clicks Place Order (Agent 1 Customer Risk Profiler).',
    },
    {
      key: 'billingDispatchWebhookUrl',
      label: 'Webhook 2: Billing & Dispatch Agent',
      hint: 'Triggered when Warehouse Mate assigns IMEIs and approves dispatch.',
    },
    {
      key: 'ceoCopilotWebhookUrl',
      label: 'Webhook 3: CEO AI Copilot',
      hint: 'Optional external endpoint for CEO Copilot natural-language Q&A.',
    },
    {
      key: 'rmaClaimWebhookUrl',
      label: 'Webhook 4: Warranty / RMA Verification Agent',
      hint: 'Triggered when Buyer submits a Serial/IMEI Warranty or RMA claim.',
    },
  ];

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setWebhooks(draft);
    setSavedToast(true);
    setTimeout(() => {
      setSavedToast(false);
      onClose();
    }, 700);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
      <div className="b2b-card w-full max-w-2xl border-slate-700/80 p-6">
        <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-sky-500/15 text-sky-400">
              <Webhook className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">
                External Automation Webhooks (n8n / Make.com)
              </h2>
              <p className="text-xs text-slate-400">
                All workflows run out-of-the-box in local reactive simulation. Paste optional
                webhook URLs below to mirror live JSON payloads externally.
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

        <form onSubmit={handleSave} className="mt-5 space-y-4">
          {fields.map((f) => (
            <div key={f.key}>
              <label className="mb-1 flex items-center gap-2 text-xs font-semibold text-slate-200">
                <Link2 className="h-3.5 w-3.5 text-sky-400" />
                {f.label}
              </label>
              <input
                type="url"
                value={draft[f.key]}
                onChange={(e) => setDraft({ ...draft, [f.key]: e.target.value })}
                placeholder="https://your-n8n-instance.com/webhook/..."
                className="b2b-input font-mono text-xs"
              />
              <p className="mt-1 text-[11px] text-slate-500">{f.hint}</p>
            </div>
          ))}

          <div className="flex items-center justify-between border-t border-slate-800 pt-4">
            <div className="text-xs text-emerald-400">
              {savedToast && (
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <CheckCircle2 className="h-4 w-4" /> Webhook configuration saved
                </span>
              )}
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={onClose} className="b2b-btn-secondary">
                Cancel
              </button>
              <button type="submit" className="b2b-btn-primary">
                Save Webhook URLs
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
