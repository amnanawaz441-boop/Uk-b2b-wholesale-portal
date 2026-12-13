import {
  Building2,
  Cpu,
  LogOut,
  Moon,
  PackageCheck,
  Settings2,
  ShieldCheck,
  ShoppingCart,
  Sun,
  UserPlus,
} from 'lucide-react';
import { useB2BStore } from '../../context/B2BStoreContext';
import { DemoRole, RoleView } from '../../types/b2b';

interface TopRoleSwitcherProps {
  role: DemoRole | null;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onLogin: () => void;
  onLogout: () => void;
  onOpenWebhooks: () => void;
}

export function TopRoleSwitcher({
  role,
  theme,
  onToggleTheme,
  onLogin,
  onLogout,
  onOpenWebhooks,
}: TopRoleSwitcherProps) {
  const { activeView, setActiveView, kpis, alerts, rmas, webhooks } = useB2BStore();

  const pendingWarehouseCount =
    kpis.pendingApprovals + rmas.filter((r) => r.status === 'Pending Warehouse').length;
  const unackAlerts = alerts.filter((a) => !a.acknowledged).length;
  const configuredWebhooks = Object.values(webhooks).filter((u) => u.trim().length > 0).length;

  const allTabs: {
    id: RoleView;
    label: string;
    shortDesc: string;
    icon: typeof UserPlus;
    badge?: number;
    badgeTone?: 'sky' | 'amber' | 'rose';
  }[] = [
    {
      id: 'lead-crm',
      label: 'Apply for UK B2B Trade Account',
      shortDesc: 'Public onboarding & AI qualification',
      icon: UserPlus,
    },
    {
      id: 'crm-pipeline',
      label: 'Live Agentic CRM Pipeline',
      shortDesc: 'CEO/Admin only',
      icon: UserPlus,
      badge: kpis.newCrmLeads,
      badgeTone: 'sky',
    },
    {
      id: 'buyer',
      label: '1. UK B2B Buyer',
      shortDesc: 'Catalog, Cart & RMA',
      icon: ShoppingCart,
    },
    {
      id: 'warehouse',
      label: '2. Warehouse Mate',
      shortDesc: 'Human-in-the-Loop Dispatch',
      icon: PackageCheck,
      badge: pendingWarehouseCount,
      badgeTone: pendingWarehouseCount > 0 ? 'amber' : 'sky',
    },
    {
      id: 'ceo',
      label: '3. CEO Command Center',
      shortDesc: 'KPIs, Audit & AI Copilot',
      icon: ShieldCheck,
      badge: unackAlerts,
      badgeTone: unackAlerts > 0 ? 'rose' : 'sky',
    },
  ];
  const allowedTabs: Record<DemoRole, RoleView[]> = {
    Buyer: ['buyer'],
    Warehouse: ['warehouse'],
    'CEO/Admin': ['lead-crm', 'crm-pipeline', 'buyer', 'warehouse', 'ceo'],
  };
  const tabs = role ? allTabs.filter((tab) => allowedTabs[role].includes(tab.id)) : allTabs.slice(0, 1);

  return (
    <header className="app-header sticky top-0 z-50 border-b border-slate-800/90 bg-slate-950/95 backdrop-blur-md">
      <div className="mx-auto flex h-[68px] max-w-[1600px] items-center gap-2 px-3 sm:gap-3 sm:px-6">
        <div className="flex w-[38vw] max-w-[300px] shrink-0 items-center gap-2 sm:w-auto sm:gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-blue-700 shadow-glow">
            <Cpu className="h-5 w-5 text-white" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="truncate text-sm font-bold tracking-tight text-white sm:text-base">
                ApexUK Wholesale AI
              </span>
              <span className="hidden shrink-0 items-center gap-1 rounded-full border border-sky-500/30 bg-sky-500/10 px-2 py-0.5 text-[11px] font-medium text-sky-300 lg:inline-flex">
                <Building2 className="h-3 w-3" /> UK B2B GBP (£)
              </span>
            </div>
            <p className="hidden text-[10px] text-slate-400 2xl:block">
              Agentic Electronics Wholesale &amp; Human-in-the-Loop Operations
            </p>
          </div>
        </div>

        <nav
          className="role-nav flex min-w-0 flex-1 items-center gap-2 overflow-x-auto whitespace-nowrap"
          aria-label="Role View Switcher"
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeView === tab.id;
            const badgeColors =
              tab.badgeTone === 'rose'
                ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                : tab.badgeTone === 'amber'
                ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                : 'bg-sky-500/20 text-sky-300 border-sky-500/40';

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveView(tab.id)}
                className={`group flex shrink-0 items-center gap-2 rounded-lg border px-3 py-2 text-left transition ${
                  active
                    ? 'border-sky-500/70 bg-sky-500/15 text-white shadow-glow'
                    : 'border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-700 hover:bg-slate-900'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    active ? 'text-sky-400' : 'text-slate-400 group-hover:text-slate-200'
                  }`}
                />
                <div>
                  <div className="flex items-center gap-2 text-[11px] font-semibold sm:text-xs">
                    <span>{tab.label}</span>
                    {typeof tab.badge === 'number' && tab.badge > 0 && (
                      <span
                        className={`rounded-full border px-1.5 py-0.2 text-[10px] font-bold ${badgeColors}`}
                      >
                        {tab.badge}
                      </span>
                    )}
                  </div>
                  <div className="hidden text-[10px] text-slate-400 2xl:block">
                    {tab.shortDesc}
                  </div>
                </div>
              </button>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          <button
            type="button"
            onClick={onToggleTheme}
            className="b2b-btn-secondary px-2.5 py-1.5 text-xs"
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          >
            {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-300" /> : <Moon className="h-4 w-4 text-sky-400" />}
            <span className="hidden sm:inline">{theme === 'dark' ? 'Light mode' : 'Dark mode'}</span>
          </button>
          {role ? (
            <>
              {role === 'CEO/Admin' && (
                <button
                  type="button"
                  onClick={onOpenWebhooks}
                  className="b2b-btn-secondary px-2.5 py-1.5 text-xs"
                  title="Configure external n8n / Make.com webhooks"
                >
                  <Settings2 className="h-4 w-4 text-sky-400" />
                  <span className="hidden sm:inline">Webhooks</span>
                  <span className="hidden rounded bg-slate-950 px-1.5 py-0.5 text-[10px] text-sky-300 md:inline">
                    {configuredWebhooks}/5
                  </span>
                </button>
              )}
              <span className="hidden text-xs text-slate-300 sm:inline">{role}</span>
              <button type="button" onClick={onLogout} className="b2b-btn-secondary px-2.5 py-1.5 text-xs" aria-label="Logout">
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </>
          ) : (
            <button type="button" onClick={onLogin} className="b2b-btn-primary px-2.5 py-1.5 text-xs" aria-label="Demo Login">
              <LogOut className="h-4 w-4 rotate-180" />
              <span className="hidden sm:inline">Demo Login</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
