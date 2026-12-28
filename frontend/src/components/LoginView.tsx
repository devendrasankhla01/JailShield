import React, { useState } from 'react';
import { ShieldAlert, Lock, User as UserIcon, ArrowRight, Sparkles } from 'lucide-react';
import { api, setToken } from '../api';
import type { User } from '../types';

interface Props {
  onLogin: (user: User) => void;
}

export const LoginView: React.FC<Props> = ({ onLogin }) => {
  const [username, setUsername] = useState('officer');
  const [password, setPassword] = useState('officer123');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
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

  const quickFill = (u: string, p: string) => {
    setUsername(u);
    setPassword(p);
  };

  return (
    <div className="min-h-screen relative flex items-center justify-center bg-[#F5F7F6] px-4 overflow-hidden">
      {/* Subtle Emerald Ambient Accents */}
      <div className="pointer-events-none absolute -top-40 -left-40 w-[30rem] h-[30rem] rounded-full bg-emerald-500/10 blur-[120px]" />
      <div className="pointer-events-none absolute -bottom-40 -right-40 w-[30rem] h-[30rem] rounded-full bg-teal-500/10 blur-[120px]" />

      <div className="w-full max-w-md bg-white border border-[#E6E9E8] shadow-xl shadow-slate-900/[0.04] rounded-3xl p-8 relative z-10 animate-fade-in-up">
        <div className="flex items-center gap-3.5 mb-8">
          <div className="w-12 h-12 rounded-2xl emerald-hero-card flex items-center justify-center text-white shadow-md">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight">JailShield</h1>
              <span className="text-[10px] font-mono font-semibold uppercase px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                v1.0
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Karnataka Prisons · Voice Intelligence
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Officer ID / Username
            </label>
            <div className="relative">
              <UserIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full saas-input rounded-xl pl-10 pr-3.5 py-2.5 text-sm"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full saas-input rounded-xl pl-10 pr-3.5 py-2.5 text-sm"
                required
              />
            </div>
          </div>

          {error && (
            <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl p-3">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="group w-full mt-2 btn-emerald font-semibold py-3 rounded-xl text-sm flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <span>{loading ? 'Signing in...' : 'Sign In to Dashboard'}</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
          </button>
        </form>

        <div className="mt-7 pt-5 border-t border-slate-100">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 mb-2.5">
            <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
            <span>Quick Demo Access</span>
          </div>
          <div className="grid grid-cols-3 gap-2 text-xs">
            {[
              { label: 'Officer', u: 'officer', p: 'officer123' },
              { label: 'Supervisor', u: 'supervisor', p: 'supervisor123' },
              { label: 'Admin', u: 'admin', p: 'admin123' },
            ].map((role) => (
              <button
                key={role.u}
                type="button"
                onClick={() => quickFill(role.u, role.p)}
                className={`py-2 px-2 rounded-xl border transition-all font-medium ${
                  username === role.u
                    ? 'nav-pill-active border-transparent'
                    : 'bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-700'
                }`}
              >
                {role.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
