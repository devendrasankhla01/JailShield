import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  FileAudio,
  Mic,
  PhoneOff,
  Radio,
  RefreshCw,
  ShieldCheck,
  Volume2,
} from 'lucide-react';
import { api } from '../api';
import type { AlertItem, DashboardStats } from '../types';

interface Props {
  onNavigate: (tab: string, recordingId?: number) => void;
}

export const DashboardView: React.FC<Props> = ({ onNavigate }) => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = async () => {
    setRefreshing(true);
    try {
      const [s, a] = await Promise.all([api.getStats(), api.listAlerts()]);
      setStats(s);
      setAlerts(a);
    } catch (e) {
      console.error(e);
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const highPriorityCount = alerts.filter((a) => a.priority === 'high').length;
  const maxCategoryCount = Math.max(1, ...Object.values(stats?.by_category || {}));

  const serviceTiles = [
    {
      label: 'Recorded Audio',
      sub: 'Upload & Batch Diarization',
      icon: FileAudio,
      tab: 'recordings',
      color: 'bg-blue-50 text-[#0B4EA2] border-blue-100',
    },
    {
      label: 'Live Record & AI',
      sub: 'Mic + Sarvam saaras:v4',
      icon: Mic,
      tab: 'live-record',
      color: 'bg-amber-50 text-amber-700 border-amber-100',
    },
    {
      label: 'Live Call Monitor',
      sub: 'Real-time WebSocket',
      icon: Radio,
      tab: 'live',
      color: 'bg-emerald-50 text-emerald-700 border-emerald-100',
    },
    {
      label: 'AI Alert Queue',
      sub: 'Review & Escalate',
      icon: AlertTriangle,
      tab: 'alerts',
      color: 'bg-red-50 text-red-700 border-red-100',
    },
    {
      label: 'Sarvam TTS Test',
      sub: 'Kannada Announcement',
      icon: Volume2,
      tab: 'tts',
      color: 'bg-indigo-50 text-indigo-700 border-indigo-100',
    },
    {
      label: 'Lawyer Guard',
      sub: 'Privileged Exclusions',
      icon: PhoneOff,
      tab: 'admin',
      color: 'bg-purple-50 text-purple-700 border-purple-100',
    },
  ];

  const metricTiles = [
    { label: 'Total Recordings', value: stats?.total_recordings ?? 0, icon: FileAudio, tab: 'recordings' },
    { label: 'Flagged Calls', value: stats?.flagged_conversations ?? 0, icon: AlertTriangle, tab: 'alerts' },
    { label: 'Pending Reviews', value: stats?.pending_reviews ?? 0, icon: Clock, tab: 'alerts' },
    { label: 'Live Streams', value: stats?.live_calls ?? 0, icon: Radio, tab: 'live' },
    {
      label: 'Officer Accuracy',
      value:
        stats?.feedback_stats.accuracy_pct !== null &&
        stats?.feedback_stats.accuracy_pct !== undefined
          ? `${stats.feedback_stats.accuracy_pct}%`
          : '—',
      icon: ShieldCheck,
      tab: 'alerts',
    },
    { label: 'Verified Alerts', value: stats?.feedback_stats.correct ?? 0, icon: CheckCircle2, tab: 'alerts' },
  ];

  return (
    <div className="space-y-6">
      {/* Command Hero Banner */}
      <div className="ksp-hero-banner rounded-3xl p-6 md:p-7 text-white flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-semibold text-amber-200">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            Kannada + English Context Intelligence
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">
            Prison Voice Intelligence Command
          </h1>
          <p className="text-xs md:text-sm text-blue-100/90 max-w-2xl">
            <strong>{stats?.total_recordings ?? 0}</strong> recordings archived ·{' '}
            <strong>{stats?.pending_reviews ?? 0}</strong> alerts awaiting human officer review ·
            Attorney-client calls automatically excluded.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            onClick={() => onNavigate('live-record')}
            className="btn-ksp-orange px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2"
          >
            <Mic className="w-4 h-4" />
            Live Record &amp; AI
          </button>
          <button
            onClick={() => onNavigate('recordings')}
            className="px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-white text-xs font-semibold flex items-center gap-2 backdrop-blur-sm transition"
          >
            <FileAudio className="w-4 h-4" />
            Upload Audio
          </button>
        </div>
      </div>

      {/* Two-Panel Portal Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Intelligence Services */}
        <div className="ksp-card rounded-2xl overflow-hidden">
          <div className="ksp-section-header px-5 py-3.5 flex items-center justify-between">
            <h2 className="text-xs font-bold text-white uppercase tracking-wider">
              Intelligence Modules
            </h2>
            <span className="text-[11px] text-blue-100">Quick Launch</span>
          </div>
          <div className="p-5 grid grid-cols-2 sm:grid-cols-3 gap-3.5 bg-[#FAFBFD]">
            {serviceTiles.map((tile) => {
              const Icon = tile.icon;
              return (
                <button
                  key={tile.label}
                  onClick={() => onNavigate(tile.tab)}
                  className="ksp-tile group rounded-2xl p-4 flex flex-col items-start text-left gap-3 cursor-pointer relative"
                >
                  <ArrowUpRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-[#0B4EA2] absolute top-3.5 right-3.5 transition-colors" />
                  <div className={`w-10 h-10 rounded-xl border flex items-center justify-center ${tile.color}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-900 leading-snug">
                      {tile.label}
                    </div>
                    <div className="text-[10px] text-slate-500 mt-0.5">{tile.sub}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Monitoring Telemetry */}
        <div className="ksp-card rounded-2xl overflow-hidden">
          <div className="ksp-section-header px-5 py-3.5 flex items-center justify-between">
            <h2 className="text-xs font-bold text-white uppercase tracking-wider">
              Monitoring Telemetry
            </h2>
            <button
              onClick={loadData}
              className="flex items-center gap-1.5 text-[11px] font-semibold text-white bg-white/15 hover:bg-white/25 px-2.5 py-1 rounded-lg transition"
            >
              <RefreshCw className={`w-3 h-3 ${refreshing ? 'animate-spin' : ''}`} />
              Sync
            </button>
          </div>
          <div className="p-5 grid grid-cols-2 sm:grid-cols-3 gap-3.5 bg-[#FAFBFD]">
            {metricTiles.map((m) => {
              const Icon = m.icon;
              return (
                <button
                  key={m.label}
                  onClick={() => onNavigate(m.tab)}
                  className="ksp-tile rounded-2xl p-4 flex flex-col justify-between text-left gap-2 cursor-pointer"
                >
                  <div className="flex items-center justify-between w-full">
                    <span className="text-[11px] font-semibold text-slate-500">{m.label}</span>
                    <Icon className="w-4 h-4 text-[#0B4EA2]" />
                  </div>
                  <div className="text-2xl font-extrabold text-slate-900 tracking-tight">
                    {m.value}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Two-Column Section: Control Room + Category Bars | Recent Flagged */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 space-y-5">
          {/* Escalation Summary */}
          <div className="ksp-card rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-[#0B4EA2] uppercase tracking-wider">
                Escalation Desk
              </h3>
              <span className="text-[10px] font-mono text-slate-400">Parappana Agrahara HQ</span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => onNavigate('alerts')}
                className="rounded-xl bg-gradient-to-br from-[#0B4EA2] to-[#072B5E] text-white p-4 text-left shadow-sm hover:opacity-95 transition"
              >
                <div className="text-[10px] font-bold uppercase text-blue-200">High Priority</div>
                <div className="text-2xl font-extrabold mt-1">{highPriorityCount}</div>
              </button>
              <button
                onClick={() => onNavigate('alerts')}
                className="rounded-xl bg-gradient-to-br from-[#5B21B6] to-[#3B0764] text-white p-4 text-left shadow-sm hover:opacity-95 transition"
              >
                <div className="text-[10px] font-bold uppercase text-purple-200">Pending Review</div>
                <div className="text-2xl font-extrabold mt-1">
                  {stats?.pending_reviews ?? 0}
                </div>
              </button>
            </div>
          </div>

          {/* Threat Category Distribution */}
          <div className="ksp-card rounded-2xl p-5 space-y-3">
            <h3 className="text-xs font-bold text-[#0B4EA2] uppercase tracking-wider">
              Threat Categories
            </h3>
            <div className="space-y-2.5">
              {Object.entries(stats?.by_category || {}).length === 0 ? (
                <p className="text-xs text-slate-400">No categories flagged yet.</p>
              ) : (
                Object.entries(stats?.by_category || {}).map(([cat, count]) => (
                  <div key={cat} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-700 capitalize font-medium">
                        {cat.replace('_', ' ')}
                      </span>
                      <span className="font-mono font-bold text-slate-900">{count}</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#0B4EA2] to-[#38BDF8] transition-all duration-700"
                        style={{ width: `${Math.round((count / maxCategoryCount) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Right: Recent Flagged Activities */}
        <div className="lg:col-span-8 ksp-card rounded-2xl p-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3.5 mb-3">
            <h3 className="text-xs font-bold text-[#0B4EA2] uppercase tracking-wider">
              Recent Flagged Conversations
            </h3>
            <button
              onClick={() => onNavigate('alerts')}
              className="text-xs font-semibold text-[#0B4EA2] hover:underline"
            >
              View All Alerts →
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-[#F8FAFC] text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3 font-semibold">Category</th>
                  <th className="py-2.5 px-3 font-semibold">Prisoner ID</th>
                  <th className="py-2.5 px-3 font-semibold">Flagged Quote</th>
                  <th className="py-2.5 px-3 font-semibold">Priority</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {alerts.slice(0, 6).map((a) => (
                  <tr key={a.id} className="hover:bg-blue-50/40 transition">
                    <td className="py-3 px-3 font-bold text-slate-900 uppercase whitespace-nowrap">
                      {a.category.replace('_', ' ')}
                    </td>
                    <td className="py-3 px-3 font-mono text-slate-600 whitespace-nowrap">
                      {a.prisoner_id || 'N/A'}
                    </td>
                    <td className="py-3 px-3 text-slate-600 italic max-w-xs truncate">
                      "{a.quote}"
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span
                        className={`text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full ${
                          a.priority === 'high'
                            ? 'bg-red-100 text-red-700'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {a.priority.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right whitespace-nowrap">
                      <button
                        onClick={() => onNavigate('recordings', a.recording_id)}
                        className="text-[#0B4EA2] hover:underline font-semibold"
                      >
                        Inspect →
                      </button>
                    </td>
                  </tr>
                ))}
                {alerts.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-slate-400">
                      No flagged conversations yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
