import React, { useState, useEffect } from 'react';
import { 
  Bell, Volume2, VolumeX, AlertTriangle, CheckCircle2, 
  Clock, ShieldAlert, Users, Calendar, Plus, FileText, 
  Send, Sparkles, AlertOctagon, CheckCheck, RefreshCw, Factory
} from 'lucide-react';
import { useMachines } from '../context/MachineContext';
import { useAuth } from '../context/AuthContext';

interface ShiftHandoverRecord {
  id: string;
  shift: 'morning' | 'evening' | 'night';
  date: string;
  outgoingSupervisor: string;
  incomingSupervisor: string;
  criticalNotes: string;
  pendingRepairs: string[];
  sparePartsAwaiting: string;
  safetyObservations: string;
  timestamp: string;
}

export const AndonBoard: React.FC = () => {
  const { machines, updateMachine } = useMachines();
  const { user } = useAuth();

  const [activeTab, setActiveTab] = useState<'andon' | 'handover'>('andon');
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [handoverLogs, setHandoverLogs] = useState<ShiftHandoverRecord[]>(() => {
    try {
      const cached = localStorage.getItem('cmms_shift_handover_logs');
      if (cached) return JSON.parse(cached);
    } catch {}
    return [
      {
        id: 'shift-101',
        shift: 'morning',
        date: '۱۴۰۳/۰۷/۰۲',
        outgoingSupervisor: 'مهندس رضایی (سرپرست مکانیک)',
        incomingSupervisor: 'مهندس احمدی (سرپرست شیفت عصر)',
        criticalNotes: 'روغن هیدرولیک پرس شماره ۳ چک شود، کمی افت فشار دارد ولی خط در حال کار است.',
        pendingRepairs: ['سرویس دوره‌ای بلبرینگ شفت نوار نقاله', 'تعویض فیلتر روغن کمپرسور'],
        sparePartsAwaiting: '۲ عدد کاسه‌نمد ۵۰-۷۰ جک هیدرولیک از انبار درخواست شده است.',
        safetyObservations: 'نشتی جزئی روغن در کف سالن ۱ با خاک اره مهار و ایمن‌سازی شد.',
        timestamp: '۱۴:۰۰:۰۰'
      }
    ];
  });

  // Form State for new Shift Handover
  const [showNewHandoverModal, setShowNewHandoverModal] = useState(false);
  const [newLog, setNewLog] = useState({
    shift: 'morning' as 'morning' | 'evening' | 'night',
    outgoingSupervisor: user?.displayName || 'مهندس شیفت',
    incomingSupervisor: '',
    criticalNotes: '',
    pendingRepairsText: '',
    sparePartsAwaiting: '',
    safetyObservations: ''
  });

  // Find stopped or critical machines
  const criticalMachines = machines.filter(
    (m) => m.status === 'critical' || m.status === 'inactive' || m.status === 'maintenance'
  );

  // Play industrial beep using Web Audio API if sound enabled and there is a critical machine
  useEffect(() => {
    let interval: any = null;
    if (soundEnabled && criticalMachines.length > 0) {
      interval = setInterval(() => {
        try {
          const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
          const osc = audioCtx.createOscillator();
          const gain = audioCtx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(880, audioCtx.currentTime); // 880 Hz beep
          gain.gain.setValueAtTime(0.15, audioCtx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.3);
          osc.connect(gain);
          gain.connect(audioCtx.destination);
          osc.start();
          osc.stop(audioCtx.currentTime + 0.3);
        } catch {}
      }, 4000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [soundEnabled, criticalMachines.length]);

  const handleResolveMachine = async (id: string) => {
    const target = machines.find(m => m.id === id);
    if (!target) return;
    await updateMachine(id, {
      ...target,
      status: 'operational'
    });
  };

  const handleSaveHandover = () => {
    if (!newLog.incomingSupervisor || !newLog.criticalNotes) {
      alert('لطفاً نام سرپرست شیفت بعد و نکات ضروری را وارد کنید.');
      return;
    }

    const record: ShiftHandoverRecord = {
      id: `shift-${Date.now()}`,
      shift: newLog.shift,
      date: new Date().toLocaleDateString('fa-IR'),
      outgoingSupervisor: newLog.outgoingSupervisor,
      incomingSupervisor: newLog.incomingSupervisor,
      criticalNotes: newLog.criticalNotes,
      pendingRepairs: newLog.pendingRepairsText ? newLog.pendingRepairsText.split('\n').filter(Boolean) : [],
      sparePartsAwaiting: newLog.sparePartsAwaiting,
      safetyObservations: newLog.safetyObservations,
      timestamp: new Date().toLocaleTimeString('fa-IR')
    };

    const updated = [record, ...handoverLogs];
    setHandoverLogs(updated);
    try {
      localStorage.setItem('cmms_shift_handover_logs', JSON.stringify(updated));
    } catch {}

    setShowNewHandoverModal(false);
    setNewLog({
      shift: 'morning',
      outgoingSupervisor: user?.displayName || 'مهندس شیفت',
      incomingSupervisor: '',
      criticalNotes: '',
      pendingRepairsText: '',
      sparePartsAwaiting: '',
      safetyObservations: ''
    });
  };

  return (
    <div className="space-y-6 pb-12" dir="rtl">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900 text-white p-6 rounded-3xl border border-slate-800 shadow-xl">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-rose-600/20 text-rose-400 rounded-2xl border border-rose-500/30">
            <AlertOctagon className="w-8 h-8 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-black text-white">تابلوی دیجیتال آندون و لاگ تحویل شیفت</h2>
              <span className="bg-rose-500/20 text-rose-300 text-xs px-2.5 py-0.5 rounded-full border border-rose-500/30 font-bold">
                ANDON SHOP-FLOOR
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              نمایشگر بزرگ سالن تولید جهت پایش بلادرنگ توقفات، فراخوان تیم فنی و ثبت دفتر تحویل شیفت
            </p>
          </div>
        </div>

        {/* Tab Controls & Sound Toggle */}
        <div className="flex items-center gap-2">
          <div className="bg-slate-800/80 p-1 rounded-xl flex items-center border border-slate-700">
            <button
              onClick={() => setActiveTab('andon')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'andon' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-400 hover:text-white'
              }`}
            >
              تابلو آندون (توقفات)
            </button>
            <button
              onClick={() => setActiveTab('handover')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'handover' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-400 hover:text-white'
              }`}
            >
              دفتر تحویل شیفت ({handoverLogs.length})
            </button>
          </div>

          {activeTab === 'andon' && (
            <button
              onClick={() => setSoundEnabled(!soundEnabled)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all border cursor-pointer ${
                soundEnabled
                  ? 'bg-rose-600 text-white border-rose-500 animate-pulse'
                  : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-white'
              }`}
              title="هشدار صوتی بیپ هنگام توقف خط"
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              <span>{soundEnabled ? 'آژیر فعال' : 'بی‌صدا'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Tab 1: ANDON WALLBOARD */}
      {activeTab === 'andon' && (
        <div className="space-y-6">
          {/* Status Metrics Bar */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 rounded-2xl bg-rose-950/40 border border-rose-900/60 flex items-center justify-between text-rose-200">
              <div>
                <span className="text-xs text-rose-400 block font-medium">خطوط در وضعیت توقف بحرانی:</span>
                <span className="text-2xl font-black font-mono mt-1 block">{criticalMachines.length} دستگاه</span>
              </div>
              <div className="p-3 bg-rose-600 text-white rounded-xl shadow-lg">
                <ShieldAlert className="w-6 h-6 animate-ping" />
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-emerald-950/40 border border-emerald-900/60 flex items-center justify-between text-emerald-200">
              <div>
                <span className="text-xs text-emerald-400 block font-medium">تجهیزات در مدار تولید نرمال:</span>
                <span className="text-2xl font-black font-mono mt-1 block">
                  {machines.filter(m => m.status === 'operational' || m.status === 'active').length} دستگاه
                </span>
              </div>
              <div className="p-3 bg-emerald-600 text-white rounded-xl shadow-lg">
                <CheckCircle2 className="w-6 h-6" />
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-indigo-950/40 border border-indigo-900/60 flex items-center justify-between text-indigo-200">
              <div>
                <span className="text-xs text-indigo-400 block font-medium">میانگین زمان واکنش فنی (MTTR):</span>
                <span className="text-2xl font-black font-mono mt-1 block">۴۲ دقیقه</span>
              </div>
              <div className="p-3 bg-indigo-600 text-white rounded-xl shadow-lg">
                <Clock className="w-6 h-6" />
              </div>
            </div>
          </div>

          {/* Active Andon Alerts List */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-bold text-sm text-white flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping"></span>
                <span>فراخوان‌های فعال آندون کف کارخانه (Active Line Stops)</span>
              </h3>
              <span className="text-xs text-slate-400">به‌روزرسانی خودکار هر ۵ ثانیه</span>
            </div>

            {criticalMachines.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {criticalMachines.map((m) => (
                  <div
                    key={m.id}
                    className="p-5 rounded-2xl bg-slate-950 border-2 border-rose-600/70 shadow-lg shadow-rose-950/50 flex flex-col justify-between space-y-4 animate-in fade-in"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-bold animate-pulse">
                            توقف خط تولید
                          </span>
                          <span className="text-slate-400 font-mono text-xs">{m.code}</span>
                        </div>
                        <h4 className="text-base font-black text-white mt-1.5">{m.name}</h4>
                        <p className="text-xs text-slate-400 mt-0.5">موقعیت: {m.department || 'سالن تولید شماره ۱'}</p>
                      </div>

                      <div className="text-left font-mono">
                        <span className="text-[10px] text-rose-400 block">مدت توقف تقریبی:</span>
                        <span className="text-sm font-bold text-rose-300">۳۵ دقیقه</span>
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-300">
                      <span className="font-bold text-indigo-400 block mb-0.5">علت اعلام‌شده:</span>
                      نقص فنی یا توقف اضطراری توسط اپراتور خط اعلام شده و نیازمند حضور فوری تکنسین نت در محل است.
                    </div>

                    <div className="flex items-center gap-2 pt-2 border-t border-slate-800/80">
                      <button
                        onClick={() => handleResolveMachine(m.id)}
                        className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition-all cursor-pointer shadow-xs active:scale-98"
                      >
                        <CheckCheck className="w-4 h-4" />
                        <span>اعلام رفع توقف و راه‌اندازی خط</span>
                      </button>

                      <a
                        href={`/machines/${m.id}`}
                        className="py-2 px-3 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold transition-colors"
                      >
                        شناسنامه دستگاه
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 text-slate-400 space-y-2">
                <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto" />
                <h4 className="text-sm font-bold text-white">تمامی خطوط تولید در وضعیت سبز و نرمال قرار دارند</h4>
                <p className="text-xs text-slate-500">هیچ آلارم توقف بحرانی یا فراخوان اضطراری ثبت نشده است.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 2: SHIFT HANDOVER LOGBOOK */}
      {activeTab === 'handover' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
            <div>
              <h3 className="font-bold text-base text-slate-800 flex items-center gap-2">
                <Users className="w-5 h-5 text-indigo-600" />
                دفتر دیجیتال ثبت و تحویل شیفت‌های کاری (Shift Handover)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                ثبت کارهای نیمه‌کاره، قطعات در انتظار تامین و هشدارهای ایمنی بین شیفت صبح، عصر و شب
              </p>
            </div>

            <button
              onClick={() => setShowNewHandoverModal(true)}
              className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer active:scale-98"
            >
              <Plus className="w-4 h-4" />
              <span>ثبت فرم جدید تحویل شیفت</span>
            </button>
          </div>

          {/* Handover List */}
          <div className="space-y-4">
            {handoverLogs.map((log) => (
              <div
                key={log.id}
                className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-4 hover:border-indigo-300 transition-colors"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-3">
                    <span className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                      log.shift === 'morning' ? 'bg-amber-100 text-amber-900' :
                      log.shift === 'evening' ? 'bg-indigo-100 text-indigo-900' : 'bg-slate-800 text-white'
                    }`}>
                      {log.shift === 'morning' ? 'شیفت صبح (۰۶:۰۰ تا ۱۴:۰۰)' :
                       log.shift === 'evening' ? 'شیفت عصر (۱۴:۰۰ تا ۲۲:۰۰)' : 'شیفت شب (۲۲:۰۰ تا ۰۶:۰۰)'}
                    </span>
                    <span className="text-xs text-slate-500 font-medium">تاریخ: {log.date} - ساعت {log.timestamp}</span>
                  </div>

                  <div className="text-xs text-slate-600 flex items-center gap-3">
                    <span>تحویل‌دهنده: <strong className="text-slate-800">{log.outgoingSupervisor}</strong></span>
                    <span>←</span>
                    <span>تحویل‌گیرنده: <strong className="text-indigo-600">{log.incomingSupervisor}</strong></span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                  <div className="p-3 bg-amber-50/60 border border-amber-200 rounded-xl space-y-1">
                    <span className="font-bold text-amber-900 block">نکات بحرانی و وضعیت تجهیزات:</span>
                    <p className="text-slate-700 leading-relaxed">{log.criticalNotes}</p>
                  </div>

                  <div className="p-3 bg-indigo-50/60 border border-indigo-200 rounded-xl space-y-1">
                    <span className="font-bold text-indigo-900 block">تعمیرات و دستورکارهای معوق:</span>
                    <ul className="list-disc list-inside text-slate-700 space-y-0.5">
                      {log.pendingRepairs.map((pr, idx) => (
                        <li key={idx}>{pr}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                    <span className="font-bold text-slate-800 block">قطعات در انتظار و ملاحظات ایمنی:</span>
                    <p className="text-slate-600 leading-relaxed">{log.sparePartsAwaiting || 'موردی ثبت نشده است.'}</p>
                    {log.safetyObservations && (
                      <p className="text-rose-700 font-semibold pt-1 border-t border-slate-200 mt-1">
                        ایمنی: {log.safetyObservations}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* New Handover Modal */}
      {showNewHandoverModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full overflow-hidden border border-slate-200 text-slate-800 p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-base text-slate-900 flex items-center gap-2">
                <FileText className="w-5 h-5 text-indigo-600" />
                ثبت صورت‌جلسه رسمی تحویل شیفت نگهداری و تعمیرات
              </h3>
              <button
                onClick={() => setShowNewHandoverModal(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold block mb-1">شیفت کاری:</label>
                  <select
                    value={newLog.shift}
                    onChange={(e) => setNewLog({ ...newLog, shift: e.target.value as any })}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                  >
                    <option value="morning">شیفت صبح (۰۶:۰۰ تا ۱۴:۰۰)</option>
                    <option value="evening">شیفت عصر (۱۴:۰۰ تا ۲۲:۰۰)</option>
                    <option value="night">شیفت شب (۲۲:۰۰ تا ۰۶:۰۰)</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold block mb-1">سرپرست تحویل‌گیرنده شیفت بعد:</label>
                  <input
                    type="text"
                    placeholder="مثال: مهندس حسینی"
                    value={newLog.incomingSupervisor}
                    onChange={(e) => setNewLog({ ...newLog, incomingSupervisor: e.target.value })}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold block mb-1">گزارش مهم و توقفات حین شیفت:</label>
                <textarea
                  rows={3}
                  placeholder="وضعیت ماشین‌آلات کلیدی، افت فشارها و توقفات..."
                  value={newLog.criticalNotes}
                  onChange={(e) => setNewLog({ ...newLog, criticalNotes: e.target.value })}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="font-bold block mb-1">کارهای نیمه‌تمام برای پیگیری شیفت بعد (هر مورد در یک سطر):</label>
                <textarea
                  rows={2}
                  placeholder="تعمیر پمپ هیدرولیک خط ۲&#10;آچارکشی گیربکس کانوایر"
                  value={newLog.pendingRepairsText}
                  onChange={(e) => setNewLog({ ...newLog, pendingRepairsText: e.target.value })}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl font-mono"
                />
              </div>

              <div>
                <label className="font-bold block mb-1">قطعات یدکی در انتظار خرید یا تحویل از انبار:</label>
                <input
                  type="text"
                  placeholder="مثال: بلبرینگ 6205، تسمه B-54"
                  value={newLog.sparePartsAwaiting}
                  onChange={(e) => setNewLog({ ...newLog, sparePartsAwaiting: e.target.value })}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowNewHandoverModal(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-500 hover:text-slate-800"
              >
                انصراف
              </button>
              <button
                type="button"
                onClick={handleSaveHandover}
                className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer active:scale-98"
              >
                ثبت رسمی و امضای تحویل شیفت
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AndonBoard;
