import { useEffect, useState } from 'react';
import { CeoCommandView } from './components/ceo/CeoCommandView';
import { DemoLoginPage } from './components/layout/DemoLoginPage';
import { NotificationToastFeed } from './components/layout/NotificationToastFeed';
import { TopRoleSwitcher } from './components/layout/TopRoleSwitcher';
import { WebhookSettingsModal } from './components/layout/WebhookSettingsModal';
import { CrmPipelineTable } from './components/lead-crm/CrmPipelineTable';
import { LeadCrmView } from './components/lead-crm/LeadCrmView';
import { BuyerPortalView } from './components/buyer/BuyerPortalView';
import { WarehouseView } from './components/warehouse/WarehouseView';
import { B2BStoreProvider, useB2BStore } from './context/B2BStoreContext';
import { DemoRole, RoleView } from './types/b2b';

function AppShell() {
  const { activeView, setActiveView } = useB2BStore();
  const [webhooksOpen, setWebhooksOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [role, setRole] = useState<DemoRole | null>(null);
  const [theme, setTheme] = useState<'dark' | 'light'>(() =>
    localStorage.getItem('apexuk-theme') === 'light' ? 'light' : 'dark'
  );

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.classList.toggle('dark', theme === 'dark');
    localStorage.setItem('apexuk-theme', theme);
  }, [theme]);

  const changeTheme = () => {
    setTheme((current) => {
      return current === 'dark' ? 'light' : 'dark';
    });
  };

  const login = (nextRole: DemoRole) => {
    setRole(nextRole);
    setLoginOpen(false);
    setActiveView(nextRole === 'Buyer' ? 'buyer' : nextRole === 'Warehouse' ? 'warehouse' : 'ceo');
  };

  const logout = () => {
    setRole(null);
    setLoginOpen(false);
    setActiveView('lead-crm');
  };

  const permittedViews: Record<DemoRole, RoleView[]> = {
    Buyer: ['buyer'],
    Warehouse: ['warehouse'],
    'CEO/Admin': ['lead-crm', 'crm-pipeline', 'buyer', 'warehouse', 'ceo'],
  };
  const visibleView =
    role && permittedViews[role].includes(activeView)
      ? activeView
      : role === 'Buyer'
      ? 'buyer'
      : role === 'Warehouse'
      ? 'warehouse'
      : role === 'CEO/Admin'
      ? 'ceo'
      : 'lead-crm';

  return (
    <div data-theme={theme} className="min-h-screen bg-slate-950 text-slate-100">
      <TopRoleSwitcher
        role={role}
        theme={theme}
        onToggleTheme={changeTheme}
        onLogin={() => setLoginOpen(true)}
        onLogout={logout}
        onOpenWebhooks={() => setWebhooksOpen(true)}
      />

      <main className="mx-auto max-w-[1600px] px-4 py-6 sm:px-6">
        {loginOpen ? (
          <DemoLoginPage onLogin={login} onCancel={() => setLoginOpen(false)} />
        ) : visibleView === 'lead-crm' ? (
          <LeadCrmView isAuthenticated={role !== null} />
        ) : visibleView === 'crm-pipeline' ? (
          <CrmPipelineTable />
        ) : visibleView === 'buyer' ? (
          <BuyerPortalView />
        ) : visibleView === 'warehouse' ? (
          <WarehouseView />
        ) : visibleView === 'ceo' ? (
          <CeoCommandView />
        ) : null}
      </main>

      {role === 'CEO/Admin' && (
        <WebhookSettingsModal open={webhooksOpen} onClose={() => setWebhooksOpen(false)} />
      )}
      {role === 'CEO/Admin' && <NotificationToastFeed />}
    </div>
  );
}

export default function App() {
  return (
    <B2BStoreProvider>
      <AppShell />
    </B2BStoreProvider>
  );
}
