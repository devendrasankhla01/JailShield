import React, { useState } from 'react';
import { Check, Lock, Shield, User as UserIcon } from 'lucide-react';
import { api, setToken } from '../api';
import type { User } from '../types';

interface Props {
  onLogin: (user: User) => void;
}

export const LoginView: React.FC<Props> = ({ onLogin }) => {
  const [username, setUsername] = useState('officer');
  const [password, setPassword] = useState('officer123');
  const [roleTab, setRoleTab] = useState<'officer' | 'supervisor' | 'admin'>('officer');
  const [consent, setConsent] = useState(true);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const selectRole = (role: 'officer' | 'supervisor' | 'admin', u: string, p: string) => {
    setRoleTab(role);
    setUsername(u);
    setPassword(p);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!consent) {
      setError('Please acknowledge the authorised monitoring policy.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const res = await api.login(username, password);
      setToken(res.access_token);
      onLogin(res.user);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F9FC]">
      {/* Top SSO Karnataka Style Header */}
      <header className="bg-white border-b border-slate-200 px-6 md:px-14 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-full bg-gradient-to-br from-amber-500 via-red-600 to-amber-700 p-0.5 shadow-sm flex items-center justify-center">
            <div className="w-full h-full rounded-full bg-white flex items-center justify-center">
              <Shield className="w-6 h-6 text-[#0B4EA2]" />
            </div>
          </div>
          <div>
            <div className="text-lg font-bold text-slate-900 leading-tight">
              SSO Karnataka · JailShield
            </div>
            <div className="text-[11px] font-medium text-amber-700">
              e-Authentication Service · Karnataka Prisons
            </div>
          </div>
        </div>
        <div className="hidden sm:flex items-center gap-5 text-xs font-medium text-slate-600">
          <span>Karnataka Prisons HQ</span>
          <span>Help Desk: 1800-4250-100</span>
        </div>
      </header>

      {/* Main Two-Column SSO Layout */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-10 md:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        {/* Left Hero Column */}
        <div className="lg:col-span-7 space-y-5 animate-fade-in-up">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-[#0B4EA2] text-xs font-semibold">
            ಕರ್ನಾಟಕ ಕಾರಾಗೃಹಗಳು · Prison Voice Intelligence
          </div>
          <h1 className="text-4xl md:text-5xl font-extrabold text-slate-900 tracking-tight leading-[1.12]">
            One portal for
            <br />
            prison call intelligence
          </h1>
          <p className="text-sm md:text-base text-slate-600 max-w-lg leading-relaxed">
            Authorised Kannada-English call screening, live threat monitoring, and tamper-verified
            evidence review for Karnataka Prisons &amp; Correctional Services.
          </p>

          <div className="space-y-2.5 pt-2 text-sm text-slate-700">
            <div className="flex items-center gap-2.5">
              <Check className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>AI screens context; human officers verify every alert</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Check className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Privileged legal counsel numbers automatically excluded</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Check className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>SHA-256 tamper hashing &amp; full officer audit trail</span>
            </div>
          </div>
        </div>

        {/* Right Sign-In Card (SSO Karnataka style) */}
        <div className="lg:col-span-5 animate-fade-in-up">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl shadow-slate-900/[0.06] overflow-hidden">
            <div className="p-6 md:p-7 space-y-5">
              <p className="text-xs text-center text-slate-500 font-medium">
                Sign in once to access prison voice intelligence services.
              </p>

              {/* Role Selector Tabs */}
              <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-100 border border-slate-200 text-xs">
                {[
                  { id: 'officer' as const, label: 'Officer', u: 'officer', p: 'officer123' },
                  { id: 'supervisor' as const, label: 'Supervisor', u: 'supervisor', p: 'supervisor123' },
                  { id: 'admin' as const, label: 'Admin', u: 'admin', p: 'admin123' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => selectRole(tab.id, tab.u, tab.p)}
                    className={`py-2 px-2 rounded-lg font-semibold transition ${
                      roleTab === tab.id
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    User Name
                  </label>
                  <div className="relative">
                    <UserIcon className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="Username"
                      className="w-full saas-input rounded-lg pl-9 pr-3 py-2.5 text-sm"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Password"
                      className="w-full saas-input rounded-lg pl-9 pr-3 py-2.5 text-sm"
                      required
                    />
                  </div>
                </div>

                <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={consent}
                    onChange={(e) => setConsent(e.target.checked)}
                    className="rounded border-slate-300 text-[#2E3EE8]"
                  />
                  <span>
                    I consent to <span className="text-[#0B4EA2] font-medium">Authorised Monitoring Policy</span>
                  </span>
                </label>

                {error && (
                  <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg p-2.5">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-[#3340E8] hover:bg-[#2733CC] text-white font-semibold py-2.5 rounded-lg text-sm shadow-md transition disabled:opacity-50"
                >
                  {loading ? 'Signing In...' : 'Sign In'}
                </button>
              </form>
            </div>
            <div className="h-1.5 bg-gradient-to-r from-[#0B4EA2] via-[#3340E8] to-[#D99B26]" />
          </div>
        </div>
      </main>
    </div>
  );
};
