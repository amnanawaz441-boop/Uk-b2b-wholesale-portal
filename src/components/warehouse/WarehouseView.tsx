import { useState } from 'react';
import { Bot, ClipboardList, Layers, Package } from 'lucide-react';
import { useB2BStore } from '../../context/B2BStoreContext';
import { AiWarehouseSummaryModal } from './AiWarehouseSummaryModal';
import { InventoryMonitor } from './InventoryMonitor';
import { OrderRmaQueue } from './OrderRmaQueue';
import { formatGBP } from '../../services/invoiceGenerator';

export function WarehouseView() {
  const { warehouseLogs, kpis, lastMonitorRun, triggerAgent3MonitorNow } = useB2BStore();
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [tab, setTab] = useState<'queue' | 'inventory' | 'log'>('queue');

  return (
    <div className="space-y-5">
      {/* Header bar */}
      <div className="b2b-card px-5 py-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sky-400">
              <Package className="h-3.5 w-3.5" /> Warehouse Mate Dashboard
            </div>
            <h2 className="mt-1 text-xl font-bold text-white">
              Human-in-the-Loop Dispatch & Inventory
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Agent 3 last scan:{' '}
              {new Date(lastMonitorRun).toLocaleTimeString('en-GB', {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
              })}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => triggerAgent3MonitorNow()}
              className="b2b-btn-secondary text-xs"
            >
              <Bot className="h-3.5 w-3.5 text-sky-400" /> Run Agent 3 Now
            </button>
            <button
              type="button"
              onClick={() => setSummaryOpen(true)}
              className="b2b-btn-primary text-xs"
            >
              <Bot className="h-3.5 w-3.5" /> Generate AI Warehouse Summary
            </button>
          </div>
        </div>

        {/* Quick KPIs */}
        <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-800 pt-4 sm:grid-cols-4">
          {[
            { label: 'Pending Approvals', value: kpis.pendingApprovals, color: 'text-amber-300' },
            { label: 'Approved Orders', value: kpis.approvedOrders, color: 'text-emerald-300' },
            { label: 'Rejected Orders', value: kpis.rejectedOrders, color: 'text-rose-300' },
            {
              label: "Yesterday's Sales",
              value: formatGBP(kpis.yesterdaysSales),
              color: 'text-sky-300',
            },
          ].map((k) => (
            <div key={k.label} className="text-center">
              <div className={`text-xl font-bold ${k.color}`}>{k.value}</div>
              <div className="text-[11px] text-slate-400">{k.label}</div>
            </div>
          ))}
        </div>

        {/* Tab switcher */}
        <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-800 pt-3">
          {[
            { id: 'queue', label: 'Orders & RMA Queue', icon: ClipboardList },
            { id: 'inventory', label: 'Live Inventory', icon: Package },
            { id: 'log', label: 'Warehouse Log', icon: Layers },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id as typeof tab)}
              className={`flex items-center gap-2 rounded-lg border px-3.5 py-2 text-sm font-semibold transition ${
                tab === id
                  ? 'border-sky-500/60 bg-sky-500/15 text-sky-200'
                  : 'border-slate-700 bg-slate-800/60 text-slate-300 hover:border-slate-600'
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
              {id === 'queue' && kpis.pendingApprovals > 0 && (
                <span className="rounded-full bg-amber-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                  {kpis.pendingApprovals}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {tab === 'queue' && <OrderRmaQueue />}
      {tab === 'inventory' && <InventoryMonitor />}
      {tab === 'log' && (
        <div className="b2b-card overflow-hidden">
          <div className="flex items-center gap-2 border-b border-slate-800 px-5 py-4">
            <Layers className="h-5 w-5 text-sky-400" />
            <h3 className="font-bold text-white">Warehouse Activity Log</h3>
          </div>
          {warehouseLogs.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No warehouse actions recorded yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-800/70">
              {warehouseLogs.map((log) => (
                <div key={log.id} className="px-5 py-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span
                        className={`text-[11px] font-bold uppercase ${
                          log.type === 'Approved'
                            ? 'text-emerald-400'
                            : log.type === 'Rejected'
                            ? 'text-rose-400'
                            : log.type === 'Restock'
                            ? 'text-sky-400'
                            : 'text-amber-400'
                        }`}
                      >
                        {log.type}
                      </span>{' '}
                      <span className="font-mono text-xs text-slate-300">{log.reference}</span>
                      <p className="mt-0.5 text-xs text-slate-400">{log.summary}</p>
                      <p className="mt-0.5 text-[11px] text-slate-500">{log.actor}</p>
                    </div>
                    <span className="shrink-0 text-[11px] text-slate-500">
                      {new Date(log.timestamp).toLocaleString('en-GB', {
                        day: '2-digit',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <AiWarehouseSummaryModal open={summaryOpen} onClose={() => setSummaryOpen(false)} />
    </div>
  );
}
