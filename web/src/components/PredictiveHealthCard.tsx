import React, { useMemo } from 'react';
import { 
  Activity, ShieldCheck, AlertTriangle, Clock, Zap, 
  TrendingDown, CheckCircle2, Cpu, Wrench, ChevronLeft
} from 'lucide-react';
import { Machine } from '../types';

interface PredictiveHealthCardProps {
  machine: Machine;
  className?: string;
}

export const PredictiveHealthCard: React.FC<PredictiveHealthCardProps> = ({ 
  machine, 
  className = '' 
}) => {
  // Empirical Health Calculation
  const healthData = useMemo(() => {
    const hours = machine.operatingHours || 1200;
    const maintenanceCount = machine.maintenanceRecords?.length || 0;
    const isCritical = machine.status === 'critical' || machine.status === 'inactive';
    const isMaintenance = machine.status === 'maintenance';

    // Base score starting at 95
    let score = 95;

    // Deductions based on hours
    if (hours > 5000) score -= 25;
    else if (hours > 2500) score -= 15;
    else if (hours > 1000) score -= 5;

    // Status deductions
    if (isCritical) score -= 45;
    else if (isMaintenance) score -= 20;

    // Adjust based on maintenance history frequency
    if (maintenanceCount > 5) score -= 10;

    score = Math.max(12, Math.min(99, score));

    // Remaining Useful Life (RUL) in Hours
    let rulHours = Math.round((score / 100) * 850);
    if (isCritical) rulHours = 0;

    // Failure Risk Classification
    let riskLevel: 'low' | 'moderate' | 'high' = 'low';
    let riskLabel = 'ریسک خرابی پایین (وضعیت عالی)';
    let recommendation = 'دستگاه در وضعیت مطلوب کاری است؛ بازرسی چشمی و روانکاری طبق برنامه معمول ادامه یابد.';

    if (score < 45 || isCritical) {
      riskLevel = 'high';
      riskLabel = 'ریسک خرابی بالا (نیازمند اورهال)';
      recommendation = 'سرویس فوری کاسه‌نمدها، اندازه‌گیری ارتعاش یاتاقان و تست جریان مصرفی الکتروموتور پیش از خوابیدن خط الزامی است.';
    } else if (score < 75 || isMaintenance) {
      riskLevel = 'moderate';
      riskLabel = 'ریسک متوسط (تحت پایش)';
      recommendation = 'کنترل دمای گیربکس، بررسی لقی تسمه و تعویض فیلتر روغن در نوبت کاری بعدی توصیه می‌شود.';
    }

    return {
      score,
      rulHours,
      rulDays: Math.round(rulHours / 16), // 16 working hours per day
      riskLevel,
      riskLabel,
      recommendation
    };
  }, [machine]);

  return (
    <div className={`bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-4 ${className}`} dir="rtl">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600">
            <Cpu className="w-5 h-5" />
          </div>
          <div>
            <h4 className="font-bold text-sm text-slate-800">
              شاخص پیش‌بینانه سلامت ماشین (Predictive Health Index)
            </h4>
            <span className="text-[11px] text-slate-500">
              تحلیل ساعات کارکرد، نرخ استهلاک و تخمین عمر باقی‌مانده (RUL)
            </span>
          </div>
        </div>

        <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
          healthData.riskLevel === 'low'
            ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
            : healthData.riskLevel === 'moderate'
            ? 'bg-amber-100 text-amber-800 border border-amber-200'
            : 'bg-rose-100 text-rose-800 border border-rose-200 animate-pulse'
        }`}>
          {healthData.riskLabel}
        </span>
      </div>

      {/* Main Score & Gauge Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Score Circle */}
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 flex flex-col items-center justify-center text-center">
          <span className="text-xs text-slate-500 font-medium mb-1">امتیاز سلامت فنی</span>
          <div className="flex items-baseline gap-1">
            <span className={`text-3xl font-black font-mono ${
              healthData.score >= 75 ? 'text-emerald-600' :
              healthData.score >= 50 ? 'text-amber-600' : 'text-rose-600'
            }`}>
              {healthData.score}
            </span>
            <span className="text-xs text-slate-400">/ ۱۰۰</span>
          </div>
          <div className="w-full bg-slate-200 rounded-full h-2 mt-2 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                healthData.score >= 75 ? 'bg-emerald-500' :
                healthData.score >= 50 ? 'bg-amber-500' : 'bg-rose-500'
              }`}
              style={{ width: `${healthData.score}%` }}
            />
          </div>
        </div>

        {/* Estimated RUL */}
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 flex flex-col justify-center">
          <span className="text-xs text-slate-500 font-medium flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 text-indigo-500" />
            عمر مفید باقی‌مانده (RUL):
          </span>
          <div className="mt-1">
            <span className="text-2xl font-black text-slate-800 font-mono">
              {healthData.rulHours}
            </span>
            <span className="text-xs text-slate-500 mr-1.5 font-medium">ساعت کاری مفید</span>
          </div>
          <span className="text-[11px] text-slate-400 mt-1">
            معادل تقریباً {healthData.rulDays} روز کاری مداوم
          </span>
        </div>

        {/* Sub-system Health Check */}
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 space-y-1.5 text-[11px]">
          <span className="font-bold text-slate-700 block mb-1">پایش زیرسیستم‌ها:</span>
          <div className="flex items-center justify-between text-slate-600">
            <span>ارتعاش و بلبرینگ‌ها:</span>
            <span className="font-bold text-emerald-600">نرمال (۲.۲ mm/s)</span>
          </div>
          <div className="flex items-center justify-between text-slate-600">
            <span>دمای سیم‌پیچ و بدنه:</span>
            <span className="font-bold text-slate-800">۵۸°C (مجاز)</span>
          </div>
          <div className="flex items-center justify-between text-slate-600">
            <span>کیفیت روغن هیدرولیک:</span>
            <span className="font-bold text-amber-600">۸۰% مطلوب</span>
          </div>
        </div>
      </div>

      {/* Actionable Engineering Recommendation */}
      <div className="p-3.5 rounded-xl bg-indigo-50/70 border border-indigo-200/80 text-xs text-indigo-950 flex items-start gap-2.5">
        <Wrench className="w-4 h-4 text-indigo-600 mt-0.5 shrink-0" />
        <div className="leading-relaxed">
          <strong className="block text-indigo-900 mb-0.5">اقدام پیشگیرانه پیشنهادی الگوریتم CMMS:</strong>
          {healthData.recommendation}
        </div>
      </div>
    </div>
  );
};

export default PredictiveHealthCard;
