import React, { useEffect, useState } from 'react';
import { PhoneOff, Trash2, UserPlus } from 'lucide-react';
import { api } from '../api';
import type { PrivilegedNumber, User } from '../types';

export const AdminView: React.FC<{ currentUser: User }> = ({ currentUser }) => {
  const [users, setUsers] = useState<User[]>([]);
  const [numbers, setNumbers] = useState<PrivilegedNumber[]>([]);
  const [phone, setPhone] = useState('');
  const [label, setLabel] = useState('Legal Counsel');

  const load = async () => {
    const nums = await api.listPrivilegedNumbers();
    setNumbers(nums);
    if (currentUser.role === 'admin' || currentUser.role === 'supervisor') {
      const u = await api.listUsers();
      setUsers(u);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const addNumber = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phone.trim()) return;
    await api.addPrivilegedNumber(phone, label);
    setPhone('');
    load();
  };

  const removeNumber = async (id: number) => {
    await api.deletePrivilegedNumber(id);
    load();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          Administration &amp; Privacy Controls
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Manage privileged attorney-client exclusions and authorized prison personnel
        </p>
      </div>

      {/* Privileged Lawyer Numbers */}
      <div className="saas-card rounded-2xl p-5 space-y-4">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
          <div className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700">
            <PhoneOff className="w-4 h-4" />
          </div>
          Privileged / Lawyer Number Exclusions
        </div>
        <p className="text-xs text-slate-500">
          Calls involving these numbers are automatically excluded from transcription and AI screening to protect attorney-client privilege.
        </p>

        {(currentUser.role === 'admin' || currentUser.role === 'supervisor') && (
          <form onSubmit={addNumber} className="flex flex-wrap gap-2.5 text-xs">
            <input
              type="text"
              placeholder="+919845000000"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="saas-input rounded-xl px-3.5 py-2 font-mono"
              required
            />
            <input
              type="text"
              placeholder="Counsel Name / Label"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              className="saas-input rounded-xl px-3.5 py-2"
              required
            />
            <button type="submit" className="btn-emerald px-4 py-2 font-semibold rounded-xl">
              Add Exclusion
            </button>
          </form>
        )}

        <div className="divide-y divide-[#ECEFEF] text-xs">
          {numbers.map((n) => (
            <div key={n.id} className="py-3 flex items-center justify-between">
              <div>
                <span className="font-mono font-semibold text-slate-900 mr-3">{n.phone_number}</span>
                <span className="text-slate-500">{n.label}</span>
              </div>
              {(currentUser.role === 'admin' || currentUser.role === 'supervisor') && (
                <button
                  onClick={() => removeNumber(n.id)}
                  className="text-red-600 hover:text-red-700 p-1.5 rounded-lg hover:bg-red-50 transition"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Users list */}
      {users.length > 0 && (
        <div className="saas-card rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <div className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700">
              <UserPlus className="w-4 h-4" />
            </div>
            Registered Officers &amp; Roles
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="text-slate-400 border-b border-[#ECEFEF] bg-[#FAFBFB]">
                <tr>
                  <th className="py-2.5 px-3 font-medium">Username</th>
                  <th className="py-2.5 px-3 font-medium">Name</th>
                  <th className="py-2.5 px-3 font-medium">Role</th>
                  <th className="py-2.5 px-3 font-medium">Prison</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F4F3]">
                {users.map((u) => (
                  <tr key={u.id} className="text-slate-700 hover:bg-[#FAFBFB] transition">
                    <td className="py-2.5 px-3 font-mono font-semibold text-slate-900">
                      {u.username}
                    </td>
                    <td className="py-2.5 px-3">{u.full_name}</td>
                    <td className="py-2.5 px-3 font-mono uppercase text-emerald-700 font-semibold">
                      {u.role}
                    </td>
                    <td className="py-2.5 px-3 text-slate-500">{u.jail_name}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
