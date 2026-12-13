import { Mail, X } from 'lucide-react';
import { useB2BStore } from '../../context/B2BStoreContext';

export function NotificationToastFeed() {
  const { notifications, dismissNotification } = useB2BStore();

  if (notifications.length === 0) return null;

  return (
    <div className="fixed bottom-4 left-4 z-40 flex max-w-sm flex-col gap-2">
      {notifications.slice(0, 3).map((n) => (
        <div
          key={n.id}
          className="rounded-xl border border-sky-500/40 bg-slate-900/95 p-3.5 shadow-xl backdrop-blur-md"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-sky-300">
              <Mail className="h-3.5 w-3.5 shrink-0" />
              <span>{n.channel}</span>
            </div>
            <button
              type="button"
              onClick={() => dismissNotification(n.id)}
              className="rounded p-0.5 text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="mt-1 text-xs font-semibold text-white">{n.subject}</div>
          <div className="mt-0.5 text-[11px] text-slate-400">To: {n.to}</div>
          <p className="mt-1 text-xs text-slate-300">{n.preview}</p>
        </div>
      ))}
    </div>
  );
}
