import React, { useState } from 'react';
import { useMachines } from '../context/MachineContext';
import { useCMMS } from '../context/CMMSContext';
import { useNetworkStatus } from '../hooks/useNetworkStatus';
import { useAuth } from '../context/AuthContext';
import { useSync } from '../context/SyncContext';
import { 
  Settings as SettingsIcon, Database, HardDrive, ShieldCheck, Download, 
  Upload, RefreshCw, Trash2, CheckCircle2, AlertTriangle, Factory, 
  Clock, DollarSign, Bell, User, Check
} from 'lucide-react';
import { mockMachines } from '../data/mockMachines';
import { getPlantName, setPlantName as persistPlantName } from '../data/plantInfo';

export default function Settings() {
  const { machines, replaceAllMachines, isSyncing } = useMachines();
  const { workOrders, spareParts, replaceAllWorkOrders, replaceAllSpareParts } = useCMMS();
  const { isOnline, markSynced } = useNetworkStatus();
  const { user } = useAuth();
  const { pending: pendingSyncCount, syncNow } = useSync();

  // Plant Configuration State
  const [plantName, setPlantName] = useState(getPlantName);
  const [shiftHours, setShiftHours] = useState('8');
  const [pmNoticeDays, setPmNoticeDays] = useState('14');
  const [minStockAlertThreshold, setMinStockAlertThreshold] = useState('5');
  const [notification, setNotification] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 4000);
  };

  const handleSavePlantConfig = (e: React.FormEvent) => {
    e.preventDefault();
    persistPlantName(plantName);
    localStorage.setItem('factory_cmms_shift_hours', shiftHours);
    localStorage.setItem('factory_cmms_pm_notice_days', pmNoticeDays);
    localStorage.setItem('factory_cmms_min_stock_alert', minStockAlertThreshold);
    showToast('تنظیمات کارخانه با موفقیت ذخیره گردید.');
  };

  // Export Full JSON Backup
  const handleExportFullBackup = () => {
    const backupData = {
      exportDate: new Date().toISOString(),
      plantName,
      machinesCount: machines.length,
      machines,
      workOrdersCount: workOrders.length,
      workOrders,
      sparePartsCount: spareParts.length,
      spareParts,
      version: '3.5.0'
    };

    const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `CMMS_Factory_Backup_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('فایل پشتیبان کامل JSON با موفقیت دریافت شد.');
  };

  // Import JSON Backup
  const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = JSON.parse(event.target?.result as string);
        if (data.machines && Array.isArray(data.machines)) {
          replaceAllMachines(data.machines);
        }
        if (data.workOrders && Array.isArray(data.workOrders)) {
          replaceAllWorkOrders(data.workOrders);
        }
        if (data.spareParts && Array.isArray(data.spareParts)) {
          replaceAllSpareParts(data.spareParts);
        }
        showToast('اطلاعات فایل پشتیبان با موفقیت بازیابی و بارگذاری گردید.');
      } catch (err) {
        alert('خطا در خواندن فایل پشتیبان. لطفاً از صحت فرمت JSON اطمینان حاصل فرمایید.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // Reset to Factory Default Mock Data (98 machines)
  const isManager = user?.role === 'manager';

  const handleResetToDefaults = () => {
    // Reconfiguring the plant catalogue is a manager-only action.
    if (!isManager) {
      showToast('این عملیات تنها برای مدیر سامانه مجاز است.');
      return;
    }
    if (window.confirm('آیا از بازنشانی داده‌های ماشین‌آلات به نسخه اولیه ۹۸ دستگاه کاتالوگ کارخانه اطمینان دارید؟ تمام تغییرات اعمال شده بازنویسی خواهد شد.')) {
      replaceAllMachines(mockMachines);
      showToast('بانک اطلاعاتی به ۹۸ دستگاه اولیه کارخانه بازنشانی گردید.');
    }
  };

  // Calculate Local Storage Approximate Size
  const getLocalStorageSize = () => {
    let total = 0;
    for (const key in localStorage) {
      if (localStorage.hasOwnProperty(key)) {
        total += (localStorage[key].length * 2); // 2 bytes per char
      }
    }
    return (total / 1024).toFixed(1) + ' KB';
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Toast Notification */}
      {notification && (
        <div className="fixed bottom-6 left-6 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-2xl flex items-center gap-3 border border-slate-700 animate-in fade-in slide-in-from-bottom duration-300">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0" />
          <span className="text-xs font-semibold">{notification}</span>
        </div>
      )}

      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
          <SettingsIcon className="w-6 h-6 text-indigo-600" />
          تنظیمات سامانه نگهداری و تعمیرات (CMMS Settings)
        </h2>
        <p className="text-xs text-slate-500 mt-1">
          مدیریت پارامترهای کارخانه، حافظه آفلاین کارگاهی، خروجی پشتیبان، و وضعیت اتصال پایگاه داده ابری
        </p>
      </div>

      {/* General Factory Configuration */}
      <div className="bg-white rounded-xl shadow-xs border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center gap-2">
          <Factory className="w-5 h-5 text-slate-500" />
          <h3 className="font-bold text-sm text-slate-800">پیکربندی عمومی کارخانه و خطوط تولید</h3>
        </div>

        <form onSubmit={handleSavePlantConfig} className="p-6 space-y-4 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">نام رسمی مجتمع / کارخانه</label>
              <input
                type="text"
                value={plantName}
                onChange={(e) => setPlantName(e.target.value)}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">طول استاندارد هر شیفت کاری (ساعت)</label>
              <input
                type="number"
                min="4"
                max="12"
                value={shiftHours}
                onChange={(e) => setShiftHours(e.target.value)}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">مهلت پیش‌آگاهی سررسید PM (روز قبل از موعد)</label>
              <input
                type="number"
                min="1"
                max="60"
                value={pmNoticeDays}
                onChange={(e) => setPmNoticeDays(e.target.value)}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">آستانه هشدار موجودی بحرانی انبار (عدد قطعه)</label>
              <input
                type="number"
                min="1"
                value={minStockAlertThreshold}
                onChange={(e) => setMinStockAlertThreshold(e.target.value)}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div className="flex justify-end pt-2 border-t border-slate-200">
            <button
              type="submit"
              className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold shadow-xs transition-colors cursor-pointer flex items-center gap-1.5"
            >
              <Check className="w-4 h-4" />
              ذخیره تغییرات پیکربندی
            </button>
          </div>
        </form>
      </div>

      {/* Offline Storage & Cloud Database Status */}
      <div className="bg-white rounded-xl shadow-xs border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <HardDrive className="w-5 h-5 text-slate-500" />
            <h3 className="font-bold text-sm text-slate-800">وضعیت حافظه محلی و کش آفلاین (PWA & Service Worker)</h3>
          </div>
          <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
            سیستم پایدار آفلاین فعال است
          </span>
        </div>

        <div className="p-6 space-y-4 text-xs">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
              <span className="text-slate-500 block mb-1">ماشین‌آلات کش شده:</span>
              <span className="font-bold text-slate-900 text-base font-mono">{machines.length} دستگاه</span>
            </div>
            <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
              <span className="text-slate-500 block mb-1">دستور کارهای ثبت شده:</span>
              <span className="font-bold text-slate-900 text-base font-mono">{workOrders.length} مورد</span>
            </div>
            <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
              <span className="text-slate-500 block mb-1">اقلام انبار قطعات:</span>
              <span className="font-bold text-slate-900 text-base font-mono">{spareParts.length} قلم</span>
            </div>
            <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
              <span className="text-slate-500 block mb-1">حجم تقریبی کش محلی:</span>
              <span className="font-bold text-slate-900 text-base font-mono">{getLocalStorageSize()}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-200">
            <div className="flex items-center gap-2 text-slate-600">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>تغییرات در صف ارسال به سرور: <strong>{pendingSyncCount} مورد</strong></span>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => syncNow()}
                disabled={isSyncing}
                className="px-4 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-lg font-semibold transition-colors cursor-pointer flex items-center gap-1.5"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                همگام‌سازی فوری صف با سرور
              </button>
              <button
                onClick={handleResetToDefaults}
                disabled={!isManager}
                className="px-4 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg font-semibold transition-colors cursor-pointer flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed"
                title={isManager
                  ? 'بازنشانی اطلاعات به ۹۸ ماشین کاتالوگ اصلی'
                  : 'تنها مدیر سامانه می‌تواند داده‌های کارخانه را بازنشانی کند'}
              >
                <Trash2 className="w-3.5 h-3.5" />
                بازنشانی دیتای اولیه کارخانه
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Backup & Restore Section */}
      <div className="bg-white rounded-xl shadow-xs border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center gap-2">
          <Database className="w-5 h-5 text-slate-500" />
          <h3 className="font-bold text-sm text-slate-800">پشتیبان‌گیری و بازیابی داده‌ها (Backup & Restore)</h3>
        </div>

        <div className="p-6 space-y-4 text-xs">
          <p className="text-slate-600 leading-relaxed">
            جهت حفظ امنیت اطلاعات خطوط تولید، سوابق تعمیراتی و موجودی انبار، می‌توانید در هر زمان یک فایل پشتیبان جامع با فرمت استاندارد JSON استخراج کنید و در صورت نیاز آن را روی سیستم یا دستگاه دیگری بازیابی نمایید.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              onClick={handleExportFullBackup}
              className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold shadow-xs transition-colors flex items-center gap-2 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              دریافت فایل کامل پشتیبان (Backup JSON)
            </button>

            <label className="px-4 py-2.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-lg font-semibold shadow-xs transition-colors flex items-center gap-2 cursor-pointer">
              <Upload className="w-4 h-4 text-indigo-600" />
              <span>بازیابی از فایل پشتیبان JSON</span>
              <input
                type="file"
                accept=".json"
                onChange={handleImportBackup}
                className="hidden"
              />
            </label>
          </div>
        </div>
      </div>

      {/* User & System Info */}
      <div className="bg-white rounded-xl shadow-xs border border-slate-200 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-slate-600">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 font-bold">
            <User className="w-5 h-5" />
          </div>
          <div>
            <div className="font-bold text-slate-900">{user?.displayName || 'کارشناس نت کارخانه'}</div>
            <div className="text-slate-400 font-mono text-[11px]">
              {user?.username} • {user?.role === 'manager' ? 'مدیر' : 'تکنسین'}
            </div>
          </div>
        </div>

        <div className="text-left sm:text-right space-y-0.5">
          <div>سامانه نگهداری و تعمیرات پیشگیرانه (CMMS Industrial)</div>
          <div className="text-slate-400 font-mono text-[11px]">Version: 3.5.0 • PWA Offline Ready</div>
        </div>
      </div>
    </div>
  );
}
