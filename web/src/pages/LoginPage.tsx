import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Factory, LogIn, AlertCircle, Cpu, Layers, User, Lock, Server } from 'lucide-react';

export const LoginPage: React.FC = () => {
  const { signIn } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password) {
      setError('نام کاربری و پسورد را وارد کنید.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await signIn(username.trim(), password);
    } catch (err: any) {
      setError(err?.message || 'ورود ناموفق بود.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 text-slate-100"
      dir="rtl"
    >
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-32 -right-32 w-96 h-96 rounded-full bg-indigo-600/15 blur-3xl" />
        <div className="absolute -bottom-32 -left-32 w-96 h-96 rounded-full bg-violet-600/15 blur-3xl" />
      </div>

      <div className="relative z-10 sm:mx-auto sm:w-full sm:max-w-md text-center">
        <div className="inline-flex items-center justify-center p-3.5 rounded-2xl bg-indigo-600/20 border border-indigo-500/30 text-indigo-400 shadow-2xl shadow-indigo-500/20 mb-4 backdrop-blur-md">
          <Factory className="h-10 w-10 text-indigo-400" />
        </div>

        <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white flex items-center justify-center gap-2">
          <span>سیستم جامع نگهداری و تعمیرات</span>
          <span className="text-indigo-400 font-mono text-xl sm:text-2xl font-bold bg-indigo-500/10 px-2 py-0.5 rounded-lg border border-indigo-500/20">
            CMMS
          </span>
        </h1>
        <p className="mt-2 text-xs sm:text-sm text-slate-400 max-w-sm mx-auto">
          سامانه یکپارچه مدیریت خطوط تولید و نگهداری پیشگیرانه — نسخه شبکه داخلی کارخانه
        </p>
      </div>

      <div className="relative z-10 mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <form
          onSubmit={submit}
          className="bg-slate-900/90 border border-slate-800/90 py-8 px-6 shadow-2xl rounded-3xl sm:px-8 backdrop-blur-xl space-y-5"
        >
          <div className="flex items-center gap-2 text-indigo-300 text-sm font-bold">
            <LogIn className="w-4 h-4" />
            <span>ورود به سامانه</span>
          </div>

          {error && (
            <div className="p-3.5 bg-rose-500/10 border border-rose-500/30 rounded-2xl text-rose-300 text-xs flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
              <div className="leading-relaxed">{error}</div>
            </div>
          )}

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">نام کاربری</label>
              <div className="relative">
                <User className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 pointer-events-none" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  autoComplete="username"
                  autoFocus
                  className="w-full bg-slate-950/70 border border-slate-700 rounded-xl pr-9 pl-3 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                  placeholder="مثال: admin"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">پسورد</label>
              <div className="relative">
                <Lock className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 pointer-events-none" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  className="w-full bg-slate-950/70 border border-slate-700 rounded-xl pr-9 pl-3 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                  placeholder="••••••••"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-2xl text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-500 transition-colors cursor-pointer shadow-lg disabled:opacity-50"
          >
            <LogIn className="w-4 h-4" />
            {busy ? 'در حال ورود...' : 'ورود'}
          </button>

          <div className="pt-3 grid grid-cols-3 gap-2 border-t border-slate-800/80 text-center">
            <div className="p-2 rounded-xl bg-slate-950/50 border border-slate-800/50">
              <Server className="w-3.5 h-3.5 text-indigo-400 mx-auto mb-1" />
              <div className="text-[10px] text-slate-400 font-medium">سرور داخلی</div>
            </div>
            <div className="p-2 rounded-xl bg-slate-950/50 border border-slate-800/50">
              <Cpu className="w-3.5 h-3.5 text-emerald-400 mx-auto mb-1" />
              <div className="text-[10px] text-slate-400 font-medium">کار آفلاین</div>
            </div>
            <div className="p-2 rounded-xl bg-slate-950/50 border border-slate-800/50">
              <Layers className="w-3.5 h-3.5 text-violet-400 mx-auto mb-1" />
              <div className="text-[10px] text-slate-400 font-medium">اشتراک بین کاربران</div>
            </div>
          </div>
        </form>

        <p className="mt-5 text-center text-xs text-slate-500 leading-relaxed">
          در صورت قطع شبکه، سامانه به‌صورت آفلاین کار می‌کند و اطلاعات پس از اتصال ارسال می‌شود.
        </p>
      </div>
    </div>
  );
};

export default LoginPage;
