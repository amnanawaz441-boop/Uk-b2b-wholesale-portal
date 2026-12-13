import {
  CheckCircle2,
  Clock,
  PoundSterling,
  TrendingUp,
  Users,
  XCircle,
} from 'lucide-react';
import { useB2BStore } from '../../context/B2BStoreContext';
import { formatGBP } from '../../services/invoiceGenerator';

export function KpiCardsGrid() {
  const { kpis } = useB2BStore();

  const cards = [
    {
      label: 'New CRM Leads',
      value: kpis.newCrmLeads,
      sub: 'Total pipeline entries',
      icon: Users,
      color: 'text-sky-300',
      border: 'border-sky-500/30',
      bg: 'bg-sky-500/10',
    },
    {
      label: "Yesterday's Sales",
      value: formatGBP(kpis.yesterdaysSales),
      sub: 'Approved & dispatched revenue',
      icon: PoundSterling,
      color: 'text-emerald-300',
      border: 'border-emerald-500/30',
      bg: 'bg-emerald-500/10',
    },
    {
      label: 'Net Profit (After 20% VAT)',
      value: formatGBP(kpis.netProfitAfterVat),
      sub: 'All-time approved orders',
      icon: TrendingUp,
      color: 'text-sky-300',
      border: 'border-sky-500/30',
      bg: 'bg-sky-500/10',
    },
    {
      label: 'Approved Orders',
      value: kpis.approvedOrders,
      sub: 'Dispatched & invoiced',
      icon: CheckCircle2,
      color: 'text-emerald-300',
      border: 'border-emerald-500/30',
      bg: 'bg-emerald-500/10',
    },
    {
      label: 'Pending Approvals',
      value: kpis.pendingApprovals,
      sub: 'Awaiting Warehouse action',
      icon: Clock,
      color: 'text-amber-300',
      border: 'border-amber-500/30',
      bg: 'bg-amber-500/10',
    },
    {
      label: 'Rejected Orders',
      value: kpis.rejectedOrders,
      sub: 'Buyer & CEO notified',
      icon: XCircle,
      color: 'text-rose-300',
      border: 'border-rose-500/30',
      bg: 'bg-rose-500/10',
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 2xl:grid-cols-3">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className={`b2b-card border ${card.border} ${card.bg} p-4`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  {card.label}
                </div>
                <div className={`mt-1.5 text-2xl font-bold leading-none ${card.color}`}>
                  {card.value}
                </div>
                <div className="mt-1 text-xs text-slate-500">{card.sub}</div>
              </div>
              <div className={`shrink-0 rounded-lg p-2 ${card.bg}`}>
                <Icon className={`h-5 w-5 ${card.color}`} />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
