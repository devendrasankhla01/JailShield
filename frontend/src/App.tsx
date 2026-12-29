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
      <div className="min-h-screen flex items-center justify-center bg-[#F0F3F7] text-slate-600 text-sm">
        <div className="ksp-card px-6 py-4 rounded-xl flex items-center gap-3">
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
    { id: 'dashboard', label: 'Home / Dashboard', icon: LayoutDashboard },
    { id: 'recordings', label: 'Recorded Audio', icon: FileAudio },
    { id: 'live-record', label: 'Live Record & AI', icon: Mic },
    { id: 'live', label: 'Live Monitor', icon: Radio },
    { id: 'alerts', label: 'AI Alerts', icon: AlertTriangle },
    { id: 'tts', label: 'TTS Test', icon: Volume2 },
    { id: 'admin', label: 'Administration', icon: Settings },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F0F3F7] text-slate-900">
      {/* Top Official Karnataka State Header */}
      <header className="bg-white border-b border-slate-200 px-4 md:px-8 py-3">
        <div className="max-w-[1380px] mx-auto flex flex-wrap items-center justify-between gap-4">
          {/* Left Emblem & Bilingual Title */}
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-amber-500 via-red-600 to-amber-700 p-0.5 shadow-sm flex items-center justify-center shrink-0">
              <div className="w-full h-full rounded-full bg-white flex items-center justify-center">
                <Shield className="w-6 h-6 text-[#0B4EA2]" />
              </div>
            </div>
            <div>
              <div className="text-base md:text-lg font-bold text-slate-900 leading-tight">
                Prison Voice Intelligence Portal
              </div>
              <div className="text-[11px] text-slate-500">
                Karnataka Prisons &amp; Correctional Services
              </div>
              <div className="text-xs font-semibold text-slate-800 mt-0.5">
                ಕರ್ನಾಟಕ ಕಾರಾಗೃಹಗಳ ಧ್ವನಿ ಗುಪ್ತಚರ ಪೋರ್ಟಲ್
              </div>
            </div>
          </div>

          {/* Right: System Badge + Officer Profile + Saffron Logout/Action Button */}
          <div className="flex items-center gap-3">
            <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <div className="text-right">
                <div className="text-[11px] font-bold text-[#0B4EA2] leading-none">
                  JAILSHIELD · AI
                </div>
                <div className="text-[10px] text-slate-500">Sarvam saaras:v4 + 105B</div>
              </div>
            </div>

            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-blue-50/60 border border-blue-100">
              <div className="w-7 h-7 rounded-full bg-[#0B4EA2] text-white text-xs font-bold flex items-center justify-center">
                {user.full_name.charAt(0)}
              </div>
              <div>
                <div className="text-xs font-semibold text-slate-900 leading-none">
                  {user.full_name}
                </div>
                <div className="text-[10px] text-[#0B4EA2] font-semibold uppercase mt-0.5">
                  {user.role}
                </div>
              </div>
            </div>

            <button
              onClick={handleLogout}
              className="btn-ksp-orange px-4 py-2 rounded-full text-xs font-bold flex items-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </header>

      {/* Official Royal Blue Navigation Bar with Gold Accent */}
      <nav className="ksp-navbar sticky top-0 z-30 shadow-md">
        <div className="max-w-[1380px] mx-auto px-4 md:px-8 flex items-center gap-1 overflow-x-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => navigate(item.id)}
                className={`flex items-center gap-2 px-4 py-3 text-xs md:text-[13px] font-semibold whitespace-nowrap transition-all border-b-2 ${
                  active
                    ? 'bg-white/15 text-white border-[#F7941D]'
                    : 'text-blue-100 hover:text-white hover:bg-white/10 border-transparent'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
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

      {/* Official Government Footer */}
      <footer className="bg-white border-t border-slate-200 py-4 px-6 text-center text-[11px] text-slate-500">
        Disclaimer: This system belongs to Karnataka Prisons &amp; Correctional Services, Government
        of Karnataka. AI performs first-pass screening only; an authorised human officer must verify
        every alert.
      </footer>
    </div>
  );
}

export default App;
