import React, { useState } from 'react';
import { useCMMS } from '../context/CMMSContext';
import { useMachines } from '../context/MachineContext';
import { 
  Clock, AlertTriangle, CheckCircle2, Search, Plus, 
  FileSpreadsheet, Wrench, Edit3, X, History, ArrowUpRight
} from 'lucide-react';
import { downloadCSV } from '../lib/exportExcel';

export default function OperatingHours() {
  const { operatingHours, updateOperatingHours } = useCMMS();
  const { machines } = useMachines();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<'all' | 'due' | 'warning'>('all');

  // Modal State
  const [editingMachineId, setEditingMachineId] = useState<string | null>(null);
  const [newMeterValue, setNewMeterValue] = useState<number>(0);
  const [recorderName, setRecorderName] = useState<string>('');

  // Combine machines with operating hours logs
  const machineHourLogs = machines.map((m) => {
    const log = operatingHours.find((h) => h.machineId === m.id);
    // A machine with no reading yet starts at zero: the technician must enter
    // the real meter value, so the sheet never shows invented hour counts.
    const current = log?.currentHours ?? 0;
    const lastService = log?.lastServiceHours ?? 0;
    const interval = log?.serviceIntervalHours || 1000;
    const nextServiceAt = lastService + interval;
    const remainingHours = nextServiceAt - current;
    const progressPercent = Math.min(100, Math.max(0, ((current - lastService) / interval) * 100));

    return {
      machineId: m.id,
      machineCode: m.code,
      machineName: m.name,
      location: m.generalSpecs?.location || 'سالن تولید',
      currentHours: current,
      lastServiceHours: lastService,
      serviceIntervalHours: interval,
      nextServiceAt,
      remainingHours,
      progressPercent,
      hasReading: !!log,
      lastUpdated: log?.lastUpdated || '—',
      updatedBy: log?.updatedBy || 'ثبت‌نشده',
      monthlyAverage: log?.monthlyAverageHours || 0
    };
  });

  const filteredLogs = machineHourLogs.filter((item) => {
    const matchesSearch = 
      item.machineName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.machineCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.location.toLowerCase().includes(searchQuery.toLowerCase());

    const isOverdue = item.remainingHours <= 0;
    const isWarning = item.remainingHours > 0 && item.remainingHours <= 100;

    if (selectedStatusFilter === 'due') return matchesSearch && isOverdue;
    if (selectedStatusFilter === 'warning') return matchesSearch && (isWarning || isOverdue);
    return matchesSearch;
  });

  // KPIs
  const overdueCount = machineHourLogs.filter((i) => i.remainingHours <= 0).length;
  const warningCount = machineHourLogs.filter((i) => i.remainingHours > 0 && i.remainingHours <= 100).length;
  const totalMachines = machineHourLogs.length;

  const handleOpenModal = (log: typeof machineHourLogs[0]) => {
    setEditingMachineId(log.machineId);
    setNewMeterValue(log.currentHours);
    setRecorderName(log.updatedBy);
  };

  const handleSaveMeter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMachineId || newMeterValue < 0) return;

    updateOperatingHours(
      editingMachineId,
      newMeterValue,
      recorderName || 'اپراتور شیفت'
    );

    setEditingMachineId(null);
  };

  const exportHoursToExcel = () => {
    const headers = [
      'کد دستگاه',
      'نام دستگاه',
      'محل استقرار',
      'ساعت فعلی کنتور',
      'ساعت آخرین سرویس',
      'دوره سرویس ساعتی (فاصله PM)',
      'ساعت باقیمانده تا سرویس بعدی',
      'درصد مصرف دوره سرویس',
      'تاریخ آخرین قرائت',
      'قرائت‌کننده',
      'وضعیت هشدار'
    ];

    const rows = machineHourLogs.map((l) => [
      l.machineCode,
      l.machineName,
      l.location,
      l.currentHours,
      l.lastServiceHours,
      l.serviceIntervalHours,
      l.remainingHours,
      l.progressPercent.toFixed(1) + '%',
      l.lastUpdated,
      l.updatedBy,
      l.remainingHours <= 0 ? 'موعد گذشته (فوری)' : l.remainingHours <= 100 ? 'نزدیک به سرویس' : 'عادی'
    ]);

    downloadCSV(`گزارش_ساعات_کارکرد_و_کنتور_کارخانه_${new Date().toISOString().split('T')[0]}`, [headers, ...rows]);
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-indigo-50 text-indigo-700 rounded-lg">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              ثبت و پایش ساعات کارکرد واقعی تجهیزات (Hour-Meter Tracking)
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              مدیریت سرویس‌های پیشگیرانه بر اساس ساعت کار واقعی کنتور به جای زمان تقویمی (تعویض روغن، فیلتر، گریس‌کاری و اورهال)
            </p>
          </div>
        </div>

        <button
          onClick={exportHoursToExcel}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 text-xs font-semibold rounded-lg shadow-xs transition-colors cursor-pointer self-start sm:self-auto"
        >
          <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
          خروجی اکسل کارکرد
        </button>
      </div>

      {/* KPI Highlights */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>تعداد کل دستگاه‌های متصل به کنتور</span>
            <Clock className="w-5 h-5 text-indigo-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-1">
            <span className="text-2xl font-black text-slate-900 font-mono">{totalMachines}</span>
            <span className="text-xs text-slate-500">دستگاه فعال</span>
          </div>
          <span className="text-[11px] text-slate-400 mt-1 block">پایش منظم هفتگی و ماهانه</span>
        </div>

        <div 
          onClick={() => setSelectedStatusFilter(selectedStatusFilter === 'due' ? 'all' : 'due')}
          className={`bg-white rounded-xl border p-4 shadow-xs cursor-pointer transition-all ${
            overdueCount > 0 ? 'border-rose-300 bg-rose-50/20 hover:border-rose-400' : 'border-slate-200'
          }`}
        >
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>گذشته از موعد سرویس ساعتی</span>
            <AlertTriangle className={`w-5 h-5 ${overdueCount > 0 ? 'text-rose-600 animate-pulse' : 'text-slate-400'}`} />
          </div>
          <div className="mt-2 flex items-baseline gap-1">
            <span className={`text-2xl font-black font-mono ${overdueCount > 0 ? 'text-rose-600' : 'text-slate-900'}`}>
              {overdueCount}
            </span>
            <span className="text-xs text-slate-500">دستگاه اضطراری</span>
          </div>
          <span className="text-[11px] text-rose-500 mt-1 block">نیاز فوری به اعزام اکیپ PM</span>
        </div>

        <div 
          onClick={() => setSelectedStatusFilter(selectedStatusFilter === 'warning' ? 'all' : 'warning')}
          className={`bg-white rounded-xl border p-4 shadow-xs cursor-pointer transition-all ${
            warningCount > 0 ? 'border-amber-300 bg-amber-50/20 hover:border-amber-400' : 'border-slate-200'
          }`}
        >
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>نزدیک به موعد سرویس (کمتر از ۱۰۰ ساعت)</span>
            <Wrench className="w-5 h-5 text-amber-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-1">
            <span className="text-2xl font-black text-amber-600 font-mono">{warningCount}</span>
            <span className="text-xs text-slate-500">دستگاه در هشدار</span>
          </div>
          <span className="text-[11px] text-amber-600 mt-1 block">آماده‌سازی روغن و قطعات یدکی</span>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="جستجو در کد دستگاه، نام یا محل سالن..."
            className="w-full pl-3 pr-9 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 bg-slate-50/50"
          />
        </div>

        <div className="flex items-center gap-2">
          <select
            value={selectedStatusFilter}
            onChange={(e) => setSelectedStatusFilter(e.target.value as any)}
            className="px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-indigo-500 font-medium"
          >
            <option value="all">همه دستگاه‌ها</option>
            <option value="due">🔴 فقط گذشته از موعد سرویس</option>
            <option value="warning">🟡 در آستانه سرویس (&lt; ۱۰۰ ساعت)</option>
          </select>
        </div>
      </div>

      {/* Machine Hours Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-right text-xs">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-4 py-3 font-semibold text-slate-600">کد دستگاه</th>
                <th className="px-4 py-3 font-semibold text-slate-600">نام دستگاه و سالن</th>
                <th className="px-4 py-3 font-semibold text-slate-600 text-center">ساعت فعلی کنتور</th>
                <th className="px-4 py-3 font-semibold text-slate-600">ساعت آخرین سرویس</th>
                <th className="px-4 py-3 font-semibold text-slate-600">دوره سرویس PM</th>
                <th className="px-4 py-3 font-semibold text-slate-600 text-center">باقیمانده تا سرویس بعدی</th>
                <th className="px-4 py-3 font-semibold text-slate-600">میزان مصرف دوره</th>
                <th className="px-4 py-3 font-semibold text-slate-600">وضعیت</th>
                <th className="px-4 py-3 font-semibold text-slate-600 text-center">عملیات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {filteredLogs.map((item) => {
                const isOverdue = item.remainingHours <= 0;
                const isWarning = !isOverdue && item.remainingHours <= 100;

                return (
                  <tr key={item.machineId} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-4 py-3 whitespace-nowrap font-mono font-bold text-slate-700">
                      {item.machineCode}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="font-bold text-slate-900">{item.machineName}</div>
                      <div className="text-[10px] text-slate-400">{item.location}</div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-center">
                      {item.hasReading ? (
                        <span className="text-sm font-black font-mono bg-slate-100 text-slate-800 px-2 py-0.5 rounded">
                          {item.currentHours.toLocaleString()} h
                        </span>
                      ) : (
                        <span className="text-[11px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded">
                          قرائت‌نشده
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap font-mono text-slate-600">
                      {item.hasReading ? `${item.lastServiceHours.toLocaleString()} h` : '-'}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap font-mono text-slate-600">
                      هر {item.serviceIntervalHours != null ? item.serviceIntervalHours.toLocaleString() : '-'} ساعت
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-center font-mono">
                      {isOverdue ? (
                        <span className="font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
                          {Math.abs(item.remainingHours)} ساعت گذشته!
                        </span>
                      ) : (
                        <span className={`font-bold ${isWarning ? 'text-amber-700' : 'text-slate-800'}`}>
                          {item.remainingHours != null ? item.remainingHours.toLocaleString() : '-'} ساعت
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap min-w-[120px]">
                      <div className="flex items-center gap-2">
                        <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                          <div
                            className={`h-2 rounded-full transition-all duration-300 ${
                              isOverdue ? 'bg-rose-600' : isWarning ? 'bg-amber-500' : 'bg-emerald-500'
                            }`}
                            style={{ width: `${item.progressPercent}%` }}
                          />
                        </div>
                        <span className="text-[10px] font-mono text-slate-500">
                          {item.progressPercent.toFixed(0)}%
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {isOverdue ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded">
                          <AlertTriangle className="w-3 h-3 text-rose-600" />
                          رسیده به موعد
                        </span>
                      ) : isWarning ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded">
                          در آستانه سرویس
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          کارکرد عادی
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-center">
                      <button
                        onClick={() => handleOpenModal(item)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded font-semibold text-[11px] transition-colors cursor-pointer"
                      >
                        <Edit3 className="w-3 h-3" />
                        قرائت جدید
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Update Meter Modal */}
      {editingMachineId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-200">
            <div className="px-6 py-4 bg-indigo-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock className="w-5 h-5 text-indigo-300" />
                <h3 className="font-bold text-sm">ثبت قرائت جدید کنتور ساعت کارکرد</h3>
              </div>
              <button
                onClick={() => setEditingMachineId(null)}
                className="p-1 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveMeter} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  ساعت جدید ثبت شده روی کنتور دستگاه (Hours) *
                </label>
                <input
                  type="number"
                  min="0"
                  value={newMeterValue}
                  onChange={(e) => setNewMeterValue(Math.max(0, parseInt(e.target.value) || 0))}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  نام تکنسین یا اپراتور ثبت‌کننده
                </label>
                <input
                  type="text"
                  value={recorderName}
                  onChange={(e) => setRecorderName(e.target.value)}
                  placeholder="مثال: حسین علیپور (اپراتور شیفت)"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setEditingMachineId(null)}
                  className="px-4 py-2 border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 transition-colors"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg shadow-xs transition-colors"
                >
                  ذخیره و به‌روزرسانی موعد سرویس
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
