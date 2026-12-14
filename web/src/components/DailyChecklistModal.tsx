import React, { useState } from 'react';
import { X, CheckCircle2, AlertTriangle, XCircle, Clock, Save, ShieldCheck } from 'lucide-react';
import { DailyChecklistRecord } from '../types';

interface DailyChecklistModalProps {
  machineName: string;
  machineCode: string;
  onSave: (record: DailyChecklistRecord) => Promise<void>;
  onClose: () => void;
}

export const DailyChecklistModal: React.FC<DailyChecklistModalProps> = ({
  machineName,
  machineCode,
  onSave,
  onClose
}) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState<Omit<DailyChecklistRecord, 'id' | 'createdAt'>>({
    date: new Date().toISOString().split('T')[0],
    shift: 'morning',
    operatorName: '',
    runningHours: undefined,
    lubricationOk: true,
    noiseVibrationOk: true,
    leakageOk: true,
    electricalSafetyOk: true,
    cleanlinessOk: true,
    overallStatus: 'normal',
    notes: ''
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.operatorName.trim()) {
      alert('لطفاً نام اپراتور یا بازرس شیفت را وارد کنید.');
      return;
    }

    setIsSubmitting(true);
    try {
      const record: DailyChecklistRecord = {
        ...formData,
        id: crypto.randomUUID(),
        createdAt: new Date().toISOString()
      };
      await onSave(record);
      onClose();
    } catch (err) {
      alert('خطا در ثبت چک‌لیست روزانه.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-xl w-full overflow-hidden border border-slate-100 animate-in fade-in zoom-in duration-200">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-slate-900 to-indigo-950 text-white">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-emerald-400" />
            <div>
              <h3 className="text-base font-bold">چک‌لیست بازرسی روزانه اپراتوری</h3>
              <p className="text-xs text-slate-300 mt-0.5">
                {machineName} <span className="font-mono text-indigo-300">({machineCode})</span>
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* General Metadata */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">تاریخ بازرسی</label>
              <input
                type="date"
                value={formData.date}
                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                className="w-full text-xs rounded-lg border border-slate-300 bg-white p-2"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">شیفت کاری</label>
              <select
                value={formData.shift}
                onChange={(e) => setFormData({ ...formData, shift: e.target.value as any })}
                className="w-full text-xs rounded-lg border border-slate-300 bg-white p-2"
              >
                <option value="morning">شیفت ۱ (صبح)</option>
                <option value="evening">شیفت ۲ (عصر)</option>
                <option value="night">شیفت ۳ (شب)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">نام اپراتور / بازرس</label>
              <input
                type="text"
                value={formData.operatorName}
                onChange={(e) => setFormData({ ...formData, operatorName: e.target.value })}
                placeholder="نام و نام خانوادگی"
                className="w-full text-xs rounded-lg border border-slate-300 bg-white p-2"
                required
              />
            </div>
            <div className="sm:col-span-3">
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                ساعت کارکرد کنتور دستگاه (Running Hours) - اختیاری
              </label>
              <input
                type="number"
                min="0"
                step="1"
                value={formData.runningHours ?? ''}
                onChange={(e) => setFormData({ ...formData, runningHours: e.target.value ? Number(e.target.value) : undefined })}
                placeholder="مثلاً: 12450 ساعت"
                className="w-full text-xs rounded-lg border border-slate-300 bg-white p-2"
              />
            </div>
          </div>

          {/* Checklist Items */}
          <div className="space-y-2.5">
            <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wide">
              موارد بازرسی اولیه (کنترل قبل و حین شیفت)
            </h4>

            {/* 1. Lubrication */}
            <div className="flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 transition-colors">
              <div>
                <span className="text-xs font-bold text-slate-800 block">سطح روغن، گیج‌ها و سیستم روانکاری</span>
                <span className="text-[11px] text-slate-500">کنترل سطح واسکازین، روغن هیدرولیک و گریس‌خورها</span>
              </div>
              <button
                type="button"
                onClick={() => setFormData({ ...formData, lubricationOk: !formData.lubricationOk })}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                  formData.lubricationOk
                    ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                    : 'bg-rose-100 text-rose-800 hover:bg-rose-200'
                }`}
              >
                {formData.lubricationOk ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                {formData.lubricationOk ? 'تأیید و نرمال' : 'دارای نقص / کمبود'}
              </button>
            </div>

            {/* 2. Noise & Vibration */}
            <div className="flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 transition-colors">
              <div>
                <span className="text-xs font-bold text-slate-800 block">صدا و لرزش غیرعادی</span>
                <span className="text-[11px] text-slate-500">عدم وجود زوزه بلبرینگ، کوبش گیربکس یا لرزش غیرعادی بدنه</span>
              </div>
              <button
                type="button"
                onClick={() => setFormData({ ...formData, noiseVibrationOk: !formData.noiseVibrationOk })}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                  formData.noiseVibrationOk
                    ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                    : 'bg-rose-100 text-rose-800 hover:bg-rose-200'
                }`}
              >
                {formData.noiseVibrationOk ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                {formData.noiseVibrationOk ? 'عادی و آرام' : 'صدا / لرزش نامتعارف'}
              </button>
            </div>

            {/* 3. Leakage */}
            <div className="flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 transition-colors">
              <div>
                <span className="text-xs font-bold text-slate-800 block">نشتی روغن، هیدرولیک، آب یا باد</span>
                <span className="text-[11px] text-slate-500">شیلنگ‌ها، اتصالات پنوماتیک، پمپ و بدنه سیلندرها</span>
              </div>
              <button
                type="button"
                onClick={() => setFormData({ ...formData, leakageOk: !formData.leakageOk })}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                  formData.leakageOk
                    ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                    : 'bg-rose-100 text-rose-800 hover:bg-rose-200'
                }`}
              >
                {formData.leakageOk ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                {formData.leakageOk ? 'بدون نشتی' : 'دارای نشتی'}
              </button>
            </div>

            {/* 4. Electrical Safety */}
            <div className="flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 transition-colors">
              <div>
                <span className="text-xs font-bold text-slate-800 block">سنسورها، کلیدهای حفاظتی و ترمز اضطراری (Emergency)</span>
                <span className="text-[11px] text-slate-500">تست شستی‌های قارچی، میکروسوئیچ‌های حفاظتی درب‌ها</span>
              </div>
              <button
                type="button"
                onClick={() => setFormData({ ...formData, electricalSafetyOk: !formData.electricalSafetyOk })}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                  formData.electricalSafetyOk
                    ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                    : 'bg-rose-100 text-rose-800 hover:bg-rose-200'
                }`}
              >
                {formData.electricalSafetyOk ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                {formData.electricalSafetyOk ? 'سالم و فعال' : 'دارای ایراد'}
              </button>
            </div>

            {/* 5. Cleanliness */}
            <div className="flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 transition-colors">
              <div>
                <span className="text-xs font-bold text-slate-800 block">نظافت عمومی و تهویه موتورها</span>
                <span className="text-[11px] text-slate-500">عدم انسداد پروانه فن موتور، پاکیزگی راه‌گاه‌ها و براده‌ها</span>
              </div>
              <button
                type="button"
                onClick={() => setFormData({ ...formData, cleanlinessOk: !formData.cleanlinessOk })}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                  formData.cleanlinessOk
                    ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                    : 'bg-rose-100 text-rose-800 hover:bg-rose-200'
                }`}
              >
                {formData.cleanlinessOk ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                {formData.cleanlinessOk ? 'تمیز و مرتب' : 'نیاز به نظافت'}
              </button>
            </div>
          </div>

          {/* Overall Machine Health Verdict */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              وضعیت نهایی دستگاه در پایان بازرسی
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setFormData({ ...formData, overallStatus: 'normal' })}
                className={`py-2 px-2 text-center rounded-lg border text-xs font-bold transition-all ${
                  formData.overallStatus === 'normal'
                    ? 'bg-emerald-50 border-emerald-500 text-emerald-700 shadow-sm ring-2 ring-emerald-500/20'
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                عادی و آماده کار
              </button>
              <button
                type="button"
                onClick={() => setFormData({ ...formData, overallStatus: 'needs_attention' })}
                className={`py-2 px-2 text-center rounded-lg border text-xs font-bold transition-all ${
                  formData.overallStatus === 'needs_attention'
                    ? 'bg-amber-50 border-amber-500 text-amber-700 shadow-sm ring-2 ring-amber-500/20'
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                نیازمند بررسی نت
              </button>
              <button
                type="button"
                onClick={() => setFormData({ ...formData, overallStatus: 'critical' })}
                className={`py-2 px-2 text-center rounded-lg border text-xs font-bold transition-all ${
                  formData.overallStatus === 'critical'
                    ? 'bg-rose-50 border-rose-500 text-rose-700 shadow-sm ring-2 ring-rose-500/20'
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                توقف اضطراری
              </button>
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              شرح عیوب یا توضیحات اپراتور (اختیاری)
            </label>
            <textarea
              rows={2}
              value={formData.notes || ''}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              placeholder="در صورت وجود هرگونه لرزش، بو، نشتی یا نقص، جزئیات آن را اینجا یادداشت کنید..."
              className="w-full text-xs rounded-lg border border-slate-300 p-2.5"
            />
          </div>

          {/* Footer */}
          <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
            >
              انصراف
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex items-center gap-1.5 px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold shadow transition-colors"
            >
              <Save className="w-4 h-4" />
              {isSubmitting ? 'در حال ثبت...' : 'ثبت قطعی چک‌لیست'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
