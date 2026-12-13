import { Flame, ShieldAlert, Sparkles, ThermometerSun } from 'lucide-react';
import { useB2BStore } from '../../context/B2BStoreContext';
import { formatGBP } from '../../services/invoiceGenerator';

export function CrmPipelineTable() {
  const { leads, setActiveBuyerId, setActiveView } = useB2BStore();

  const scoreBadge = (score: 'Hot' | 'Warm' | 'Low') => {
    if (score === 'Hot') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full border border-orange-500/40 bg-orange-500/15 px-2 py-0.5 text-[11px] font-semibold text-orange-300">
          <Flame className="h-3 w-3" /> Hot
        </span>
      );
    }
    if (score === 'Warm') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-300">
          <ThermometerSun className="h-3 w-3" /> Warm
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/40 bg-rose-500/15 px-2 py-0.5 text-[11px] font-semibold text-rose-300">
        <ShieldAlert className="h-3 w-3" /> Low
      </span>
    );
  };

  const statusBadge = (status: string) => {
    switch (status) {
      case 'Approved Buyer':
        return 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300';
      case 'Qualified':
        return 'border-sky-500/40 bg-sky-500/15 text-sky-300';
      case 'Disqualified':
        return 'border-rose-500/40 bg-rose-500/15 text-rose-300';
      default:
        return 'border-slate-600 bg-slate-800 text-slate-300';
    }
  };

  return (
    <div className="b2b-card p-6">
      <div className="flex items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sky-400">
            <Sparkles className="h-3.5 w-3.5" /> Live Agentic CRM Pipeline
          </div>
          <h3 className="mt-1 text-lg font-bold text-white">
            Lead Qualification Feed (New → Qualified → Approved Buyer)
          </h3>
        </div>
        <span className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1 text-xs font-semibold text-slate-300">
          {leads.length} Total Leads
        </span>
      </div>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-800 text-[11px] uppercase tracking-wider text-slate-400">
              <th className="py-3 pr-4">UK Company &amp; VAT</th>
              <th className="py-3 pr-4">Est. Monthly</th>
              <th className="py-3 pr-4">AI Score</th>
              <th className="py-3 pr-4">Credit Assigned</th>
              <th className="py-3 pr-4">Pipeline Status</th>
              <th className="py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70">
            {leads.map((lead) => (
              <tr key={lead.id} className="hover:bg-slate-800/30">
                <td className="py-3 pr-4">
                  <div className="font-semibold text-white">{lead.companyName}</div>
                  <div className="font-mono text-[11px] text-slate-400">
                    {lead.vatNumber} • {lead.email}
                  </div>
                  <div className="mt-1 text-[11px] text-slate-500">{lead.qualificationReason}</div>
                </td>
                <td className="py-3 pr-4 font-semibold text-slate-200">
                  {formatGBP(lead.estimatedMonthlyVolume)}
                </td>
                <td className="py-3 pr-4">{scoreBadge(lead.score)}</td>
                <td className="py-3 pr-4">
                  {lead.assignedCreditLimit > 0 ? (
                    <span className="font-semibold text-emerald-300">
                      {formatGBP(lead.assignedCreditLimit)} ({lead.paymentTerms})
                    </span>
                  ) : (
                    <span className="text-slate-500">None</span>
                  )}
                </td>
                <td className="py-3 pr-4">
                  <span
                    className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${statusBadge(
                      lead.status
                    )}`}
                  >
                    {lead.status}
                  </span>
                </td>
                <td className="py-3 text-right">
                  {lead.autoBuyerId ? (
                    <button
                      type="button"
                      onClick={() => {
                        setActiveBuyerId(lead.autoBuyerId!);
                        setActiveView('buyer');
                      }}
                      className="rounded-lg border border-sky-500/40 bg-sky-500/10 px-2.5 py-1 text-[11px] font-semibold text-sky-300 hover:bg-sky-500/20"
                    >
                      Open Portal
                    </button>
                  ) : (
                    <span className="text-[11px] text-slate-500">—</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
