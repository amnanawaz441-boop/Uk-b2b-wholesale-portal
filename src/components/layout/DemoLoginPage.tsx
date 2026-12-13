import { useState } from 'react';
import { Building2, LogIn } from 'lucide-react';
import { DemoRole } from '../../types/b2b';

const DEMO_ACCOUNTS: {
  role: DemoRole;
  email: string;
  password: string;
  description: string;
}[] = [
  {
    role: 'Buyer',
    email: 'buyer@apexukwholesale.co.uk',
    password: 'Buyer123!',
    description: 'Catalog, Smart Cart, Order History and RMA',
  },
  {
    role: 'Warehouse',
    email: 'warehouse@apexukwholesale.co.uk',
    password: 'Warehouse123!',
    description: 'Warehouse Mate operations only',
  },
  {
    role: 'CEO/Admin',
    email: 'ceo@apexukwholesale.co.uk',
    password: 'Admin123!',
    description: 'All dashboards, CRM pipeline, reports and AI Copilot',
  },
];

interface DemoLoginPageProps {
  onLogin: (role: DemoRole) => void;
  onCancel: () => void;
}

export function DemoLoginPage({ onLogin, onCancel }: DemoLoginPageProps) {
  const [email, setEmail] = useState(DEMO_ACCOUNTS[0].email);
  const [password, setPassword] = useState(DEMO_ACCOUNTS[0].password);
  const [error, setError] = useState('');

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const account = DEMO_ACCOUNTS.find(
      (candidate) =>
        candidate.email.toLowerCase() === email.trim().toLowerCase() &&
        candidate.password === password
    );
    if (!account) {
      setError('Email or password does not match one of the demo accounts.');
      return;
    }
    setError('');
    onLogin(account.role);
  };

  return (
    <div className="mx-auto max-w-2xl">
      <div className="b2b-card p-6 sm:p-8">
        <div className="flex items-center gap-3 border-b border-slate-800 pb-5">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400">
            <Building2 className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">ApexUK Demo Login</h1>
            <p className="text-sm text-slate-400">Local-only demo accounts. No backend required.</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-300">Email</label>
            <input
              required
              type="email"
              autoComplete="username"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="b2b-input"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-300">Password</label>
            <input
              required
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="b2b-input"
            />
          </div>
          {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}
          <div className="flex gap-3 pt-1">
            <button type="button" onClick={onCancel} className="b2b-btn-secondary flex-1">
              Back to public application
            </button>
            <button type="submit" className="b2b-btn-primary flex-1">
              <LogIn className="h-4 w-4" /> Sign in
            </button>
          </div>
        </form>

        <div className="mt-6">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Demo credentials
          </h2>
          <div className="mt-3 space-y-2">
            {DEMO_ACCOUNTS.map((account) => (
              <button
                key={account.role}
                type="button"
                onClick={() => {
                  setEmail(account.email);
                  setPassword(account.password);
                  setError('');
                }}
                className="w-full rounded-lg border border-slate-800 bg-slate-950/60 p-3 text-left hover:border-sky-500/40"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-white">{account.role}</span>
                  <span className="text-xs text-slate-400">{account.description}</span>
                </div>
                <div className="mt-1 font-mono text-xs text-sky-300">
                  {account.email} / {account.password}
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
