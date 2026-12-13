import { useState } from 'react';
import { ArrowRight, Bot, Building2, CheckCircle2, Sparkles, XCircle } from 'lucide-react';
import { useB2BStore } from '../../context/B2BStoreContext';
import { formatGBP } from '../../services/invoiceGenerator';
import { Lead } from '../../types/b2b';

export function TradeApplicationForm({ isAuthenticated }: { isAuthenticated: boolean }) {
  const { submitLeadApplication, setActiveView } = useB2BStore();

  const [companyName, setCompanyName] = useState('');
  const [vatNumber, setVatNumber] = useState('');
  const [email, setEmail] = useState('');
  const [volume, setVolume] = useState('28000');
  const [submitting, setSubmitting] = useState(false);
  const [lastResult, setLastResult] = useState<Lead | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    const created = await submitLeadApplication({
      companyName,
      vatNumber,
      email,
      estimatedMonthlyVolume: Number(volume) || 0,
    });
    setLastResult(created);
    setSubmitting(false);
    if (created.status === 'Approved Buyer') {
      setCompanyName('');
      setVatNumber('');
      setEmail('');
    }
  };

  const fillPreset = (preset: 'hot' | 'fake') => {
    if (preset === 'hot') {
      setCompanyName('London Prime Tech Wholesale Ltd');
      setVatNumber('GB619283745');
      setEmail('purchasing@londonprimetech.co.uk');
      setVolume('35000');
    } else {
      setCompanyName('Test Reseller');
      setVatNumber('XX123');
      setEmail('spam@tempmail.xyz');
      setVolume('400');
    }
  };

  return (
    <div className="b2b-card p-6">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 pb-4">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-sky-500/30 bg-sky-500/10 px-2.5 py-0.5 text-xs font-medium text-sky-300">
            <Bot className="h-3.5 w-3.5" /> Step 0 • AI Lead Qualification Agent
          </div>
          <h2 className="mt-2 text-xl font-bold text-white">
            Apply for UK B2B Trade Account
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Verifies UK VAT registration, scores lead (Hot/Warm/Low), assigns Net-30 credit,
            and auto-provisions verified buyers into View 1.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => fillPreset('hot')}
            className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium text-emerald-300 hover:bg-emerald-500/20"
          >
            Demo Valid UK Buyer
          </button>
          <button
            type="button"
            onClick={() => fillPreset('fake')}
            className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-[11px] font-medium text-rose-300 hover:bg-rose-500/20"
          >
            Demo Fake/Unqualified
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-300">
            UK Company Legal Name
          </label>
          <input
            required
            type="text"
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            placeholder="e.g. Midlands Electronics Retail Ltd"
            className="b2b-input"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-300">
              UK VAT Number (GB + 9 or 12 digits)
            </label>
            <input
              required
              type="text"
              value={vatNumber}
              onChange={(e) => setVatNumber(e.target.value)}
              placeholder="GB123456789"
              className="b2b-input font-mono uppercase"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-300">
              Estimated Monthly Volume (£ GBP)
            </label>
            <input
              required
              type="number"
              min={0}
              step={500}
              value={volume}
              onChange={(e) => setVolume(e.target.value)}
              className="b2b-input"
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-300">
            Business Procurement Email
          </label>
          <input
            required
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="procurement@company.co.uk"
            className="b2b-input"
          />
        </div>

        <button type="submit" disabled={submitting} className="b2b-btn-primary w-full py-2.5">
          <Sparkles className="h-4 w-4" />
          <span>{submitting ? 'AI Lead Agent Verifying...' : 'Submit & Run AI Lead Qualification'}</span>
        </button>
      </form>

      {lastResult && (
        <div
          className={`mt-5 rounded-xl border p-4 ${
            lastResult.status === 'Approved Buyer'
              ? 'border-emerald-500/40 bg-emerald-500/10'
              : 'border-rose-500/40 bg-rose-500/10'
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2">
              {lastResult.status === 'Approved Buyer' ? (
                <CheckCircle2 className="h-5 w-5 text-emerald-400" />
              ) : (
                <XCircle className="h-5 w-5 text-rose-400" />
              )}
              <div>
                <div className="text-sm font-bold text-white">
                  {lastResult.companyName} — {lastResult.status} ({lastResult.score} Lead)
                </div>
                <p className="mt-1 text-xs text-slate-300">{lastResult.qualificationReason}</p>
              </div>
            </div>
            {lastResult.status === 'Approved Buyer' && (
              <span className="shrink-0 rounded-lg bg-slate-950/80 px-2.5 py-1 text-xs font-bold text-emerald-300">
                {formatGBP(lastResult.assignedCreditLimit)} Net-30
              </span>
            )}
          </div>

          {lastResult.status === 'Approved Buyer' && (
            <div className="mt-3 flex items-center justify-between border-t border-emerald-500/20 pt-3">
              <span className="flex items-center gap-1.5 text-xs text-emerald-200">
                <Building2 className="h-3.5 w-3.5" /> Auto-created Buyer Account &amp; emailed portal login
              </span>
              {isAuthenticated ? (
                <button
                  type="button"
                  onClick={() => setActiveView('buyer')}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-sky-300 hover:text-sky-200"
                >
                  Open Buyer Portal (View 1) <ArrowRight className="h-3.5 w-3.5" />
                </button>
              ) : (
                <span className="text-xs text-slate-400">
                  Sign in to open a role-specific dashboard.
                </span>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
