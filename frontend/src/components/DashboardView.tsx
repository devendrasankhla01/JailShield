import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ChevronDown,
  Clock,
  FileAudio,
  Filter,
  MoreHorizontal,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { api } from '../api';
import type { AlertItem, DashboardStats } from '../types';

interface Props {
  onNavigate: (tab: string, recordingId?: number) => void;
}

const CHART_DATA = [
  { label: 'Mon', calls: 32, flagged: 2 },
  { label: 'Tue', calls: 26, flagged: 1 },
  { label: 'Wed', calls: 48, flagged: 5 },
  { label: 'Thu', calls: 29, flagged: 2 },
  { label: 'Fri', calls: 37, flagged: 3 },
  { label: 'Sat', calls: 21, flagged: 1 },
  { label: 'Sun', calls: 31, flagged: 2 },
];

export const DashboardView: React.FC<Props> = ({ onNavigate }) => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [activeBar, setActiveBar] = useState(2); // Wed highlighted by default like reference
  const [chartMode, setChartMode] = useState<'weekly' | 'monthly'>('monthly');
  const [searchQuery, setSearchQuery] = useState('');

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

  const filteredAlerts = alerts.filter((a) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      (a.prisoner_id || '').toLowerCase().includes(q) ||
      a.category.toLowerCase().includes(q) ||
      a.quote.toLowerCase().includes(q)
    );
  });

  const statusDot = (status: string) => {
    if (status === 'acknowledged' || status === 'closed')
      return <span className="inline-flex items-center gap-1.5 text-emerald-700 font-medium"><span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />{status}</span>;
    if (status === 'escalated')
      return <span className="inline-flex items-center gap-1.5 text-red-600 font-medium"><span className="w-1.5 h-1.5 rounded-full bg-red-500" />escalated</span>;
    return <span className="inline-flex items-center gap-1.5 text-amber-700 font-medium"><span className="w-1.5 h-1.5 rounded-full bg-amber-500" />pending</span>;
  };

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Overview</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Here is the summary of monitored calls &amp; AI threat intelligence
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setChartMode(chartMode === 'monthly' ? 'weekly' : 'monthly')}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-[#E6E9E8] text-xs font-medium text-slate-700 hover:bg-slate-50 transition"
          >
            <span>This Month</span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
          </button>
          <button
            onClick={loadData}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-[#E6E9E8] text-xs font-medium text-slate-700 hover:bg-slate-50 transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-slate-500 ${refreshing ? 'animate-spin' : ''}`} />
            <span>Refresh Data</span>
          </button>
        </div>
      </div>

      {/* Top 3 Hero KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Card 1: Emerald Gradient Hero Card */}
        <div className="emerald-hero-card rounded-2xl text-white flex flex-col justify-between overflow-hidden animate-fade-in-up animate-delay-1">
          <div className="p-5 space-y-4">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-white/15 backdrop-blur-sm flex items-center justify-center">
                  <FileAudio className="w-5 h-5 text-white" />
                </div>
                <div>
                  <div className="text-sm font-semibold">Total Recordings</div>
                  <div className="text-[11px] text-emerald-100/80">Authorised Call Archive</div>
                </div>
              </div>
              <MoreHorizontal className="w-4 h-4 text-emerald-100/70" />
            </div>

            <div className="flex items-baseline gap-3">
              <div className="text-3xl font-bold tracking-tight">
                {stats?.total_recordings ?? 0}
              </div>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-white/95 text-emerald-900">
                100% hashed ↑
              </span>
            </div>
          </div>

          <button
            onClick={() => onNavigate('recordings')}
            className="px-5 py-3 bg-black/15 hover:bg-black/25 border-t border-white/10 flex items-center justify-between text-xs font-medium text-emerald-50 transition"
          >
            <span>See details</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* Card 2: Clean White Card - Flagged Conversations */}
        <div className="saas-card saas-card-hover rounded-2xl flex flex-col justify-between overflow-hidden animate-fade-in-up animate-delay-2">
          <div className="p-5 space-y-4">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-100 flex items-center justify-center text-amber-600">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-slate-900">Flagged Calls</div>
                  <div className="text-[11px] text-slate-500">Contextual AI Screening</div>
                </div>
              </div>
              <MoreHorizontal className="w-4 h-4 text-slate-400" />
            </div>

            <div className="flex items-baseline gap-3">
              <div className="text-3xl font-bold text-slate-900 tracking-tight">
                {stats?.flagged_conversations ?? 0}
              </div>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/70">
                Context verified
              </span>
            </div>
          </div>

          <button
            onClick={() => onNavigate('alerts')}
            className="px-5 py-3 bg-[#FAFBFB] hover:bg-slate-50 border-t border-[#E6E9E8] flex items-center justify-between text-xs font-medium text-slate-700 transition"
          >
            <span>View summary</span>
            <ArrowRight className="w-4 h-4 text-slate-500" />
          </button>
        </div>

        {/* Card 3: Clean White Card - Pending Officer Reviews */}
        <div className="saas-card saas-card-hover rounded-2xl flex flex-col justify-between overflow-hidden animate-fade-in-up animate-delay-3">
          <div className="p-5 space-y-4">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-700">
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-slate-900">Pending Reviews</div>
                  <div className="text-[11px] text-slate-500">Requires Human Decision</div>
                </div>
              </div>
              <MoreHorizontal className="w-4 h-4 text-slate-400" />
            </div>

            <div className="flex items-baseline gap-3">
              <div className="text-3xl font-bold text-slate-900 tracking-tight">
                {stats?.pending_reviews ?? 0}
              </div>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/70">
                {stats?.feedback_stats.accuracy_pct !== null &&
                stats?.feedback_stats.accuracy_pct !== undefined
                  ? `${stats.feedback_stats.accuracy_pct}% accuracy`
                  : 'Awaiting feedback'}
              </span>
            </div>
          </div>

          <button
            onClick={() => onNavigate('alerts')}
            className="px-5 py-3 bg-[#FAFBFB] hover:bg-slate-50 border-t border-[#E6E9E8] flex items-center justify-between text-xs font-medium text-slate-700 transition"
          >
            <span>Analyze &amp; review</span>
            <ArrowRight className="w-4 h-4 text-slate-500" />
          </button>
        </div>
      </div>

      {/* Middle 2-Column Row: Channel Grid (My Wallet style) + Call Volume Chart (Cash Flow style) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: System & Channel Grid */}
        <div className="lg:col-span-5 saas-card rounded-2xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Monitoring Channels</h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Karnataka Prisons · Live &amp; Batch Feeds
              </p>
            </div>
            <button
              onClick={() => onNavigate('recordings')}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-[#E6E9E8] bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 transition"
            >
              <Plus className="w-3.5 h-3.5" /> Add New
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="p-3.5 rounded-xl bg-[#FAFBFB] border border-[#ECEFEF] space-y-1.5">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                <span>LIVE FEED</span>
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              </div>
              <div className="text-xl font-bold text-slate-900">{stats?.live_calls ?? 0}</div>
              <div className="text-[10px] text-slate-500">Active WebSocket streams</div>
              <div className="text-[11px] font-semibold text-emerald-700">Active</div>
            </div>

            <div className="p-3.5 rounded-xl bg-[#FAFBFB] border border-[#ECEFEF] space-y-1.5">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                <span>ACCURACY</span>
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              </div>
              <div className="text-xl font-bold text-slate-900">
                {stats?.feedback_stats.accuracy_pct !== null &&
                stats?.feedback_stats.accuracy_pct !== undefined
                  ? `${stats.feedback_stats.accuracy_pct}%`
                  : '—'}
              </div>
              <div className="text-[10px] text-slate-500">Officer-verified precision</div>
              <div className="text-[11px] font-semibold text-emerald-700">Measured</div>
            </div>

            <div className="p-3.5 rounded-xl bg-[#FAFBFB] border border-[#ECEFEF] space-y-1.5">
              <div className="text-xs font-semibold text-slate-700">VERIFIED ALERTS</div>
              <div className="text-xl font-bold text-slate-900">
                {stats?.feedback_stats.correct ?? 0}
              </div>
              <div className="text-[10px] text-slate-500">Confirmed threats</div>
              <div className="text-[11px] font-semibold text-emerald-700">Active</div>
            </div>

            <div className="p-3.5 rounded-xl bg-[#FAFBFB] border border-[#ECEFEF] space-y-1.5">
              <div className="text-xs font-semibold text-slate-700">FALSE ALERTS</div>
              <div className="text-xl font-bold text-slate-900">
                {stats?.feedback_stats.false_alert ?? 0}
              </div>
              <div className="text-[10px] text-slate-500">Marked benign by officer</div>
              <div className="text-[11px] font-semibold text-slate-500">Tracked</div>
            </div>
          </div>
        </div>

        {/* Right: Call & Threat Volume Interactive Bar Chart */}
        <div className="lg:col-span-7 saas-card rounded-2xl p-5 flex flex-col justify-between">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-slate-500">Screened Call Volume</div>
              <div className="text-3xl font-bold text-slate-900 tracking-tight mt-0.5">
                224 <span className="text-sm font-medium text-slate-400">calls / week</span>
              </div>
            </div>
            <div className="flex items-center gap-1 p-1 rounded-full bg-[#F1F4F3] border border-[#E6E9E8]">
              <button
                onClick={() => setChartMode('weekly')}
                className={`px-3 py-1 rounded-full text-xs font-medium transition ${
                  chartMode === 'weekly'
                    ? 'btn-emerald'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Weekly
              </button>
              <button
                onClick={() => setChartMode('monthly')}
                className={`px-3 py-1 rounded-full text-xs font-medium transition flex items-center gap-1.5 ${
                  chartMode === 'monthly'
                    ? 'btn-emerald'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {chartMode === 'monthly' && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                Monthly
              </button>
            </div>
          </div>

          {/* Interactive Bars */}
          <div className="mt-8 pt-6 relative">
            <div className="grid grid-cols-7 gap-3 items-end h-44">
              {CHART_DATA.map((d, idx) => {
                const isActive = idx === activeBar;
                const heightPct = Math.round((d.calls / 52) * 100);
                return (
                  <div
                    key={d.label}
                    onMouseEnter={() => setActiveBar(idx)}
                    onClick={() => setActiveBar(idx)}
                    className="flex flex-col items-center h-full justify-end cursor-pointer relative group"
                  >
                    {isActive && (
                      <div className="absolute -top-12 z-10 bg-[#141716] text-white rounded-xl px-3 py-2 text-[11px] shadow-xl whitespace-nowrap pointer-events-none animate-fade-in-up">
                        <div className="text-slate-400 text-[10px] mb-0.5">{d.label} Summary</div>
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-slate-300">Screened</span>
                          <span className="font-mono font-semibold">{d.calls}</span>
                        </div>
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-slate-300">Flagged</span>
                          <span className="font-mono font-semibold text-emerald-400">
                            {d.flagged}
                          </span>
                        </div>
                      </div>
                    )}

                    <div
                      className={`w-full max-w-[54px] rounded-t-2xl transition-all duration-300 relative flex justify-center ${
                        isActive
                          ? 'bg-gradient-to-b from-[#0F6A44] via-[#1B7F54] to-[#10B981]/20 shadow-md'
                          : 'bg-gradient-to-b from-[#D9EAE2] to-[#F2F7F5] group-hover:from-[#C2DFD1]'
                      }`}
                      style={{ height: `${heightPct}%` }}
                    >
                      {isActive && (
                        <>
                          <span className="w-3 h-3 rounded-full bg-[#0F6A44] border-2 border-white -mt-1.5 shadow-sm" />
                          <span className="absolute top-3 bottom-3 w-px bg-white/40" />
                        </>
                      )}
                    </div>
                    <span
                      className={`text-[11px] mt-2.5 font-medium ${
                        isActive ? 'text-slate-900 font-semibold' : 'text-slate-400'
                      }`}
                    >
                      {d.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Row: Recent Flagged Activities Table */}
      <div className="saas-card rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h3 className="text-sm font-bold text-slate-900">Recent Flagged Activities</h3>
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search prisoner or quote..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="saas-input rounded-xl pl-8 pr-3 py-1.5 text-xs w-52"
              />
            </div>
            <button
              onClick={() => onNavigate('alerts')}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#E6E9E8] bg-white hover:bg-slate-50 text-xs font-medium text-slate-700"
            >
              <Filter className="w-3.5 h-3.5 text-slate-500" /> Filter
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="text-slate-400 border-b border-[#ECEFEF] bg-[#FAFBFB]">
              <tr>
                <th className="py-2.5 px-3 font-medium">Category</th>
                <th className="py-2.5 px-3 font-medium">Prisoner ID</th>
                <th className="py-2.5 px-3 font-medium">Timestamp</th>
                <th className="py-2.5 px-3 font-medium">Priority</th>
                <th className="py-2.5 px-3 font-medium">Status</th>
                <th className="py-2.5 px-3 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F4F3]">
              {filteredAlerts.slice(0, 6).map((a) => (
                <tr key={a.id} className="hover:bg-[#FAFBFB] transition">
                  <td className="py-3 px-3 font-semibold text-slate-900 uppercase">
                    {a.category.replace('_', ' ')}
                  </td>
                  <td className="py-3 px-3 font-mono text-slate-600">{a.prisoner_id || 'N/A'}</td>
                  <td className="py-3 px-3 font-mono text-slate-500">
                    {a.start_time.toFixed(1)}s
                  </td>
                  <td className="py-3 px-3">
                    <span
                      className={`text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full ${
                        a.priority === 'high'
                          ? 'bg-red-50 text-red-700 border border-red-200'
                          : 'bg-amber-50 text-amber-700 border border-amber-200'
                      }`}
                    >
                      {a.priority.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="py-3 px-3 capitalize">{statusDot(a.status)}</td>
                  <td className="py-3 px-3 text-right">
                    <button
                      onClick={() => onNavigate('recordings', a.recording_id)}
                      className="text-emerald-700 hover:text-emerald-900 font-semibold"
                    >
                      Inspect →
                    </button>
                  </td>
                </tr>
              ))}
              {filteredAlerts.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    No matching flagged activities.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
