import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/syncClient';
import {
  Users, UserPlus, ShieldCheck, Wrench, KeyRound, Ban, CheckCircle2,
  AlertCircle, Trash2, RotateCcw,
} from 'lucide-react';

interface PlantUser {
  id: string;
  username: string;
  displayName: string;
  role: 'manager' | 'technician';
  disabled: boolean;
  createdAt?: string;
}

const ROLE_LABEL: Record<string, string> = {
  manager: 'مدیر / سرپرست نگهداری و تعمیرات',
  technician: 'تکنسین فنی',
};

export default function UsersPage() {
  const { user: me } = useAuth();
  const [users, setUsers] = useState<PlantUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [form, setForm] = useState({ username: '', displayName: '', password: '', role: 'technician' });
  const [creating, setCreating] = useState(false);

  const [resetFor, setResetFor] = useState<PlantUser | null>(null);
  const [newPassword, setNewPassword] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<{ users: PlantUser[] }>('/users');
      setUsers(data.users);
    } catch (err: any) {
      setError(err?.message || 'دریافت فهرست کاربران ناموفق بود.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const flash = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 4000);
  };

  const createUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setError(null);
    try {
      await apiFetch('/users', { method: 'POST', body: JSON.stringify(form) });
      setForm({ username: '', displayName: '', password: '', role: 'technician' });
      flash('کاربر جدید ساخته شد.');
      load();
    } catch (err: any) {
      setError(err?.message || 'ساخت کاربر ناموفق بود.');
    } finally {
      setCreating(false);
    }
  };

  const patchUser = async (id: string, changes: Record<string, unknown>, message: string) => {
    setError(null);
    try {
      await apiFetch(`/users/${id}`, { method: 'PATCH', body: JSON.stringify(changes) });
      flash(message);
      load();
    } catch (err: any) {
      setError(err?.message || 'تغییر کاربر ناموفق بود.');
    }
  };

  const removeUser = async (id: string) => {
    if (!window.confirm('این کاربر حذف شود؟ تغییرات ثبت‌شده توسط او در سوابق باقی می‌ماند.')) return;
    setError(null);
    try {
      await apiFetch(`/users/${id}`, { method: 'DELETE' });
      flash('کاربر حذف شد.');
      load();
    } catch (err: any) {
      setError(err?.message || 'حذف کاربر ناموفق بود.');
    }
  };

  if (me?.role !== 'manager') {
    return (
      <div className="max-w-3xl mx-auto bg-amber-50 border border-amber-200 rounded-xl p-6 text-sm text-amber-900">
        این صفحه تنها برای مدیر سامانه در دسترس است.
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {notice && (
        <div className="fixed bottom-6 left-6 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-2xl flex items-center gap-3 border border-slate-700">
          <CheckCircle2 className="w-5 h-5 text-emerald-400" />
          <span className="text-xs font-semibold">{notice}</span>
        </div>
      )}

      <div>
        <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
          <Users className="w-6 h-6 text-indigo-600" />
          مدیریت کاربران سامانه
        </h2>
        <p className="text-xs text-slate-500 mt-1">
          هر کاربر با نام کاربری و پسورد مخصوص خود وارد می‌شود و نام او روی همه رکوردهایی که ثبت یا ویرایش می‌کند ثبت می‌شود.
        </p>
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-xl px-4 py-3 text-xs flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Create user */}
      <form onSubmit={createUser} className="bg-white rounded-xl shadow-xs border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center gap-2">
          <UserPlus className="w-5 h-5 text-slate-500" />
          <h3 className="font-bold text-sm text-slate-800">افزودن کاربر جدید</h3>
        </div>
        <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">نام کاربری (برای ورود)</label>
            <input
              value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value })}
              required
              className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500"
              placeholder="مثال: tehrani"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">نام و نام خانوادگی (در سوابق ثبت می‌شود)</label>
            <input
              value={form.displayName}
              onChange={(e) => setForm({ ...form, displayName: e.target.value })}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500"
              placeholder="مثال: سید حامد محمدی"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">پسورد (حداقل ۶ کاراکتر)</label>
            <input
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              required
              minLength={6}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">نقش سازمانی</label>
            <select
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500"
            >
              <option value="technician">تکنسین فنی — ثبت دستورکار و چک‌لیست</option>
              <option value="manager">مدیر — دسترسی کامل</option>
            </select>
          </div>
        </div>
        <div className="px-6 pb-6 flex justify-end">
          <button
            type="submit"
            disabled={creating}
            className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold transition-colors cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
          >
            <UserPlus className="w-4 h-4" />
            {creating ? 'در حال ساخت...' : 'ساخت کاربر'}
          </button>
        </div>
      </form>

      {/* User list */}
      <div className="bg-white rounded-xl shadow-xs border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <h3 className="font-bold text-sm text-slate-800">کاربران سامانه</h3>
          <span className="text-[11px] font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
            {users.length} کاربر
          </span>
        </div>

        {loading ? (
          <p className="p-6 text-xs text-slate-500">در حال دریافت فهرست کاربران...</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {users.map((u) => (
              <div key={u.id} className="p-4 flex flex-wrap items-center gap-3 justify-between">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      u.disabled
                        ? 'bg-slate-100 text-slate-400'
                        : u.role === 'manager'
                          ? 'bg-indigo-100 text-indigo-600'
                          : 'bg-emerald-100 text-emerald-600'
                    }`}
                  >
                    {u.role === 'manager' ? <ShieldCheck className="w-4.5 h-4.5" /> : <Wrench className="w-4.5 h-4.5" />}
                  </div>
                  <div className="min-w-0">
                    <div className="font-bold text-slate-800 text-sm truncate">
                      {u.displayName}
                      {u.id === me?.id && <span className="text-[10px] text-indigo-600 mr-2">(شما)</span>}
                    </div>
                    <div className="text-[11px] text-slate-500 font-mono truncate">
                      {u.username} • {ROLE_LABEL[u.role]}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                      u.disabled
                        ? 'bg-slate-100 text-slate-500 border-slate-200'
                        : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    }`}
                  >
                    {u.disabled ? 'غیرفعال' : 'فعال'}
                  </span>

                  <button
                    onClick={() => { setResetFor(u); setNewPassword(''); }}
                    title="تغییر پسورد"
                    className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
                  >
                    <KeyRound className="w-4 h-4" />
                  </button>

                  <button
                    onClick={() =>
                      patchUser(
                        u.id,
                        { disabled: !u.disabled },
                        u.disabled ? 'کاربر فعال شد.' : 'کاربر غیرفعال شد.',
                      )
                    }
                    title={u.disabled ? 'فعال‌سازی' : 'غیرفعال‌سازی'}
                    className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
                  >
                    {u.disabled ? <RotateCcw className="w-4 h-4" /> : <Ban className="w-4 h-4" />}
                  </button>

                  {u.id !== me?.id && (
                    <button
                      onClick={() => removeUser(u.id)}
                      title="حذف کاربر"
                      className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Reset password modal */}
      {resetFor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full overflow-hidden border border-slate-200">
            <div className="px-6 py-4 bg-indigo-900 text-white flex items-center gap-2">
              <KeyRound className="w-5 h-5 text-indigo-300" />
              <h3 className="font-bold text-sm">تغییر پسورد {resetFor.displayName}</h3>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                patchUser(resetFor.id, { password: newPassword }, 'پسورد تغییر کرد.');
                setResetFor(null);
              }}
              className="p-6 space-y-4 text-xs"
            >
              <div>
                <label className="block font-semibold text-slate-700 mb-1">پسورد جدید</label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                  minLength={6}
                  autoFocus
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setResetFor(null)}
                  className="px-4 py-2 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold cursor-pointer"
                >
                  تغییر پسورد
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
