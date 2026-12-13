import { Bot, User } from 'lucide-react';
import { useB2BStore } from '../../context/B2BStoreContext';

export function AuditLogsFeed() {
  const { auditLogs } = useB2BStore();

  const catColor: Record<string, string> = {
    CRM: 'text-sky-400',
    Order: 'text-emerald-400',
    Risk: 'text-amber-400',
    Warehouse: 'text-purple-400',
    RMA: 'text-orange-400',
    Inventory: 'text-teal-400',
    CEO: 'text-pink-400',
    Webhook: 'text-slate-400',
  };

  return (
    <div className="b2b-card overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b border-slate-800 px-5 py-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sky-400">
            <Bot className="h-3.5 w-3.5" /> Immutable Live Audit Logs
          </div>
          <h3 className="mt-1 font-bold text-white">
            Every AI Agent Decision & Human Action — Real-Time
          </h3>
        </div>
        <span className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 text-xs font-semibold text-slate-300">
          {auditLogs.length} entries
        </span>
      </div>

      <div className="max-h-[500px] overflow-y-auto divide-y divide-slate-800/60">
        {auditLogs.map((log) => (
          <div key={log.id} className="flex gap-4 px-5 py-3 hover:bg-slate-800/20">
            {/* Actor icon */}
            <div className="mt-0.5 shrink-0">
              {log.actorType === 'AI Agent' ? (
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-sky-500/15">
                  <Bot className="h-3.5 w-3.5 text-sky-400" />
                </div>
              ) : (
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-800">
                  <User className="h-3.5 w-3.5 text-slate-400" />
                </div>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-white">{log.action}</span>
                <span
                  className={`text-[10px] font-bold uppercase ${
                    catColor[log.category] ?? 'text-slate-400'
                  }`}
                >
                  [{log.category}]
                </span>
              </div>
              <div className="mt-0.5 text-[11px] text-slate-400">
                <span className="font-medium text-slate-300">{log.actorName}</span> —{' '}
                {log.details}
              </div>
              <div className="mt-0.5 font-mono text-[10px] text-slate-600">
                {new Date(log.timestamp).toLocaleString('en-GB', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                  second: '2-digit',
                })}
              </div>
            </div>
          </div>
        ))}

        {auditLogs.length === 0 && (
          <div className="p-8 text-center text-sm text-slate-500">
            No audit entries yet. Actions will appear here in real-time.
          </div>
        )}
      </div>
    </div>
  );
}
