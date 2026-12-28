import React, { useEffect, useState } from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import { api } from '../api';
import type { AlertItem } from '../types';

export const AlertsView: React.FC = () => {
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [remarksMap, setRemarksMap] = useState<Record<number, string>>({});

  const load = async () => {
    const data = await api.listAlerts({
      status: statusFilter || undefined,
      priority: priorityFilter || undefined,
    });
    setAlerts(data);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter, priorityFilter]);

  const updateAlert = async (
    id: number,
    payload: { status?: string; feedback?: string; officer_remarks?: string }
  ) => {
    await api.updateAlert(id, payload);
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            AI Alerts &amp; Incident Management
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Review flagged quotes, submit officer feedback, and track status: New → Acknowledged → Escalated → Closed
          </p>
        </div>
        <div className="flex gap-2.5 text-xs">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="saas-input rounded-xl px-3.5 py-2"
          >
            <option value="">All Statuses</option>
            <option value="new">New</option>
            <option value="acknowledged">Acknowledged</option>
            <option value="escalated">Escalated</option>
            <option value="closed">Closed</option>
          </select>
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="saas-input rounded-xl px-3.5 py-2"
          >
            <option value="">All Priorities</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
            <option value="review_needed">Review Needed</option>
          </select>
        </div>
      </div>

      <div className="space-y-4">
        {alerts.map((a) => (
          <div key={a.id} className="saas-card rounded-2xl p-5 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 flex-wrap">
                <span className="text-[11px] font-mono font-bold uppercase px-2.5 py-0.5 rounded-full bg-red-50 border border-red-200 text-red-700">
                  {a.priority.replace('_', ' ')}
                </span>
                <span className="text-sm font-bold text-slate-900 uppercase tracking-wide">
                  {a.category.replace('_', ' ')}
                </span>
                <span className="text-xs font-mono text-slate-500">
                  {a.prisoner_id} · {a.jail_name} · {a.start_time.toFixed(1)}s
                </span>
              </div>
              <span className="text-[11px] font-mono px-2.5 py-1 rounded-full bg-slate-100 border border-slate-200 text-slate-700 uppercase">
                {a.status}
              </span>
            </div>

            <p className="text-sm text-slate-900 font-medium italic">"{a.quote}"</p>
            <p className="text-xs text-slate-600">{a.reason}</p>

            <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[#ECEFEF]">
              <input
                type="text"
                placeholder="Officer remarks..."
                value={remarksMap[a.id] ?? a.officer_remarks ?? ''}
                onChange={(e) => setRemarksMap({ ...remarksMap, [a.id]: e.target.value })}
                className="flex-1 min-w-[200px] saas-input rounded-xl px-3.5 py-2 text-xs"
              />
              <button
                onClick={() =>
                  updateAlert(a.id, {
                    status: 'acknowledged',
                    officer_remarks: remarksMap[a.id] ?? a.officer_remarks ?? undefined,
                  })
                }
                className="px-3.5 py-2 text-xs font-semibold bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-xl hover:bg-emerald-100 transition"
              >
                Acknowledge
              </button>
              <button
                onClick={() =>
                  updateAlert(a.id, {
                    status: 'escalated',
                    officer_remarks: remarksMap[a.id] ?? a.officer_remarks ?? undefined,
                  })
                }
                className="px-3.5 py-2 text-xs font-semibold bg-red-50 border border-red-200 text-red-700 rounded-xl hover:bg-red-100 transition"
              >
                Escalate
              </button>
              <button
                onClick={() =>
                  updateAlert(a.id, {
                    status: 'closed',
                    officer_remarks: remarksMap[a.id] ?? a.officer_remarks ?? undefined,
                  })
                }
                className="px-3.5 py-2 text-xs font-semibold bg-slate-100 border border-slate-200 text-slate-700 rounded-xl hover:bg-slate-200 transition"
              >
                Close
              </button>
              <button
                onClick={() => updateAlert(a.id, { feedback: 'correct' })}
                className={`flex items-center gap-1 px-3 py-2 text-xs rounded-xl border transition ${
                  a.feedback === 'correct'
                    ? 'bg-emerald-600 border-emerald-600 text-white'
                    : 'bg-white border-slate-200 text-slate-600 hover:border-emerald-500'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" /> Correct
              </button>
              <button
                onClick={() => updateAlert(a.id, { feedback: 'false_alert' })}
                className={`flex items-center gap-1 px-3 py-2 text-xs rounded-xl border transition ${
                  a.feedback === 'false_alert'
                    ? 'bg-slate-800 border-slate-800 text-white'
                    : 'bg-white border-slate-200 text-slate-600 hover:border-slate-400'
                }`}
              >
                <XCircle className="w-3.5 h-3.5" /> False
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
