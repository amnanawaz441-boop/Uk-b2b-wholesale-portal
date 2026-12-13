import { useState } from 'react';
import {
  Building2,
  Flame,
  Trash2,
  Unlock,
  UserPlus,
  Users,
} from 'lucide-react';
import { useB2BStore } from '../../context/B2BStoreContext';
import { formatGBP } from '../../services/invoiceGenerator';
import { TeamRole } from '../../types/b2b';

export function UserManagementPanel() {
  const { users, leads, buyers, addTeamUser, removeTeamUser, ceoUnlockBuyerCredit } = useB2BStore();

  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newRole, setNewRole] = useState<TeamRole>('Warehouse Mate');

  const handleAddUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newEmail.trim()) return;
    addTeamUser(newName, newEmail, newRole);
    setNewName('');
    setNewEmail('');
  };

  const lockedBuyers = buyers.filter((b) => b.overdueLocked);

  const roleBadge = (role: string) => {
    const map: Record<string, string> = {
      Admin: 'border-sky-500/40 bg-sky-500/10 text-sky-300',
      'Warehouse Mate': 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300',
      Sales: 'border-purple-500/40 bg-purple-500/10 text-purple-300',
    };
    return map[role] ?? 'border-slate-600 bg-slate-800 text-slate-300';
  };

  return (
    <div className="space-y-5">
      {/* Team Users */}
      <div className="b2b-card overflow-hidden">
        <div className="flex items-center justify-between gap-3 border-b border-slate-800 px-5 py-4">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-sky-400" />
            <h3 className="font-bold text-white">Team Management</h3>
          </div>
          <span className="text-xs text-slate-400">{users.length} team members</span>
        </div>

        <div className="divide-y divide-slate-800/70">
          {users.map((user) => (
            <div
              key={user.id}
              className="flex items-center justify-between gap-4 px-5 py-3"
            >
              <div>
                <div className="flex items-center gap-2 font-semibold text-white">
                  <span>{user.name}</span>
                  <span
                    className={`inline-block rounded-full border px-2 py-0.5 text-[10px] font-bold ${roleBadge(
                      user.role
                    )}`}
                  >
                    {user.role}
                  </span>
                </div>
                <div className="text-xs text-slate-400">{user.email}</div>
              </div>
              <button
                type="button"
                onClick={() => removeTeamUser(user.id)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-500/15 hover:text-rose-400"
                title="Remove user"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>

        {/* Add User Form */}
        <div className="border-t border-slate-800 px-5 py-4">
          <form onSubmit={handleAddUser} className="space-y-3">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              <UserPlus className="inline h-3.5 w-3.5 mr-1 text-sky-400" />
              Add Team Member
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <input
                required
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Full Name"
                className="b2b-input text-xs"
              />
              <input
                required
                type="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="email@company.co.uk"
                className="b2b-input text-xs"
              />
              <select
                value={newRole}
                onChange={(e) => setNewRole(e.target.value as TeamRole)}
                className="b2b-input text-xs"
              >
                <option value="Warehouse Mate">Warehouse Mate</option>
                <option value="Sales">Sales</option>
                <option value="Admin">Admin</option>
              </select>
            </div>
            <button type="submit" className="b2b-btn-primary text-xs">
              <UserPlus className="h-3.5 w-3.5" /> Add Member
            </button>
          </form>
        </div>
      </div>

      {/* Overdue Credit Lock Panel */}
      {lockedBuyers.length > 0 && (
        <div className="b2b-card border border-amber-500/30 overflow-hidden">
          <div className="flex items-center gap-2 border-b border-amber-500/20 px-5 py-4">
            <Unlock className="h-5 w-5 text-amber-400" />
            <div>
              <h3 className="font-bold text-white">Overdue Credit Locks — CEO Approval Required</h3>
              <p className="text-xs text-slate-400">
                Agent 1 triggered lock. CEO can manually approve & unlock Net-30/60 terms.
              </p>
            </div>
          </div>
          <div className="divide-y divide-slate-800/70">
            {lockedBuyers.map((b) => (
              <div key={b.id} className="flex items-center justify-between gap-4 px-5 py-3">
                <div>
                  <div className="font-semibold text-white">{b.companyName}</div>
                  <div className="text-xs text-slate-400">
                    {b.vatNumber} • Overdue: {formatGBP(b.overdueAmount)}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => ceoUnlockBuyerCredit(b.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20"
                >
                  <Unlock className="h-3.5 w-3.5" /> CEO Approve & Unlock
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* CRM Pipeline Overview */}
      <div className="b2b-card overflow-hidden">
        <div className="flex items-center gap-2 border-b border-slate-800 px-5 py-4">
          <Building2 className="h-5 w-5 text-sky-400" />
          <h3 className="font-bold text-white">Live CRM Pipeline Overview</h3>
        </div>
        <div className="divide-y divide-slate-800/70">
          {leads.map((lead) => (
            <div key={lead.id} className="flex items-center justify-between gap-4 px-5 py-3">
              <div>
                <div className="flex items-center gap-2 font-semibold text-white">
                  {lead.companyName}
                  {lead.score === 'Hot' && (
                    <Flame className="h-3.5 w-3.5 text-orange-400" />
                  )}
                </div>
                <div className="text-xs text-slate-400">
                  {lead.vatNumber} • Est. {formatGBP(lead.estimatedMonthlyVolume)}/mo •{' '}
                  {lead.status === 'Approved Buyer' && (
                    <span className="text-emerald-300">
                      Credit: {formatGBP(lead.assignedCreditLimit)} {lead.paymentTerms}
                    </span>
                  )}
                </div>
              </div>
              <span
                className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                  lead.status === 'Approved Buyer'
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                    : lead.status === 'Qualified'
                    ? 'border-sky-500/40 bg-sky-500/10 text-sky-300'
                    : lead.status === 'Disqualified'
                    ? 'border-rose-500/40 bg-rose-500/10 text-rose-300'
                    : 'border-slate-600 bg-slate-800 text-slate-300'
                }`}
              >
                {lead.status}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
