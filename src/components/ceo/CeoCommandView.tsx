import { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Bot,
  Building2,
  CheckCircle2,
  ClipboardList,
  Clock,
  Download,
  LayoutDashboard,
  Package,
  PoundSterling,
  Printer,
  ShoppingCart,
  Sparkles,
  TrendingUp,
  Users,
  UserPlus,
} from 'lucide-react';
import { createPortal } from 'react-dom';
import { useB2BStore } from '../../context/B2BStoreContext';
import { getStockCategory } from '../../services/aiAgents';
import { formatGBP } from '../../services/invoiceGenerator';
import { Order, Product } from '../../types/b2b';
import { AuditLogsFeed } from './AuditLogsFeed';
import { CeoCopilotPanel } from './CeoCopilotPanel';
import { KpiCardsGrid } from './KpiCardsGrid';
import { MasterInventoryEod } from './MasterInventoryEod';
import { UserManagementPanel } from './UserManagementPanel';

type CeoSection = 'dashboard' | 'kpi' | 'users' | 'inventory' | 'audit';

const SIDEBAR_ITEMS: {
  id: CeoSection;
  label: string;
  description: string;
  icon: typeof LayoutDashboard;
}[] = [
  { id: 'dashboard', label: 'Dashboard', description: 'Business overview', icon: LayoutDashboard },
  { id: 'kpi', label: 'KPI Review', description: 'Revenue & performance', icon: BarChart3 },
  { id: 'users', label: 'User CRM', description: 'Buyers & team', icon: Users },
  { id: 'inventory', label: 'Master Data', description: 'Inventory & EOD', icon: Package },
  { id: 'audit', label: 'Audit Logs', description: 'Agent & team activity', icon: ClipboardList },
];

