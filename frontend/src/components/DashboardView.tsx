import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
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

  const serviceTiles = [
    {
      label: 'Recorded Audio Upload',
      sub: 'Batch STT & Screening',
      icon: FileAudio,
      tab: 'recordings',
    },
    {
      label: 'Live Record & AI',
      sub: 'Mic + Sarvam saaras:v4',
      icon: Mic,
      tab: 'live-record',
    },
    {
      label: 'Live Call Monitor',
      sub: 'WebSocket Stream',
      icon: Radio,
      tab: 'live',
    },
    {
      label: 'AI Alert Queue',
      sub: 'Review & Escalate',
      icon: AlertTriangle,
      tab: 'alerts',
    },
    {
      label: 'Sarvam TTS Test',
      sub: 'Kannada Announcement',
      icon: Volume2,
      tab: 'tts',
    },
    {
      label: 'Privileged Exclusions',
      sub: 'Lawyer Number Guard',
      icon: PhoneOff,
      tab: 'admin',
    },
  ];

  const metricTiles = [
    {
      label: 'Total Recordings',
      value: stats?.total_recordings ?? 0,
      icon: FileAudio,
      tab: 'recordings',
    },
    {
      label: 'Flagged Calls',
      value: stats?.flagged_conversations ?? 0,
      icon: AlertTriangle,
      tab: 'alerts',
    },
    {
      label: 'Pending Reviews',
      value: stats?.pending_reviews ?? 0,
      icon: Clock,
      tab: 'alerts',
    },
    {
      label: 'Live Streams',
      value: stats?.live_calls ?? 0,
      icon: Radio,
      tab: 'live',
    },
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
    {
      label: 'Verified Alerts',
      value: stats?.feedback_stats.correct ?? 0,
      icon: CheckCircle2,
      tab: 'alerts',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Top Two-Panel Portal Grid (PORTAL SERVICES | MONITORING TELEMETRY) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Panel: Intelligence Services */}
        <div className="ksp-card rounded-2xl overflow-hidden">
          <div className="ksp-section-header px-5 py-3 flex items-center justify-between">
            <h2 className="text-sm font-bold text-white uppercase tracking-wide">
              Portal Services
            </h2>
            <span className="text-[11px] text-blue-100">Karnataka Prisons AI</span>
          </div>
          <div className="p-5 grid grid-cols-2 sm:grid-cols-3 gap-3.5 bg-[#FAFBFD]">
            {serviceTiles.map((tile) => {
              const Icon = tile.icon;
              return (
                <button
                  key={tile.label}
                  onClick={() => onNavigate(tile.tab)}
                  className="ksp-tile rounded-xl p-4 flex flex-col items-center text-center gap-2.5 cursor-pointer"
                >
                  <div className="w-11 h-11 rounded-full bg-blue-50 border border-blue-100 flex items-center justify-center text-[#0B4EA2]">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-800 leading-snug">
                      {tile.label}
                    </div>
                    <div className="text-[10px] text-slate-500 mt-0.5">{tile.sub}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Panel: Monitoring Telemetry */}
        <div className="ksp-card rounded-2xl overflow-hidden">
          <div className="ksp-section-header px-5 py-3 flex items-center justify-between">
            <h2 className="text-sm font-bold text-white uppercase tracking-wide">
              Monitoring Information
            </h2>
            <button
              onClick={loadData}
              className="flex items-center gap-1.5 text-[11px] font-semibold text-white bg-white/15 hover:bg-white/25 px-2.5 py-1 rounded-lg transition"
            >
              <RefreshCw className={`w-3 h-3 ${refreshing ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
          <div className="p-5 grid grid-cols-2 sm:grid-cols-3 gap-3.5 bg-[#FAFBFD]">
            {metricTiles.map((m) => {
              const Icon = m.icon;
              return (
                <button
                  key={m.label}
                  onClick={() => onNavigate(m.tab)}
                  className="ksp-tile rounded-xl p-4 flex flex-col items-center text-center gap-2 cursor-pointer"
                >
                  <div className="w-10 h-10 rounded-full bg-emerald-50 border border-emerald-100 flex items-center justify-center text-[#0B4EA2]">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="text-2xl font-extrabold text-slate-900 leading-none">
                    {m.value}
                  </div>
                  <div className="text-[11px] font-semibold text-slate-600">{m.label}</div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Latest News / System Status Ticker Bar */}
      <div className="rounded-xl bg-[#E4EAF2] border border-[#D0DAE6] px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="px-3 py-1 rounded-full bg-[#0B4EA2] text-white text-[11px] font-bold uppercase tracking-wide">
            Latest Status
          </span>
          <span className="text-xs text-slate-700 font-medium">
            Integrated with Sarvam <span className="font-mono">saaras:v4</span> (kn-IN codemix) &amp;{' '}
            <span className="font-mono">sarvam-105b</span> contextual screening.
          </span>
        </div>
        <span className="text-[11px] text-slate-500">
          Human officer verification required for all alerts
        </span>
      </div>

      {/* Bottom Two-Column Section: Contact / Control Room + Recent Flagged Queue */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Control Room Card (matches KSP Contact Us + 112 / 1930 tiles) */}
        <div className="lg:col-span-4 ksp-card rounded-2xl p-5 flex flex-col justify-between space-y-5">
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-[#0B4EA2] uppercase tracking-wide border-b border-slate-200 pb-2">
              Control Room &amp; Escalation
            </h3>
            <div className="text-xs text-slate-600 space-y-1.5 leading-relaxed">
              <div className="font-bold text-slate-800 uppercase text-[11px]">Office</div>
              <p>
                Karnataka Prisons &amp; Correctional Services
                <br />
                Parappana Agrahara, Bengaluru, Karnataka 560100
              </p>
              <div className="font-bold text-slate-800 uppercase text-[11px] pt-1">
                Control Desk
              </div>
              <p className="font-mono text-slate-700">1800-4250-100</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => onNavigate('alerts')}
              className="rounded-xl bg-[#0B4EA2] hover:bg-[#083D80] text-white p-3.5 text-left transition shadow-sm"
            >
              <div className="text-[10px] font-bold uppercase text-blue-200">High Priority</div>
              <div className="text-2xl font-extrabold mt-0.5">{highPriorityCount}</div>
            </button>
            <button
              onClick={() => onNavigate('alerts')}
              className="rounded-xl bg-[#4A148C] hover:bg-[#380F6B] text-white p-3.5 text-left transition shadow-sm"
            >
              <div className="text-[10px] font-bold uppercase text-purple-200">Pending Review</div>
              <div className="text-2xl font-extrabold mt-0.5">
                {stats?.pending_reviews ?? 0}
              </div>
            </button>
          </div>
        </div>

        {/* Right: Recent Flagged Activities */}
        <div className="lg:col-span-8 ksp-card rounded-2xl p-5">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3 mb-3">
            <h3 className="text-sm font-bold text-[#0B4EA2] uppercase tracking-wide">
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
              <thead className="bg-[#F4F7FA] text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3 font-semibold">Category</th>
                  <th className="py-2.5 px-3 font-semibold">Prisoner ID</th>
                  <th className="py-2.5 px-3 font-semibold">Quote</th>
                  <th className="py-2.5 px-3 font-semibold">Priority</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {alerts.slice(0, 5).map((a) => (
                  <tr key={a.id} className="hover:bg-blue-50/40 transition">
                    <td className="py-3 px-3 font-bold text-slate-800 uppercase whitespace-nowrap">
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
                        className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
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
                    <td colSpan={5} className="py-8 text-center text-slate-400">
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
