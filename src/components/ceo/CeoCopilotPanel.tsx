import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, Bell, Bot, CheckCircle2, Info, Send, Zap } from 'lucide-react';
import { useB2BStore } from '../../context/B2BStoreContext';
import { AlertSeverity } from '../../types/b2b';

function AlertDot({ severity }: { severity: AlertSeverity }) {
  const cls: Record<AlertSeverity, string> = {
    info: 'bg-sky-400',
    warning: 'bg-amber-400',
    critical: 'bg-rose-500',
    success: 'bg-emerald-400',
  };
  return <span className={`inline-block h-2 w-2 rounded-full shrink-0 mt-1.5 ${cls[severity]}`} />;
}

function AlertIcon({ severity }: { severity: AlertSeverity }) {
  if (severity === 'critical') return <Zap className="h-3.5 w-3.5 text-rose-400" />;
  if (severity === 'warning') return <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />;
  if (severity === 'success') return <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />;
  return <Info className="h-3.5 w-3.5 text-sky-400" />;
}

export function CeoCopilotPanel() {
  const {
    alerts,
    acknowledgeAlert,
    copilotMessages,
    askCeoCopilot,
    lastMonitorRun,
    triggerAgent3MonitorNow,
  } = useB2BStore();

  const [question, setQuestion] = useState('');
  const [sending, setSending] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const unackAlerts = alerts.filter((a) => !a.acknowledged).slice(0, 15);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [copilotMessages]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim() || sending) return;
    const q = question;
    setQuestion('');
    setSending(true);
    await askCeoCopilot(q);
    setSending(false);
  };

  const quickQuestions = [
    'Aaj ka net profit batao',
    'Dead stock & clearance status',
    'Pending orders & approvals',
    'Hot CRM leads & risk alerts',
  ];

  return (
    <div className="flex flex-col h-full space-y-4">
      {/* 1-Minute Alert Ticker */}
      <div className="b2b-card overflow-hidden">
        <div className="flex items-center justify-between gap-2 border-b border-slate-800 px-4 py-3">
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-amber-400" />
            <span className="text-xs font-bold text-white">1-Min Alert Ticker</span>
            {unackAlerts.length > 0 && (
              <span className="rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                {unackAlerts.length}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => triggerAgent3MonitorNow()}
            className="text-[10px] text-sky-400 hover:text-sky-300"
          >
            Refresh
          </button>
        </div>

        <div className="max-h-60 overflow-y-auto divide-y divide-slate-800/60">
          {unackAlerts.length === 0 ? (
            <div className="p-4 text-center text-xs text-slate-500">
              No active alerts. All clear.
            </div>
          ) : (
            unackAlerts.map((alert) => (
              <div key={alert.id} className="flex items-start gap-2.5 px-4 py-2.5">
                <AlertDot severity={alert.severity} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <AlertIcon severity={alert.severity} />
                    <span className="text-[11px] font-semibold text-white leading-tight">
                      {alert.title}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[10px] leading-relaxed text-slate-400">
                    {alert.message}
                  </p>
                  <div className="mt-1 flex items-center justify-between gap-2">
                    <span className="text-[10px] text-slate-600">
                      {new Date(alert.timestamp).toLocaleTimeString('en-GB', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                    <button
                      type="button"
                      onClick={() => acknowledgeAlert(alert.id)}
                      className="text-[10px] text-slate-500 hover:text-slate-300"
                    >
                      Dismiss
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="border-t border-slate-800 px-4 py-2 text-[10px] text-slate-600">
          Last Agent 3 scan:{' '}
          {new Date(lastMonitorRun).toLocaleTimeString('en-GB', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          })}
        </div>
      </div>

      {/* CEO AI Copilot Chat */}
      <div className="b2b-card flex flex-col overflow-hidden">
        <div className="flex items-center gap-2 border-b border-slate-800 px-4 py-3">
          <Bot className="h-4 w-4 text-sky-400" />
          <span className="text-xs font-bold text-white">CEO AI Copilot</span>
          <span className="ml-auto rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
            Live Data-Backed Q&A
          </span>
        </div>

        {/* Chat messages */}
        <div className="max-h-72 min-h-32 overflow-y-auto p-3 space-y-3">
          {copilotMessages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.sender === 'ceo' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[90%] rounded-xl px-3 py-2 text-xs leading-relaxed ${
                  msg.sender === 'ceo'
                    ? 'bg-sky-500/20 text-sky-100 border border-sky-500/30'
                    : 'bg-slate-800/80 text-slate-200 border border-slate-700/60'
                }`}
              >
                {msg.sender === 'copilot' && (
                  <div className="mb-1 flex items-center gap-1 text-[10px] font-semibold text-sky-400">
                    <Bot className="h-3 w-3" /> CEO AI Copilot
                  </div>
                )}
                <pre className="whitespace-pre-wrap font-sans">{msg.text}</pre>
              </div>
            </div>
          ))}
          <div ref={chatEndRef} />
        </div>

        {/* Quick questions */}
        <div className="border-t border-slate-800 px-3 py-2">
          <div className="flex flex-wrap gap-1.5">
            {quickQuestions.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => setQuestion(q)}
                className="rounded-lg border border-slate-700 bg-slate-800/60 px-2 py-1 text-[10px] text-slate-300 hover:border-sky-500/40 hover:text-sky-300"
              >
                {q}
              </button>
            ))}
          </div>
        </div>

        {/* Input */}
        <div className="border-t border-slate-800 px-3 py-3">
          <form onSubmit={handleSend} className="flex gap-2">
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask in English or Roman Urdu..."
              className="b2b-input flex-1 py-2 text-xs"
              disabled={sending}
            />
            <button
              type="submit"
              disabled={!question.trim() || sending}
              className="b2b-btn-primary px-3 py-2"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
