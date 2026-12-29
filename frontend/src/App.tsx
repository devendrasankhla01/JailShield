import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  FileAudio,
  LayoutDashboard,
  LogOut,
  Mic,
  Radio,
  Settings,
  Shield,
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
      <div className="min-h-screen flex items-center justify-center bg-[#F3F6FA] text-slate-600 text-sm">
        <div className="ksp-card px-6 py-4 rounded-2xl flex items-center gap-3">
          <div className="w-2.5 h-2.5 rounded-full bg-[#0B4EA2] animate-ping" />
          <span>Loading Karnataka Prisons Voice Intelligence...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return <LoginView onLogin={setUser} />;
  }

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'recordings', label: 'Recorded Audio', icon: FileAudio },
    { id: 'live-record', label: 'Live Record & AI', icon: Mic },
    { id: 'live', label: 'Live Monitor', icon: Radio },
    { id: 'alerts', label: 'AI Alerts', icon: AlertTriangle },
    { id: 'tts', label: 'TTS Test', icon: Volume2 },
    { id: 'admin', label: 'Administration', icon: Settings },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F3F6FA] text-slate-900">
      {/* Top Official Karnataka State Header */}
      <header className="bg-white border-b border-slate-200/80 px-4 md:px-8 py-3">
        <div className="max-w-[1380px] mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#0B4EA2] to-[#072B5E] p-0.5 shadow-md flex items-center justify-center shrink-0">
              <div className="w-full h-full rounded-[14px] bg-white flex items-center justify-center">
                <Shield className="w-5 h-5 text-[#0B4EA2]" />
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base md:text-lg font-extrabold text-slate-900 tracking-tight leading-tight">
                  JailShield
                </span>
                <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                  Karnataka Prisons
                </span>
              </div>
              <div className="text-[11px] text-slate-500 font-medium">
                ಕರ್ನಾಟಕ ಕಾರಾಗೃಹಗಳ ಧ್ವನಿ ಗುಪ್ತಚರ ಪೋರ್ಟಲ್ · Prison Voice Intelligence
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-50/70 border border-emerald-200/70">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-[11px] font-semibold text-emerald-800">
                Sarvam saaras:v4 + 105B Ready
              </span>
            </div>

            <div className="hidden sm:flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200">
              <div className="w-7 h-7 rounded-lg bg-[#0B4EA2] text-white text-xs font-bold flex items-center justify-center">
                {user.full_name.charAt(0)}
              </div>
              <div>
                <div className="text-xs font-semibold text-slate-900 leading-none">
                  {user.full_name}
                </div>
                <div className="text-[10px] text-[#0B4EA2] font-bold uppercase mt-0.5">
                  {user.role}
                </div>
              </div>
            </div>

            <button
              onClick={handleLogout}
              className="btn-ksp-orange px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </header>

      {/* Sleek Royal Blue Navigation Bar with Pill Tabs */}
      <nav className="ksp-navbar sticky top-0 z-30 shadow-md">
        <div className="max-w-[1380px] mx-auto px-4 md:px-8 py-2 flex items-center gap-1.5 overflow-x-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => navigate(item.id)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                  active
                    ? 'bg-white text-[#0B4EA2] shadow-sm'
                    : 'text-blue-100 hover:text-white hover:bg-white/10'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${active ? 'text-[#0B4EA2]' : ''}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-1 p-4 md:p-7">
        <div key={activeTab} className="max-w-[1380px] mx-auto animate-fade-in-up">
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

      {/* Official Footer */}
      <footer className="bg-white border-t border-slate-200 py-4 px-6 text-center text-[11px] text-slate-500">
        Karnataka Prisons &amp; Correctional Services · AI performs first-pass contextual screening;
        every alert is verified by an authorised human officer.
      </footer>
    </div>
  );
}

export default App;
