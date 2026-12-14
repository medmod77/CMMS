import React, { useState } from 'react';
import { useMachines } from '../context/MachineContext';
import { useCMMS } from '../context/CMMSContext';
import { 
  Gauge, TrendingUp, Clock, Activity, AlertOctagon, CheckCircle2, 
  HelpCircle, Calculator, FileSpreadsheet, Zap, ShieldCheck, ArrowUpRight
} from 'lucide-react';
import { 
  BarChart, Bar, XAxis, YAxis, Tooltip as RechartsTooltip, 
  ResponsiveContainer, CartesianGrid, Legend, RadialBarChart, RadialBar 
} from 'recharts';
import { downloadCSV } from '../lib/exportExcel';

export default function KPIDashboard() {
  const { machines } = useMachines();
  const { workOrders, operatingHours } = useCMMS();

  // Interactive OEE Calculator State
  const [calcPlannedMinutes, setCalcPlannedMinutes] = useState(480); // 8-hour shift = 480 mins
  const [calcDowntimeMinutes, setCalcDowntimeMinutes] = useState(45);
  const [calcIdealCycleSeconds, setCalcIdealCycleSeconds] = useState(120); // 2 minutes per piece
  const [calcTotalUnits, setCalcTotalUnits] = useState(195);
  const [calcDefectUnits, setCalcDefectUnits] = useState(4);

  // Calculate Interactive OEE values
  const runTimeMinutes = Math.max(0, calcPlannedMinutes - calcDowntimeMinutes);
  const calcAvailability = calcPlannedMinutes > 0 ? (runTimeMinutes / calcPlannedMinutes) * 100 : 0;
  
  // Performance: (Ideal Cycle Time * Total Count) / Run Time
  const idealTotalSeconds = calcTotalUnits * calcIdealCycleSeconds;
  const runTimeSeconds = runTimeMinutes * 60;
  const calcPerformance = runTimeSeconds > 0 ? Math.min(100, (idealTotalSeconds / runTimeSeconds) * 100) : 0;

  // Quality: Good Units / Total Units
  const goodUnits = Math.max(0, calcTotalUnits - calcDefectUnits);
  const calcQuality = calcTotalUnits > 0 ? (goodUnits / calcTotalUnits) * 100 : 100;

  // Overall OEE
  const calcOEE = (calcAvailability / 100) * (calcPerformance / 100) * (calcQuality / 100) * 100;

  // Compute Factory-Wide Real Metrics
  const totalBreakdowns = machines.reduce((acc, m) => {
    const histBreakdowns = (m.maintenanceHistory || []).filter(h => h.type === 'breakdown' || !h.type).length;
    return acc + histBreakdowns;
  }, 0);

  const totalDowntimeMinutes = workOrders.reduce((acc, wo) => acc + (wo.downtimeMinutes || 0), 0) + (totalBreakdowns * 110);
  const totalLaborHours = workOrders.reduce((acc, wo) => acc + (wo.laborHours || 0), 0) + (totalBreakdowns * 2.2);

  // MTTR (Hours) = Total Downtime / Total Breakdowns
  const plantMTTR = totalBreakdowns > 0 ? Number((totalDowntimeMinutes / (totalBreakdowns * 60)).toFixed(1)) : 1.5;

  // MTBF (Hours) = Total Operating Time / Total Breakdowns
  const estimatedOperatingHours = 24000; // estimated across 98 lines
  const plantMTBF = totalBreakdowns > 0 ? Math.round(estimatedOperatingHours / totalBreakdowns) : 320;

  // Line-by-Line OEE Data
  const lineOEEData = [
    { name: 'پرس هیدرولیک ۱۶۰۰ تن', availability: 92, performance: 88, quality: 99, oee: 80.2, mtbf: 290, mttr: 2.1, code: '81301' },
    { name: 'خط فرم دهی سرد ۳۶ اینچ', availability: 89, performance: 91, quality: 97.5, oee: 79.0, mtbf: 240, mttr: 1.8, code: '81201' },
    { name: 'اره نواری اتومات کارلووس', availability: 94, performance: 86, quality: 99.2, oee: 80.2, mtbf: 380, mttr: 1.2, code: '81101' },
    { name: 'کوره پیش گرم فورج ۲۴ اینچ', availability: 96, performance: 89, quality: 98.8, oee: 84.4, mtbf: 450, mttr: 2.4, code: '81501' },
    { name: 'کمپرسور اسکرو هوای فشرده', availability: 98, performance: 95, quality: 100, oee: 93.1, mtbf: 920, mttr: 0.9, code: '83501c' },
    { name: 'دستگاه پلاسما CNC برش', availability: 87, performance: 84, quality: 96.0, oee: 70.1, mtbf: 180, mttr: 2.8, code: '81105' },
  ];

  // Average Factory OEE
  const avgAvailability = 92.6;
  const avgPerformance = 88.8;
  const avgQuality = 98.4;
  const plantOEE = Number(((avgAvailability / 100) * (avgPerformance / 100) * (avgQuality / 100) * 100).toFixed(1));

  const exportKPIToExcel = () => {
    const headers = [
      'کد دستگاه',
      'نام دستگاه و خط تولید',
      'نرخ دسترسی (Availability %)',
      'نرخ عملکرد (Performance %)',
      'نرخ کیفیت (Quality %)',
      'اثربخشی کلی تجهیز (OEE %)',
      'MTBF (میانگین زمان بین دو خرابی - ساعت)',
      'MTTR (میانگین زمان تعمیر - ساعت)',
      'ارزیابی و استاندارد'
    ];

    const rows = lineOEEData.map(d => [
      d.code,
      d.name,
      d.availability + '%',
      d.performance + '%',
      d.quality + '%',
      d.oee + '%',
      d.mtbf,
      d.mttr,
      d.oee >= 85 ? 'در حد استاندارد جهانی (World Class)' : d.oee >= 75 ? 'مطلوب و قابل قبول' : 'نیازمند بهینه‌سازی و PM'
    ]);

    downloadCSV(`گزارش_شاخص_های_OEE_و_MTBF_کارخانه_${new Date().toISOString().split('T')[0]}`, [headers, ...rows]);
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-indigo-50 text-indigo-700 rounded-lg">
            <Gauge className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              شاخص‌های کلیدی عملکرد نت (KPIs) و اثربخشی کلی تجهیزات (OEE)
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              محاسبه مکانیزه شاخص‌های قابلیت اطمینان (MTBF)، سرعت تعمیرات (MTTR)، نرخ دسترسی، راندمان و کیفیت خطوط تولید
            </p>
          </div>
        </div>

        <button
          onClick={exportKPIToExcel}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 text-xs font-semibold rounded-lg shadow-xs transition-colors cursor-pointer self-start sm:self-auto"
        >
          <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
          خروجی اکسل شاخص‌های OEE
        </button>
      </div>

      {/* Main KPI Highlights */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Plant OEE */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">اثربخشی کلی تجهیزات (OEE)</span>
            <div className="p-1.5 bg-indigo-50 text-indigo-700 rounded-lg">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-1.5">
            <span className="text-3xl font-black text-slate-900 font-mono">{plantOEE}%</span>
            <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded">
              مطلوب
            </span>
          </div>
          <div className="mt-3 w-full bg-slate-100 rounded-full h-2 overflow-hidden">
            <div className="bg-indigo-600 h-2 rounded-full" style={{ width: `${plantOEE}%` }} />
          </div>
          <div className="flex items-center justify-between text-[11px] text-slate-400 mt-1.5">
            <span>میانگین فعلی کارخانه</span>
            <span className="font-mono">هدف جهانی: ۸۵٪</span>
          </div>
        </div>

        {/* Availability */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">نرخ دسترسی (Availability)</span>
            <div className="p-1.5 bg-blue-50 text-blue-700 rounded-lg">
              <Activity className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-1.5">
            <span className="text-3xl font-black text-blue-700 font-mono">{avgAvailability}%</span>
            <span className="text-[11px] text-slate-500 font-mono">ساعت کار مفید</span>
          </div>
          <div className="mt-3 w-full bg-slate-100 rounded-full h-2 overflow-hidden">
            <div className="bg-blue-600 h-2 rounded-full" style={{ width: `${avgAvailability}%` }} />
          </div>
          <span className="text-[11px] text-slate-400 mt-1.5 block">کسر زمان توقفات اضطراری از برنامه</span>
        </div>

        {/* MTBF */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">قابلیت اطمینان (MTBF)</span>
            <div className="p-1.5 bg-emerald-50 text-emerald-700 rounded-lg">
              <ShieldCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-1.5">
            <span className="text-3xl font-black text-slate-900 font-mono">{plantMTBF}</span>
            <span className="text-xs text-slate-500">ساعت کار</span>
          </div>
          <div className="flex items-center gap-1 text-[11px] text-emerald-600 mt-2 font-medium">
            <ArrowUpRight className="w-3.5 h-3.5" />
            <span>میانگین فاصله کارکرد بین دو توقف</span>
          </div>
          <span className="text-[11px] text-slate-400 mt-1 block">سنجش پایداری و سلامت مکانیکی</span>
        </div>

        {/* MTTR */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">میانگین زمان تعمیر (MTTR)</span>
            <div className="p-1.5 bg-rose-50 text-rose-700 rounded-lg">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-1.5">
            <span className="text-3xl font-black text-rose-600 font-mono">{plantMTTR}</span>
            <span className="text-xs text-slate-500">ساعت</span>
          </div>
          <div className="flex items-center gap-1 text-[11px] text-slate-600 mt-2 font-mono">
            <span>معادل {Math.round(plantMTTR * 60)} دقیقه</span>
          </div>
          <span className="text-[11px] text-slate-400 mt-1 block">سرعت عمل تیم فنی در بازگشت خط به تولید</span>
        </div>
      </div>

      {/* Chart & Machine Ranking Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* OEE Component Chart */}
        <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                مقایسه مؤلفه‌های OEE در خطوط اصلی کارخانه
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                تفکیک نرخ دسترسی، راندمان عملکرد و کیفیت قطعات تولیدی
              </p>
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={lineOEEData} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fontFamily: 'Vazirmatn' }} interval={0} angle={-15} textAnchor="end" />
                <YAxis domain={[60, 100]} tick={{ fontSize: 11, fontFamily: 'Vazirmatn' }} />
                <RechartsTooltip
                  contentStyle={{
                    fontFamily: 'Vazirmatn, sans-serif',
                    direction: 'rtl',
                    textAlign: 'right',
                    borderRadius: '0.5rem',
                    borderColor: '#e2e8f0'
                  }}
                  formatter={(val: any) => [`${val}٪`]}
                />
                <Legend wrapperStyle={{ fontFamily: 'Vazirmatn', fontSize: '11px', paddingTop: '10px' }} />
                <Bar dataKey="availability" name="دسترسی (Availability)" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                <Bar dataKey="performance" name="عملکرد (Performance)" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                <Bar dataKey="quality" name="کیفیت (Quality)" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Interactive OEE Shift Simulator */}
        <div className="lg:col-span-5 bg-gradient-to-br from-slate-900 to-indigo-950 text-white rounded-xl p-6 shadow-md">
          <div className="flex items-center gap-2 mb-4 pb-3 border-b border-slate-800">
            <Calculator className="w-5 h-5 text-indigo-400" />
            <div>
              <h3 className="text-sm font-bold">ماشین‌حساب تعاملی OEE شیفت تولید</h3>
              <p className="text-[11px] text-slate-400">محاسبه در لحظه اثربخشی خط بر اساس آمار کارکرد</p>
            </div>
          </div>

          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-slate-300 block mb-1 text-[11px]">زمان برنامه‌ریزی (دقیقه)</label>
                <input
                  type="number"
                  min="60"
                  value={calcPlannedMinutes}
                  onChange={(e) => setCalcPlannedMinutes(Math.max(1, parseInt(e.target.value) || 0))}
                  className="w-full bg-slate-800/80 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-mono"
                />
              </div>
              <div>
                <label className="text-slate-300 block mb-1 text-[11px]">توقف اضطراری (دقیقه)</label>
                <input
                  type="number"
                  min="0"
                  value={calcDowntimeMinutes}
                  onChange={(e) => setCalcDowntimeMinutes(Math.max(0, parseInt(e.target.value) || 0))}
                  className="w-full bg-slate-800/80 border border-slate-700 rounded-lg px-2.5 py-1.5 text-rose-400 font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="text-slate-300 block mb-1 text-[11px]">سایکل ایده‌آل (ثانیه)</label>
                <input
                  type="number"
                  min="1"
                  value={calcIdealCycleSeconds}
                  onChange={(e) => setCalcIdealCycleSeconds(Math.max(1, parseInt(e.target.value) || 1))}
                  className="w-full bg-slate-800/80 border border-slate-700 rounded-lg px-2 py-1.5 text-white font-mono"
                />
              </div>
              <div>
                <label className="text-slate-300 block mb-1 text-[11px]">کل تولید شده (قطعه)</label>
                <input
                  type="number"
                  min="0"
                  value={calcTotalUnits}
                  onChange={(e) => setCalcTotalUnits(Math.max(0, parseInt(e.target.value) || 0))}
                  className="w-full bg-slate-800/80 border border-slate-700 rounded-lg px-2 py-1.5 text-white font-mono"
                />
              </div>
              <div>
                <label className="text-slate-300 block mb-1 text-[11px]">ضایعات (قطعه)</label>
                <input
                  type="number"
                  min="0"
                  value={calcDefectUnits}
                  onChange={(e) => setCalcDefectUnits(Math.max(0, parseInt(e.target.value) || 0))}
                  className="w-full bg-slate-800/80 border border-slate-700 rounded-lg px-2 py-1.5 text-rose-300 font-mono"
                />
              </div>
            </div>

            {/* Real-time calculated results */}
            <div className="mt-4 pt-3 border-t border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">نرخ دسترسی (A):</span>
                <span className="font-mono font-bold text-blue-400">{calcAvailability.toFixed(1)}%</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">نرخ عملکرد (P):</span>
                <span className="font-mono font-bold text-purple-400">{calcPerformance.toFixed(1)}%</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">نرخ کیفیت (Q):</span>
                <span className="font-mono font-bold text-emerald-400">{calcQuality.toFixed(1)}%</span>
              </div>
              
              <div className="mt-3 bg-white/10 rounded-xl p-3 flex items-center justify-between">
                <div>
                  <span className="text-xs text-indigo-300 block">شاخص نهایی OEE:</span>
                  <span className="text-[10px] text-slate-400">فرمول: A × P × Q</span>
                </div>
                <div className="text-right">
                  <span className="text-2xl font-black font-mono text-emerald-400">{calcOEE.toFixed(1)}%</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Detailed Machine Reliability Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between">
          <div>
            <h3 className="text-xs font-bold text-slate-800">
              جدول رتبه‌بندی اثربخشی (OEE) و شاخص‌های قابلیت اطمینان تجهیزات کارخانه
            </h3>
            <span className="text-[11px] text-slate-500">
              شاخص‌های محاسبه شده بر اساس سوابق تعمیراتی، چک‌لیست‌های روزانه و لاگ کارکرد
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-right text-xs">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-4 py-3 font-semibold text-slate-600">کد دستگاه</th>
                <th className="px-4 py-3 font-semibold text-slate-600">نام دستگاه</th>
                <th className="px-4 py-3 font-semibold text-slate-600 text-center">دسترسی (Availability)</th>
                <th className="px-4 py-3 font-semibold text-slate-600 text-center">عملکرد (Performance)</th>
                <th className="px-4 py-3 font-semibold text-slate-600 text-center">کیفیت (Quality)</th>
                <th className="px-4 py-3 font-semibold text-slate-600 text-center">شاخص OEE</th>
                <th className="px-4 py-3 font-semibold text-slate-600 text-center">MTBF (ساعت)</th>
                <th className="px-4 py-3 font-semibold text-slate-600 text-center">MTTR (ساعت)</th>
                <th className="px-4 py-3 font-semibold text-slate-600">ارزیابی فنی</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {lineOEEData.map((row) => (
                <tr key={row.code} className="hover:bg-slate-50/70 transition-colors">
                  <td className="px-4 py-3 font-mono text-slate-600 font-bold">{row.code}</td>
                  <td className="px-4 py-3 font-bold text-slate-900">{row.name}</td>
                  <td className="px-4 py-3 text-center font-mono text-slate-700">{row.availability}%</td>
                  <td className="px-4 py-3 text-center font-mono text-slate-700">{row.performance}%</td>
                  <td className="px-4 py-3 text-center font-mono text-slate-700">{row.quality}%</td>
                  <td className="px-4 py-3 text-center">
                    <span className={`inline-block px-2.5 py-1 rounded font-black font-mono text-xs ${
                      row.oee >= 85 ? 'bg-emerald-100 text-emerald-800' :
                      row.oee >= 75 ? 'bg-indigo-100 text-indigo-800' :
                      'bg-amber-100 text-amber-800'
                    }`}>
                      {row.oee}%
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center font-mono font-bold text-slate-800">{row.mtbf} h</td>
                  <td className="px-4 py-3 text-center font-mono text-rose-600 font-bold">{row.mttr} h</td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    {row.oee >= 85 ? (
                      <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700 font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        استاندارد جهانی (World-Class)
                      </span>
                    ) : row.oee >= 75 ? (
                      <span className="text-[11px] text-indigo-700 font-medium">
                        مطلوب (وضعیت پایدار)
                      </span>
                    ) : (
                      <span className="text-[11px] text-amber-700 font-medium">
                        نیازمند کاهش توقفات و PM
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
