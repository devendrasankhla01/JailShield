import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  ChevronLeft,
  ChevronRight,
  FileAudio,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  Mail,
  Mic,
  Plus,
  Radio,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Volume2,
} from 'lucide-react';
import { api, getToken, setToken } from './api';
import { AdminView } from './components/AdminView';
import { AlertsView } from './components/AlertsView';
import { DashboardView } from './components/DashboardView';
import { LiveMonitorView } from './components/LiveMonitorView';
import { LiveRecordView } from './components/LiveRecordView';
import { LoginView } from './components/LoginView';
import { RecordingsView } from './components/RecordingsView';
import { TtsTestView } from './components/TtsTestView';
import type { User } from './types';

export function App() {
  const [user, setUser] = useState<User | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [selectedRecordingId, setSelectedRecordingId] = useState<number | undefined>();

  useEffect(() => {
    const token = getToken();
    if (!token) {
      setCheckingAuth(false);
      return;
    }
    api
      .me()
      .then(setUser)
      .catch(() => setToken(null))
      .finally(() => setCheckingAuth(false));
  }, []);

  const handleLogout = () => {
    setToken(null);
    setUser(null);
  };

  const navigate = (tab: string, recordingId?: number) => {
    setSelectedRecordingId(recordingId);
    setActiveTab(tab);
  };

  if (checkingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F5F7F6] text-slate-600 text-sm">
        <div className="saas-card px-6 py-4 rounded-2xl flex items-center gap-3">
          <div className="w-2.5 h-2.5 rounded-full bg-emerald-600 animate-ping" />
          <span>Loading JailShield...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return <LoginView onLogin={setUser} />;
  }

  const mainMenu = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'recordings', label: 'Recordings', icon: FileAudio },
    { id: 'live-record', label: 'Live Record & AI', icon: Mic },
    { id: 'live', label: 'Live Monitor', icon: Radio },
    { id: 'alerts', label: 'AI Alerts', icon: AlertTriangle },
    { id: 'tts', label: 'TTS Test', icon: Volume2 },
  ];

  const generalMenu = [
    { id: 'admin', label: 'Settings & Privacy', icon: Settings },
  ];

  const tabTitle: Record<string, string> = {
    dashboard: 'Dashboard',
    recordings: 'Recorded Audio',
    'live-record': 'Live Record & AI',
    live: 'Live Monitoring',
    alerts: 'AI Alerts',
    tts: 'Sarvam TTS Test',
    admin: 'Administration',
  };

  return (
    <div className="min-h-screen flex bg-[#F5F7F6] text-slate-900">
      {/* Left Crisp Sidebar */}
      <aside className="w-[260px] bg-[#FAFBFB] border-r border-[#E6E9E8] hidden md:flex flex-col justify-between p-4 shrink-0 sticky top-0 h-screen">
        <div className="space-y-5">
          {/* Brand */}
          <div className="flex items-center gap-3 px-2 pt-1">
            <div className="w-9 h-9 rounded-xl emerald-hero-card flex items-center justify-center text-white shadow-sm">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <span className="text-lg font-bold text-slate-900 tracking-tight">JailShield</span>
          </div>

          {/* Search box */}
          <button
            onClick={() => navigate('recordings')}
            className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-white border border-[#E6E9E8] text-xs text-slate-400 hover:border-slate-300 transition"
          >
            <span className="flex items-center gap-2">
              <Search className="w-3.5 h-3.5" />
              Search calls...
            </span>
            <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-500">
              ⌘ K
            </span>
          </button>

          {/* MAIN MENU */}
          <div>
            <div className="px-3 mb-2 text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
              Main Menu
            </div>
            <nav className="space-y-1">
              {mainMenu.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => navigate(item.id)}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-[13px] font-medium transition-all ${
                      active
                        ? 'nav-pill-active'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className={`w-4 h-4 ${active ? 'text-white' : 'text-slate-500'}`} />
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* GENERAL */}
          <div>
            <div className="px-3 mb-2 text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
              General
            </div>
            <nav className="space-y-1">
              {generalMenu.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => navigate(item.id)}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13px] font-medium transition-all ${
                      active
                        ? 'nav-pill-active'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
                    }`}
                  >
                    <Icon className={`w-4 h-4 ${active ? 'text-white' : 'text-slate-500'}`} />
                    {item.label}
                  </button>
                );
              })}
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13px] font-medium text-slate-600 hover:text-red-600 hover:bg-red-50 transition-all"
              >
                <LogOut className="w-4 h-4 text-slate-500" />
                Log out
              </button>
            </nav>
          </div>
        </div>

        {/* Bottom Status Card (matches Upgrade Pro card style) */}
        <div className="p-4 rounded-2xl bg-white border border-[#E6E9E8] space-y-2.5">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-700" />
            <span className="text-xs font-bold text-slate-900">AI Screening Ready</span>
          </div>
          <p className="text-[11px] text-slate-500 leading-relaxed">
            Kannada + English context engine active. Human officer verifies all alerts.
          </p>
          <div className="flex gap-2 pt-1">
            <button
              onClick={() => navigate('live')}
              className="flex-1 btn-emerald text-[11px] font-semibold py-1.5 px-2.5 rounded-lg"
            >
              Live Demo
            </button>
            <button
              onClick={() => navigate('admin')}
              className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold py-1.5 px-2.5 rounded-lg transition"
            >
              Privacy
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Navigation Header */}
        <header className="h-16 bg-white/85 backdrop-blur-md border-b border-[#E6E9E8] px-4 md:px-8 flex items-center justify-between sticky top-0 z-20">
          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-1">
              <button
                onClick={() => navigate('dashboard')}
                className="p-1.5 rounded-lg border border-[#E6E9E8] text-slate-500 hover:bg-slate-50"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button className="p-1.5 rounded-lg border border-[#E6E9E8] text-slate-400">
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span className="text-slate-400 font-medium">JailShield</span>
              <span className="text-slate-300">&gt;</span>
              <span className="font-semibold text-slate-900">{tabTitle[activeTab]}</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => navigate('alerts')}
              title="AI Alerts"
              className="p-2 rounded-xl border border-[#E6E9E8] bg-white text-slate-600 hover:bg-slate-50 transition"
            >
              <Bell className="w-4 h-4" />
            </button>
            <button
              onClick={() => navigate('live')}
              title="Live Monitor"
              className="hidden sm:flex p-2 rounded-xl border border-[#E6E9E8] bg-white text-slate-600 hover:bg-slate-50 transition"
            >
              <Mail className="w-4 h-4" />
            </button>
            <button
              onClick={() => navigate('admin')}
              title="Privacy & Help"
              className="hidden sm:flex p-2 rounded-xl border border-[#E6E9E8] bg-white text-slate-600 hover:bg-slate-50 transition"
            >
              <HelpCircle className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2.5 pl-2 pr-1 py-1 rounded-xl border border-[#E6E9E8] bg-white">
              <div className="w-7 h-7 rounded-full emerald-hero-card text-white text-xs font-bold flex items-center justify-center">
                {user.full_name.charAt(0)}
              </div>
              <div className="hidden lg:block pr-2">
                <div className="text-xs font-semibold text-slate-900 leading-none">
                  {user.full_name}
                </div>
                <div className="text-[10px] text-slate-500 uppercase mt-0.5">{user.role}</div>
              </div>
            </div>

            <button
              onClick={() => navigate('recordings')}
              className="btn-emerald px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Upload Call</span>
            </button>
          </div>
        </header>

        {/* Mobile Nav Strip */}
        <div className="md:hidden flex gap-1.5 px-4 py-2.5 bg-white border-b border-[#E6E9E8] overflow-x-auto">
          {[...mainMenu, ...generalMenu].map((item) => (
            <button
              key={item.id}
              onClick={() => navigate(item.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium shrink-0 ${
                activeTab === item.id ? 'nav-pill-active' : 'bg-slate-100 text-slate-600'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <main className="flex-1 p-4 md:p-7 overflow-y-auto">
          <div key={activeTab} className="max-w-[1320px] mx-auto animate-fade-in-up">
            {activeTab === 'dashboard' && <DashboardView onNavigate={navigate} />}
            {activeTab === 'recordings' && (
              <RecordingsView initialRecordingId={selectedRecordingId} />
            )}
            {activeTab === 'live-record' && <LiveRecordView />}
            {activeTab === 'live' && <LiveMonitorView />}
            {activeTab === 'alerts' && <AlertsView />}
            {activeTab === 'tts' && <TtsTestView />}
            {activeTab === 'admin' && <AdminView currentUser={user} />}
          </div>
        </main>
      </div>
    </div>
  );
}

export default App;