function SalesAnalyticsChart({ orders }: { orders: Order[] }) {
  const salesByDay = useMemo(
    () =>
      Array.from({ length: 7 }, (_, index) => {
        const date = new Date();
        date.setDate(date.getDate() - (6 - index));
        const revenue = orders
          .filter(
            (order) =>
              order.status === 'Approved & Dispatched' &&
              new Date(order.createdAt).toDateString() === date.toDateString()
          )
          .reduce((sum, order) => sum + order.totalAmount, 0);
        return {
          key: date.toISOString(),
          label: date.toLocaleDateString('en-GB', { weekday: 'short' }),
          date: date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }),
          revenue,
        };
      }),
    [orders]
  );
  const maxRevenue = Math.max(...salesByDay.map((day) => day.revenue), 1);
  const periodRevenue = salesByDay.reduce((sum, day) => sum + day.revenue, 0);

  return (
    <section className="b2b-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sky-400">
            <TrendingUp className="h-4 w-4" /> Sales &amp; Revenue Analytics
          </div>
          <h3 className="mt-1 text-lg font-bold text-white">Approved revenue · last 7 days</h3>
          <p className="mt-1 text-xs text-slate-400">Based on orders in the current demo data</p>
        </div>
        <div className="text-right">
          <div className="text-xl font-bold text-sky-300">{formatGBP(periodRevenue)}</div>
          <div className="text-xs text-slate-400">Recorded in period</div>
        </div>
      </div>

      <div className="mt-5 grid h-40 grid-cols-7 items-end gap-2 sm:gap-4" role="img" aria-label="Approved revenue by day for the last seven days">
        {salesByDay.map((day) => (
          <div key={day.key} className="flex h-full flex-col items-center justify-end gap-2">
            <span className="text-[10px] font-medium text-slate-400">
              {day.revenue > 0 ? formatGBP(day.revenue) : '—'}
            </span>
            <div className="flex h-24 w-full items-end rounded-t-md bg-slate-800/60">
              <div
                className="w-full rounded-t-md bg-gradient-to-t from-sky-600 to-cyan-400 shadow-[0_0_16px_rgba(14,165,233,0.22)]"
                style={{ height: `${Math.max(4, (day.revenue / maxRevenue) * 100)}%` }}
                title={`${day.date}: ${formatGBP(day.revenue)}`}
              />
            </div>
            <span className="text-[11px] font-semibold text-slate-300">{day.label}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

function OrderStatusBadge({ status }: { status: Order['status'] }) {
  const styles: Record<Order['status'], string> = {
    'Approved & Dispatched':
      'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
    'Pending Warehouse': 'border-amber-500/30 bg-amber-500/10 text-amber-300',
    Rejected: 'border-rose-500/30 bg-rose-500/10 text-rose-300',
  };
  return (
    <span className={`inline-flex rounded-full border px-2.5 py-1 text-[11px] font-semibold ${styles[status]}`}>
      {status}
    </span>
  );
}

function ExecutiveOverview({
  onSelectSection,
  onPrintSummary,
}: {
  onSelectSection: (section: CeoSection) => void;
  onPrintSummary: () => void;
}) {
  const {
    kpis,
    orders,
    buyers,
    leads,
    products,
    auditLogs,
    warehouseLogs,
    rmas,
    setActiveView,
  } = useB2BStore();

  const recentOrders = orders.slice(0, 4);
  const approvedOrders = orders.filter((order) => order.status === 'Approved & Dispatched');
  const totalUnits = products.reduce((sum, product) => sum + product.stock, 0);
  const stockAttention = products.filter((product) => product.stock < 10).length;
  const lockedBuyers = buyers.filter((buyer) => buyer.overdueLocked).length;
  const averageOrderValue = approvedOrders.length
    ? approvedOrders.reduce((sum, order) => sum + order.totalAmount, 0) / approvedOrders.length
    : 0;
  const recentAgentActivity = auditLogs.filter((log) => log.actorType === 'AI Agent').slice(0, 4);
  const newAndQualifiedLeads = leads.filter(
    (lead) => lead.status === 'New' || lead.status === 'Qualified'
  ).length;

  return (
    <div className="space-y-5">
      <section className="ceo-hero b2b-card overflow-hidden p-6 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-5">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-sky-400/30 bg-sky-500/10 px-3 py-1 text-xs font-semibold text-sky-300">
              <Building2 className="h-3.5 w-3.5" /> ApexUK Wholesale · Executive workspace
            </div>
            <h1 className="mt-4 text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Business overview
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-slate-300">
              A live view of trade applications, orders, stock and agent activity, powered by the
              figures already recorded in your workspace.
            </p>
          </div>
          <div className="flex flex-col items-start gap-3 sm:items-end">
            <PrintSummaryActions onPrint={onPrintSummary} />
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setActiveView('lead-crm')}
                className="b2b-btn-secondary"
              >
                <UserPlus className="h-4 w-4 text-sky-400" />
                Apply for Trade Account
              </button>
              <button
                type="button"
                onClick={() => setActiveView('crm-pipeline')}
                className="b2b-btn-primary"
              >
                <Activity className="h-4 w-4" />
                Live CRM Pipeline
              </button>
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby="business-kpis-heading">
        <div className="mb-3 flex items-center justify-between gap-3">
          <div>
            <h2 id="business-kpis-heading" className="text-lg font-bold text-white">
              Business performance
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">Current operating KPIs</p>
          </div>
          <button
            type="button"
            onClick={() => onSelectSection('kpi')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-sky-400 hover:text-sky-300"
          >
            Full KPI review <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
        <KpiCardsGrid />
      </section>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <section className="b2b-card p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sky-400">
                <Sparkles className="h-4 w-4" /> Live Agentic CRM Pipeline
              </div>
              <h2 className="mt-1 text-lg font-bold text-white">Trade account applications</h2>
            </div>
            <button
              type="button"
              onClick={() => setActiveView('crm-pipeline')}
              className="b2b-btn-secondary px-3 py-1.5 text-xs"
            >
              Open pipeline <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { label: 'Total leads', value: leads.length, tone: 'text-sky-300' },
              { label: 'New / qualified', value: newAndQualifiedLeads, tone: 'text-amber-300' },
              { label: 'Approved buyers', value: leads.filter((lead) => lead.status === 'Approved Buyer').length, tone: 'text-emerald-300' },
              { label: 'Disqualified', value: leads.filter((lead) => lead.status === 'Disqualified').length, tone: 'text-rose-300' },
            ].map((item) => (
              <div key={item.label} className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
                <div className="text-xs text-slate-400">{item.label}</div>
                <div className={`mt-1 text-2xl font-bold ${item.tone}`}>{item.value}</div>
              </div>
            ))}
          </div>
          <div className="mt-4 space-y-2">
            {leads.slice(0, 3).map((lead) => (
              <div key={lead.id} className="flex items-center justify-between gap-3 border-t border-slate-800/70 pt-3">
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold text-white">{lead.companyName}</div>
                  <div className="mt-0.5 text-xs text-slate-400">
                    {formatGBP(lead.estimatedMonthlyVolume)} estimated monthly volume
                  </div>
                </div>
                <span className="shrink-0 rounded-full border border-slate-700 bg-slate-800/70 px-2.5 py-1 text-[11px] font-semibold text-slate-200">
                  {lead.status}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="b2b-card overflow-hidden">
          <div className="flex items-center justify-between gap-3 border-b border-slate-800 px-5 py-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sky-400">
                <ShoppingCart className="h-4 w-4" /> Wholesale Orders
              </div>
              <h2 className="mt-1 text-lg font-bold text-white">Recent order activity</h2>
            </div>
            <button
              type="button"
              onClick={() => setActiveView('warehouse')}
              className="text-xs font-semibold text-sky-400 hover:text-sky-300"
            >
              Open warehouse <ArrowRight className="ml-1 inline h-3.5 w-3.5" />
            </button>
          </div>
          <div className="divide-y divide-slate-800/70">
            {recentOrders.map((order) => (
              <div key={order.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
                <div className="min-w-0">
                  <div className="font-mono text-xs font-semibold text-sky-300">{order.orderNumber}</div>
                  <div className="mt-1 truncate text-sm font-semibold text-white">{order.buyerName}</div>
                  <div className="mt-0.5 text-xs text-slate-400">
                    {new Date(order.createdAt).toLocaleDateString('en-GB')} · {order.paymentMode}
                  </div>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <span className="text-sm font-bold text-white">{formatGBP(order.totalAmount)}</span>
                  <OrderStatusBadge status={order.status} />
                </div>
              </div>
            ))}
            {recentOrders.length === 0 && (
              <p className="px-5 py-8 text-center text-sm text-slate-400">No wholesale orders recorded yet.</p>
            )}
          </div>
        </section>

        <SalesAnalyticsChart orders={orders} />

        <section className="b2b-card p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sky-400">
                <Users className="h-4 w-4" /> Buyer Management
              </div>
              <h2 className="mt-1 text-lg font-bold text-white">Trade account portfolio</h2>
            </div>
            <button
              type="button"
              onClick={() => onSelectSection('users')}
              className="b2b-btn-secondary px-3 py-1.5 text-xs"
            >
              Manage buyers <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="mt-4 grid grid-cols-3 gap-3">
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
              <div className="text-xs text-slate-400">Buyer accounts</div>
              <div className="mt-1 text-xl font-bold text-white">{buyers.length}</div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
              <div className="text-xs text-slate-400">Credit facilities</div>
              <div className="mt-1 text-lg font-bold text-sky-300">
                {formatGBP(buyers.reduce((sum, buyer) => sum + buyer.creditLimit, 0))}
              </div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
              <div className="text-xs text-slate-400">Credit locks</div>
              <div className={`mt-1 text-xl font-bold ${lockedBuyers > 0 ? 'text-amber-300' : 'text-emerald-300'}`}>
                {lockedBuyers}
              </div>
            </div>
          </div>
          <div className="mt-4 space-y-2">
            {buyers.slice(0, 2).map((buyer) => (
              <div key={buyer.id} className="flex items-center justify-between gap-3 border-t border-slate-800/70 pt-3">
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold text-white">{buyer.companyName}</div>
                  <div className="text-xs text-slate-400">{buyer.pastOrdersCount} recorded orders</div>
                </div>
                <span className={`text-xs font-semibold ${buyer.overdueLocked ? 'text-amber-300' : 'text-emerald-300'}`}>
                  {buyer.overdueLocked ? 'Credit locked' : 'In good standing'}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="b2b-card p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sky-400">
                <Package className="h-4 w-4" /> Warehouse &amp; Inventory
              </div>
              <h2 className="mt-1 text-lg font-bold text-white">Stock health snapshot</h2>
            </div>
            <button
              type="button"
              onClick={() => onSelectSection('inventory')}
              className="b2b-btn-secondary px-3 py-1.5 text-xs"
            >
              Master data <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
              <div className="text-xs text-slate-400">Units on hand</div>
              <div className="mt-1 text-xl font-bold text-white">{totalUnits.toLocaleString('en-GB')}</div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
              <div className="text-xs text-slate-400">Low / out of stock SKUs</div>
              <div className={`mt-1 text-xl font-bold ${stockAttention > 0 ? 'text-amber-300' : 'text-emerald-300'}`}>
                {stockAttention}
              </div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
              <div className="text-xs text-slate-400">Orders awaiting review</div>
              <div className="mt-1 text-xl font-bold text-sky-300">{kpis.pendingApprovals}</div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
              <div className="text-xs text-slate-400">RMA queue</div>
              <div className="mt-1 text-xl font-bold text-sky-300">
                {rmas.filter((rma) => rma.status === 'Pending Warehouse').length}
              </div>
            </div>
          </div>
          {warehouseLogs[0] && (
            <p className="mt-4 border-t border-slate-800/70 pt-3 text-xs leading-5 text-slate-400">
              Latest warehouse action: <span className="font-semibold text-slate-200">{warehouseLogs[0].reference}</span>
              {' · '}{warehouseLogs[0].summary}
            </p>
          )}
        </section>

        <section className="b2b-card p-5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sky-400">
            <Bot className="h-4 w-4" /> AI Agent Activity
          </div>
          <h2 className="mt-1 text-lg font-bold text-white">Recent automated decisions</h2>
          <div className="mt-4 space-y-3">
            {recentAgentActivity.map((log) => (
              <div key={log.id} className="flex gap-3 border-t border-slate-800/70 pt-3">
                <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-sky-400" />
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-white">{log.action}</div>
                  <p className="mt-0.5 line-clamp-2 text-xs leading-5 text-slate-400">{log.details}</p>
                  <div className="mt-1 text-[11px] text-slate-500">
                    {log.actorName} · {new Date(log.timestamp).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
              </div>
            ))}
            {recentAgentActivity.length === 0 && (
              <p className="border-t border-slate-800/70 pt-3 text-sm text-slate-400">No agent activity has been recorded yet.</p>
            )}
          </div>
        </section>

        <section className="b2b-card p-5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sky-400">
            <Activity className="h-4 w-4" /> Business Performance Insights
          </div>
          <h2 className="mt-1 text-lg font-bold text-white">Current trading indicators</h2>
          <div className="mt-4 space-y-3">
            <div className="flex items-center justify-between gap-3 border-b border-slate-800/70 pb-3">
              <span className="flex items-center gap-2 text-sm text-slate-300">
                <PoundSterling className="h-4 w-4 text-emerald-400" /> Average approved order
              </span>
              <strong className="text-sm text-white">{formatGBP(averageOrderValue)}</strong>
            </div>
            <div className="flex items-center justify-between gap-3 border-b border-slate-800/70 pb-3">
              <span className="flex items-center gap-2 text-sm text-slate-300">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" /> Approved orders
              </span>
              <strong className="text-sm text-white">{kpis.approvedOrders}</strong>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2 text-sm text-slate-300">
                <Clock className="h-4 w-4 text-amber-400" /> Pending order approvals
              </span>
              <strong className="text-sm text-white">{kpis.pendingApprovals}</strong>
            </div>
          </div>
          {stockAttention > 0 && (
            <div className="mt-4 flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs leading-5 text-amber-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              {stockAttention} SKU{stockAttention === 1 ? '' : 's'} currently have low or zero stock.
              Review Master Data before confirming new wholesale orders.
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export function CeoCommandView() {
  const [section, setSection] = useState<CeoSection>('dashboard');
  const [reportGeneratedAt, setReportGeneratedAt] = useState(() => new Date());
  const handlePrintSummary = () => {
    setReportGeneratedAt(new Date());
    window.requestAnimationFrame(() => window.print());
  };

  return (
    <>
      <div className="ceo-workspace grid min-w-0 grid-cols-1 items-start gap-5 xl:grid-cols-[13rem_minmax(0,1fr)_19rem]">
      <aside className="ceo-sidebar b2b-card p-4 xl:sticky xl:top-24">
        <div className="flex items-center gap-3 border-b border-slate-800 px-1 pb-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-blue-700 text-white shadow-glow">
            <Building2 className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="truncate text-sm font-bold text-white">ApexUK Executive</div>
            <div className="text-xs text-slate-400">CEO / Admin</div>
          </div>
        </div>

        <div className="px-2 pt-4 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">
          Workspace
        </div>
        <nav className="mt-2 space-y-1" aria-label="CEO dashboard navigation">
          {SIDEBAR_ITEMS.map(({ id, label, description, icon: Icon }) => {
            const active = section === id;
            return (
              <button
                key={id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => setSection(id)}
                className={`ceo-sidebar-link group flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition ${
                  active
                    ? 'border-sky-500/40 bg-sky-500/15 text-sky-200 shadow-sm'
                    : 'border-transparent text-slate-300 hover:border-slate-700 hover:bg-slate-800/60'
                }`}
              >
                <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-sky-400' : 'text-slate-400 group-hover:text-sky-300'}`} />
                <span className="min-w-0">
                  <span className="block text-sm font-semibold">{label}</span>
                  <span className="block text-[11px] text-slate-500">{description}</span>
                </span>
              </button>
            );
          })}
        </nav>

        <div className="mt-5 border-t border-slate-800 pt-4">
          <div className="px-2 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">
            Quick actions
          </div>
          <QuickActionLinks />
        </div>
      </aside>

      <div className="min-w-0 space-y-5">
        {section === 'dashboard' && (
          <ExecutiveOverview
            onSelectSection={setSection}
            onPrintSummary={handlePrintSummary}
          />
        )}
        {section === 'kpi' && (
          <div className="space-y-5">
            <PageHeading
              eyebrow="Executive reporting"
              title="KPI Review"
              description="Revenue, order throughput and profitability from recorded business activity."
              onPrintSummary={handlePrintSummary}
            />
            <KpiCardsGrid />
            <KpiAnalytics />
          </div>
        )}
        {section === 'users' && (
          <div className="space-y-5">
            <PageHeading
              eyebrow="Account administration"
              title="User CRM"
              description="Manage your team, review buyer credit controls and follow the live lead pipeline."
            />
            <UserManagementPanel />
          </div>
        )}
        {section === 'inventory' && (
          <div className="space-y-5">
            <PageHeading
              eyebrow="Operations"
              title="Master Data"
              description="Live stock valuation, inventory status and end-of-day reporting."
            />
            <MasterInventoryEod />
          </div>
        )}
        {section === 'audit' && (
          <div className="space-y-5">
            <PageHeading
              eyebrow="Governance"
              title="Audit Logs"
              description="A time-ordered record of human actions and automated agent decisions."
            />
            <AuditLogsFeed />
          </div>
        )}
      </div>

      <div className="min-w-0 xl:sticky xl:top-24">
        <CeoCopilotPanel />
      </div>
      </div>
      {createPortal(<PrintSummaryReport generatedAt={reportGeneratedAt} />, document.body)}
    </>
  );
}

function QuickActionLinks() {
  const { setActiveView } = useB2BStore();
  return (
    <div className="mt-2 space-y-1">
      <button
        type="button"
        onClick={() => setActiveView('lead-crm')}
        className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold text-slate-300 transition hover:bg-slate-800/60 hover:text-white"
      >
        <UserPlus className="h-3.5 w-3.5 text-sky-400" /> Apply for trade account
      </button>
      <button
        type="button"
        onClick={() => setActiveView('crm-pipeline')}
        className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold text-slate-300 transition hover:bg-slate-800/60 hover:text-white"
      >
        <Activity className="h-3.5 w-3.5 text-sky-400" /> Live CRM pipeline
      </button>
    </div>
  );
}

function PageHeading({
  eyebrow,
  title,
  description,
  onPrintSummary,
}: {
  eyebrow: string;
  title: string;
  description: string;
  onPrintSummary?: () => void;
}) {
  return (
    <header className="ceo-hero b2b-card p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-sky-400">{eyebrow}</div>
          <h1 className="mt-1 text-2xl font-bold text-white">{title}</h1>
          <p className="mt-2 text-sm text-slate-400">{description}</p>
        </div>
        {onPrintSummary && <PrintSummaryActions onPrint={onPrintSummary} />}
      </div>
    </header>
  );
}

function PrintSummaryActions({ onPrint }: { onPrint: () => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      <button type="button" onClick={onPrint} className="b2b-btn-primary">
        <Printer className="h-4 w-4" />
        Print Summary
      </button>
      <button
        type="button"
        onClick={onPrint}
        className="b2b-btn-secondary"
        title="Choose Save as PDF in the browser print dialog"
      >
        <Download className="h-4 w-4" />
        Download PDF
      </button>
    </div>
  );
}

function PrintSummaryReport({ generatedAt }: { generatedAt: Date }) {
  const { alerts, auditLogs, leads, orders, products, rmas } = useB2BStore();
  const approvedRevenue = orders
    .filter((order) => order.status === 'Approved & Dispatched')
    .reduce((total, order) => total + order.totalAmount, 0);
  const pendingLeads = leads.filter(
    (lead) => lead.status === 'New' || lead.status === 'Qualified'
  );
  const pendingOrders = orders.filter((order) => order.status === 'Pending Warehouse');
  const pendingRmas = rmas.filter((rma) => rma.status === 'Pending Warehouse');
  const activeAlerts = alerts.filter((alert) => !alert.acknowledged).slice(0, 15);
  const recentAgentActivity = auditLogs
    .filter((log) => log.actorType === 'AI Agent')
    .slice(0, 8);
  const inventoryGroups: { status: string; products: Product[] }[] = [
    {
      status: 'Low stock',
      products: products.filter((product) => getStockCategory(product) === 'Low Stock'),
    },
    {
      status: 'Out of stock',
      products: products.filter((product) => getStockCategory(product) === 'Out of Stock'),
    },
    {
      status: 'Dead stock',
      products: products.filter((product) => getStockCategory(product) === 'Dead Stock'),
    },
  ];
  const inventoryRows = inventoryGroups.flatMap(({ status, products: groupProducts }) =>
    groupProducts.map((product) => ({ status, product }))
  );

  return (
    <section className="print-summary" aria-label="ApexUK Wholesale executive summary">
      <header className="print-summary-header">
        <p>ApexUK Wholesale</p>
        <h1>Executive Summary</h1>
        <p>Generated {generatedAt.toLocaleString('en-GB')}</p>
      </header>

      <section className="print-summary-section">
        <h2>Key performance indicators</h2>
        <div className="print-summary-metrics">
          <div className="print-summary-card">
            <span>Total trade applications</span>
            <strong>{leads.length}</strong>
          </div>
          <div className="print-summary-card">
            <span>Total orders</span>
            <strong>{orders.length}</strong>
          </div>
          <div className="print-summary-card">
            <span>Approved revenue</span>
            <strong>{formatGBP(approvedRevenue)}</strong>
          </div>
          <div className="print-summary-card">
            <span>Pending RMAs</span>
            <strong>{pendingRmas.length}</strong>
          </div>
        </div>
      </section>

      <section className="print-summary-section print-summary-card">
        <h2>Inventory status</h2>
        <table>
          <thead>
            <tr>
              <th>Status</th>
              <th>Product</th>
              <th>SKU</th>
              <th>Quantity</th>
            </tr>
          </thead>
          <tbody>
            {inventoryRows.length > 0 ? (
              inventoryRows.map(({ status, product }) => (
                <tr key={`${status}-${product.id}`}>
                  <td>{status}</td>
                  <td>{product.name}</td>
                  <td>{product.sku}</td>
                  <td>{product.stock}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={4}>No low, out-of-stock, or dead-stock products.</td>
              </tr>
            )}
          </tbody>
        </table>
      </section>

      <section className="print-summary-section print-summary-columns">
        <article className="print-summary-card">
          <h2>Recent agent activity</h2>
          {recentAgentActivity.length > 0 ? (
            <ul>
              {recentAgentActivity.map((log) => (
                <li key={log.id}>
                  <strong>{log.action}</strong>
                  <span>{log.details}</span>
                  <small>
                    {log.actorName} · {new Date(log.timestamp).toLocaleString('en-GB')}
                  </small>
                </li>
              ))}
            </ul>
          ) : (
            <p>No agent activity has been recorded.</p>
          )}
        </article>
        <article className="print-summary-card">
          <h2>1-Min Alert Ticker</h2>
          {activeAlerts.length > 0 ? (
            <ul>
              {activeAlerts.map((alert) => (
                <li key={alert.id}>
                  <strong>{alert.title}</strong>
                  <span>{alert.message}</span>
                  <small>
                    {alert.sourceAgent} · {new Date(alert.timestamp).toLocaleString('en-GB')}
                  </small>
                </li>
              ))}
            </ul>
          ) : (
            <p>No active alerts.</p>
          )}
        </article>
      </section>

      <section className="print-summary-section print-summary-columns">
        <article className="print-summary-card">
          <h2>Pending CRM pipeline approvals ({pendingLeads.length})</h2>
          {pendingLeads.length > 0 ? (
            <ul>
              {pendingLeads.map((lead) => (
                <li key={lead.id}>
                  <strong>{lead.companyName}</strong>
                  <span>{lead.status}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p>No pending CRM applications.</p>
          )}
        </article>
        <article className="print-summary-card">
          <h2>Pending warehouse dispatch ({pendingOrders.length})</h2>
          {pendingOrders.length > 0 ? (
            <ul>
              {pendingOrders.map((order) => (
                <li key={order.id}>
                  <strong>{order.orderNumber} · {order.buyerName}</strong>
                  <span>{formatGBP(order.totalAmount)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p>No pending warehouse orders.</p>
          )}
          <h3>Pending RMAs ({pendingRmas.length})</h3>
          {pendingRmas.length > 0 ? (
            <ul>
              {pendingRmas.map((rma) => (
                <li key={rma.id}>
                  <strong>{rma.rmaNumber} · {rma.buyerName}</strong>
                  <span>{rma.productName}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p>No pending RMA claims.</p>
          )}
        </article>
      </section>
    </section>
  );
}

function KpiAnalytics() {
  const { orders, kpis } = useB2BStore();
  const approvedOrders = orders.filter((order) => order.status === 'Approved & Dispatched');
  const profitMargin = approvedOrders.reduce((sum, order) => sum + order.subtotal, 0)
    ? (kpis.netProfitAfterVat /
        approvedOrders.reduce((sum, order) => sum + order.subtotal, 0)) *
      100
    : 0;

  return (
    <div className="grid grid-cols-1 gap-5 2xl:grid-cols-2">
      <SalesAnalyticsChart orders={orders} />
      <section className="b2b-card p-5">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sky-400">
          <BarChart3 className="h-4 w-4" /> Recorded order mix
        </div>
        <h2 className="mt-1 text-lg font-bold text-white">Wholesale throughput</h2>
        <div className="mt-4 space-y-4">
          {[
            { label: 'Approved & dispatched', count: kpis.approvedOrders, tone: 'bg-emerald-500' },
            { label: 'Pending warehouse', count: kpis.pendingApprovals, tone: 'bg-amber-400' },
            { label: 'Rejected', count: kpis.rejectedOrders, tone: 'bg-rose-500' },
          ].map((item) => {
            const count = kpis.approvedOrders + kpis.pendingApprovals + kpis.rejectedOrders;
            const width = count ? (item.count / count) * 100 : 0;
            return (
              <div key={item.label}>
                <div className="mb-1.5 flex justify-between text-xs">
                  <span className="text-slate-300">{item.label}</span>
                  <strong className="text-white">{item.count}</strong>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-800">
                  <div className={`h-full rounded-full ${item.tone}`} style={{ width: `${width}%` }} />
                </div>
              </div>
            );
          })}
          <div className="flex items-center justify-between border-t border-slate-800 pt-3 text-sm">
            <span className="text-slate-400">Recorded net margin</span>
            <strong className="text-sky-300">{profitMargin.toFixed(1)}%</strong>
          </div>
        </div>
      </section>
    </div>
  );
}
