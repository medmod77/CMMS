import React, { useState } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { 
  LayoutDashboard, Factory, Settings, Bell, Plus, LogOut, FileDown, 
  BookOpen, Briefcase, Boxes, ClipboardList, Gauge, Clock, 
  HelpCircle, FileSpreadsheet, AlertTriangle, Wifi, WifiOff,
  Cloud, CloudOff, RefreshCw, HardDrive, Database, CheckCircle2,
  X, ShieldCheck, ScanLine, Camera, Compass, AlertOctagon, Mic, Tag, Users
} from "lucide-react";
import { cn } from "../lib/utils";
import { useAuth } from "../context/AuthContext";
import { useCMMS } from "../context/CMMSContext";
import { useMachines } from "../context/MachineContext";
import { useNetworkStatus } from "../hooks/useNetworkStatus";
import { downloadWordDocument } from "../lib/exportDocx";
import { exportMachinesToExcel } from "../lib/exportExcel";
import { MachineQRScannerModal } from "./MachineQRScannerModal";
import { SyncStatusIndicator } from "./SyncStatusIndicator";
import { VoiceWorkOrderRecorder } from "./VoiceWorkOrderRecorder";

interface LayoutProps {
  children?: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { logOut, user } = useAuth();
  const { criticalStockCount, pendingWorkOrdersCount } = useCMMS();
  const { machines, pendingSyncCount, isSyncing, syncOfflineQueue } = useMachines();
  const { isOnline, lastSyncTime, markSynced } = useNetworkStatus();

  const [showSyncModal, setShowSyncModal] = useState(false);
  const [showQRScanner, setShowQRScanner] = useState(false);
  const [showVoiceRecorder, setShowVoiceRecorder] = useState(false);
  const [isCheckingConnection, setIsCheckingConnection] = useState(false);
  const [connectionCheckMsg, setConnectionCheckMsg] = useState<string | null>(null);

  const criticalCount = machines.filter(m => m.status === 'critical' || m.status === 'inactive').length;

  const navigation = [
    { name: "داشبورد", href: "/", icon: LayoutDashboard },
    { name: "نقشه سالن‌های تولید", href: "/factory-map", icon: Compass },
    { 
      name: "تابلوی آندون و شیفت", 
      href: "/andon", 
      icon: AlertOctagon,
      badge: criticalCount > 0 ? criticalCount : undefined,
      badgeColor: 'bg-rose-500 text-white animate-pulse'
    },
    { name: "لیست ماشین‌آلات", href: "/machines", icon: Factory },
    { 
      name: "انبار قطعات یدکی", 
      href: "/inventory", 
      icon: Boxes, 
      badge: criticalStockCount > 0 ? criticalStockCount : undefined,
      badgeColor: 'bg-rose-500 text-white'
    },
    { 
      name: "دستور کارهای نت", 
      href: "/work-orders", 
      icon: ClipboardList, 
      badge: pendingWorkOrdersCount > 0 ? pendingWorkOrdersCount : undefined,
      badgeColor: 'bg-amber-500 text-white'
    },
    { name: "چاپ پلاک و تگ QR", href: "/asset-tags", icon: Tag },
    { name: "شاخص‌های OEE و نت", href: "/kpi", icon: Gauge },
    { name: "ساعات کارکرد (کنتور)", href: "/operating-hours", icon: Clock },
    { name: "عیب‌یابی ریشه‌ای و تجارب", href: "/knowledge-base", icon: HelpCircle },
    { name: "راهنمای نرم‌افزار", href: "/manual", icon: BookOpen },
    { name: "تنظیمات", href: "/settings", icon: Settings },
    // User administration is a manager-only capability.
    ...(user?.role === 'manager'
      ? [{ name: "مدیریت کاربران", href: "/users", icon: Users }]
      : []),
  ];

  // Manual connection ping test
  const handleCheckConnection = async () => {
    setIsCheckingConnection(true);
    setConnectionCheckMsg(null);
    try {
      // Test HTTP ping to verify real internet connectivity
      await fetch(`/manifest.json?t=${Date.now()}`, { method: 'HEAD', cache: 'no-store' });
      if (pendingSyncCount > 0) {
        await syncOfflineQueue();
      }
      markSynced();
      setConnectionCheckMsg("ارتباط با موفقیت برقرار شد و اطلاعات همگام گردید.");
    } catch {
      setConnectionCheckMsg("ارتباط با شبکه یا سرور هنوز برقرار نشده است. نرم‌افزار همچنان در حالت آفلاین امن کار می‌کند.");
    } finally {
      setIsCheckingConnection(false);
      setTimeout(() => setConnectionCheckMsg(null), 5000);
    }
  };

  return (
    <div className="flex h-screen bg-slate-50 text-slate-900 font-sans" dir="rtl">
      {/* Sidebar */}
      <div className="w-64 bg-white border-l border-slate-200 flex flex-col shrink-0">
        <div className="h-16 flex items-center px-5 border-b border-slate-200 justify-between">
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-indigo-600 text-white rounded-lg shadow-xs">
              <Factory className="w-5 h-5" />
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-bold text-slate-900 tracking-tight">سامانه جامع نت PM</span>
              <span className="text-[10px] text-slate-500 font-mono">نسخه صنعتی پیشرفته</span>
            </div>
          </div>
        </div>

        {/* Quick QR Camera Scanner Launch */}
        <div className="px-3 pt-3 pb-1">
          <button
            onClick={() => setShowQRScanner(true)}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-3 bg-gradient-to-r from-indigo-600 via-indigo-700 to-violet-700 hover:from-indigo-700 hover:to-violet-800 text-white rounded-xl text-xs font-bold shadow-sm transition-all cursor-pointer group"
            title="اسکن مستقیم پلاک یا کد QR دستگاه با دوربین"
          >
            <ScanLine className="w-4 h-4 group-hover:scale-110 transition-transform" />
            <span>اسکن QR تگ دستگاه</span>
          </button>
        </div>

        <nav className="flex-1 px-3 py-3 space-y-1 overflow-y-auto">
          {navigation.map((item) => {
            const isActive = location.pathname === item.href || (location.pathname.startsWith('/machines/edit') && item.href === '/machines/new');
            return (
              <Link
                key={item.name}
                to={item.href}
                className={cn(
                  "flex items-center justify-between px-3 py-2 text-xs font-semibold rounded-lg transition-colors",
                  isActive
                    ? "bg-indigo-50 text-indigo-700 font-bold"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                )}
              >
                <div className="flex items-center">
                  <item.icon
                    className={cn(
                      "ml-2.5 flex-shrink-0 h-4 w-4",
                      isActive ? "text-indigo-600" : "text-slate-400"
                    )}
                    aria-hidden="true"
                  />
                  <span>{item.name}</span>
                </div>
                {item.badge !== undefined && (
                  <span className={cn(
                    "px-1.5 py-0.2 text-[10px] font-mono font-bold rounded-full",
                    item.badgeColor
                  )}>
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Quick System Summary in Sidebar Footer */}
        <div className="p-3 border-t border-slate-200 bg-slate-50/70 text-[11px] text-slate-500 space-y-1.5">
          <div className="flex items-center justify-between">
            <span>ماشین‌آلات فعال:</span>
            <span className="font-mono font-bold text-slate-700">{machines.length} دستگاه</span>
          </div>

          <div className="flex items-center justify-between">
            <span>وضعیت اتصال:</span>
            {isOnline ? (
              <span className="text-emerald-700 font-semibold flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                برخط (سرور کارخانه)
              </span>
            ) : (
              <span className="text-amber-700 font-bold flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-ping"></span>
                آفلاین (کارگاهی)
              </span>
            )}
          </div>

          <div className="flex items-center justify-between pt-1 border-t border-slate-200/60 text-[10px]">
            <span>پایگاه داده:</span>
            <span className="font-mono text-slate-600 truncate max-w-[110px]" title="ai-studio-cmmsfactorymaint">
              سرور داخلی کارخانه
            </span>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top Header */}
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6 shrink-0 z-10">
          <div className="flex items-center gap-3">
            <h1 className="text-base font-bold text-slate-800">
              {navigation.find((n) => n.href === location.pathname)?.name || "سامانه نگهداری و تعمیرات کارخانه"}
            </h1>

            {/* Dedicated Sync Status Indicator in Navigation Bar */}
            <SyncStatusIndicator onOpenModal={() => setShowSyncModal(true)} />
          </div>

          <div className="flex items-center space-x-2.5 space-x-reverse">
            {/* Hands-Free Voice Work Order Button */}
            <button
              onClick={() => setShowVoiceRecorder(true)}
              className="inline-flex items-center px-3 py-1.5 bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 text-xs font-bold rounded-lg shadow-xs transition-colors cursor-pointer group"
              title="ثبت صوتی گزارش خرابی و دستورکار بدون نیاز به تایپ (Hands-Free)"
            >
              <Mic className="ml-1.5 h-3.5 w-3.5 text-rose-600 group-hover:scale-110 transition-transform" />
              <span>ثبت صوتی خرابی</span>
            </button>

            {/* Quick QR Scanner Button */}
            <button
              onClick={() => setShowQRScanner(true)}
              className="inline-flex items-center px-3 py-1.5 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white text-xs font-bold rounded-lg shadow-xs transition-all cursor-pointer group"
              title="اسکن دوربین برای خواندن کد QR یا پلاک دستگاه و باز کردن مستقیم شناسنامه"
            >
              <ScanLine className="ml-1.5 h-3.5 w-3.5 group-hover:scale-110 transition-transform" />
              <span>اسکن QR دستگاه</span>
            </button>

            {/* Master Excel Export */}
            <button
              onClick={() => exportMachinesToExcel(machines)}
              className="inline-flex items-center px-3 py-1.5 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 text-xs font-semibold rounded-lg shadow-xs transition-colors cursor-pointer"
              title="خروجی فایل اکسل کامل شناسنامه و مشخصات فنی ماشین‌آلات"
            >
              <FileSpreadsheet className="ml-1.5 h-3.5 w-3.5 text-emerald-600" />
              اکسل ماشین‌آلات
            </button>

            {/* Word Manual Download */}
            <button
              onClick={downloadWordDocument}
              className="inline-flex items-center px-3 py-1.5 bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 text-xs font-semibold rounded-lg shadow-xs transition-colors cursor-pointer"
              title="دانلود راهنمای کامل کاربری و نصب در قالب فایل ورد (Word)"
            >
              <FileDown className="ml-1.5 h-3.5 w-3.5 text-blue-600" />
              راهنمای Docx
            </button>

            {/* Add Machine Button */}
            <button 
              onClick={() => navigate('/machines/new')}
              className="inline-flex items-center px-3 py-1.5 bg-indigo-600 text-white text-xs font-semibold rounded-lg hover:bg-indigo-700 shadow-xs transition-colors cursor-pointer"
            >
              <Plus className="ml-1 h-3.5 w-3.5" />
              دستگاه جدید
            </button>

            {/* Alert Indicator */}
            <div className="relative p-1.5 text-slate-400 hover:text-slate-600 transition-colors">
              {(criticalStockCount > 0 || pendingWorkOrdersCount > 0) && (
                <span className="absolute top-1 right-1 block h-2 w-2 rounded-full bg-rose-500 ring-2 ring-white animate-pulse" />
              )}
              <Bell className="h-5 w-5" />
            </div>

            {/* User Profile & Logout */}
            <div className="flex items-center gap-1.5 pl-1 pr-2 py-1 bg-slate-100/80 rounded-xl border border-slate-200/80">
              <div className="w-6 h-6 rounded-full bg-indigo-600 text-white flex items-center justify-center text-[10px] font-bold">
                {user?.displayName ? user.displayName.slice(0, 1) : 'کاربر'}
              </div>
              <div className="hidden lg:block text-right">
                <div className="text-[11px] font-bold text-slate-800 leading-tight max-w-[120px] truncate" title={user?.displayName || 'کاربر سیستم'}>
                  {user?.displayName || 'کاربر سیستم'}
                </div>
                <div className="text-[9px] text-slate-500 leading-tight">
                  {user?.role === 'manager' ? 'مدیر نت' : 'تکنسین فنی'}
                </div>
              </div>
              <button 
                onClick={logOut} 
                className="flex items-center text-[11px] font-bold text-rose-600 hover:text-rose-800 hover:bg-rose-50 px-2 py-1 rounded-lg transition-colors cursor-pointer mr-1"
                title="خروج از حساب و بازگشت به صفحه ورود"
              >
                <LogOut className="w-3.5 h-3.5 ml-1" />
                <span>خروج</span>
              </button>
            </div>
          </div>
        </header>

        {/* GLOBAL PERSISTENT OFFLINE RIBBON (Visible immediately across ALL pages when offline) */}
        {!isOnline && (
          <div className="bg-gradient-to-r from-amber-600 via-amber-700 to-amber-800 text-white px-6 py-2 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs border-b border-amber-900 shrink-0 animate-in slide-in-from-top duration-300">
            <div className="flex items-center gap-2.5">
              <div className="p-1 bg-white/20 rounded-md">
                <WifiOff className="w-4 h-4 text-amber-100 animate-pulse" />
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
                <span className="font-bold">وضعیت: آفلاین (حالت کارگاهی)</span>
                <span className="text-amber-100 text-[11px]">
                  ارتباط شبکه قطع است. ثبت و ویرایش سوابق و دستور کارها در حافظه محلی دستگاه انجام می‌شود و به محض برقراری اینترنت، با سرور کارخانه همگام‌سازی خواهد شد.
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 self-end sm:self-auto">
              {pendingSyncCount > 0 && (
                <span className="bg-white/20 px-2.5 py-0.5 rounded text-[11px] font-mono font-bold">
                  {pendingSyncCount} مورد در صف ارسال
                </span>
              )}
              <button
                onClick={handleCheckConnection}
                disabled={isCheckingConnection}
                className="px-3 py-1 bg-white text-amber-900 rounded-md font-bold text-xs hover:bg-amber-50 transition-colors shadow-xs cursor-pointer flex items-center gap-1"
              >
                <RefreshCw className={`w-3 h-3 ${isCheckingConnection ? 'animate-spin' : ''}`} />
                {isCheckingConnection ? 'در حال بررسی...' : 'بررسی اتصال مجدد'}
              </button>
            </div>
          </div>
        )}

        {/* Toast Feedback for Connection Check */}
        {connectionCheckMsg && (
          <div className="bg-slate-900 text-white text-xs px-6 py-2 flex items-center justify-between border-b border-slate-700 animate-in fade-in duration-200 shrink-0">
            <span>{connectionCheckMsg}</span>
            <button onClick={() => setConnectionCheckMsg(null)} className="text-slate-400 hover:text-white">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Page Content */}
        <main className="flex-1 overflow-auto p-6">
          {children || <Outlet />}
        </main>
      </div>

      {/* Connectivity & Cloud Sync Modal */}
      {showSyncModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-200">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Database className="w-5 h-5 text-indigo-400" />
                <h3 className="font-bold text-sm">وضعیت اتصال و همگام‌سازی با سرور کارخانه</h3>
              </div>
              <button
                onClick={() => setShowSyncModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              {/* Overall Status Card */}
              <div className={`p-4 rounded-xl border ${
                isOnline ? 'bg-emerald-50/70 border-emerald-200' : 'bg-amber-50/70 border-amber-300'
              }`}>
                <div className="flex items-center gap-3">
                  {isOnline ? (
                    <div className="p-2 bg-emerald-600 text-white rounded-xl shadow-xs">
                      <Cloud className="w-6 h-6" />
                    </div>
                  ) : (
                    <div className="p-2 bg-amber-600 text-white rounded-xl shadow-xs">
                      <CloudOff className="w-6 h-6" />
                    </div>
                  )}
                  <div>
                    <h4 className="font-bold text-sm text-slate-900">
                      {isOnline ? "ارتباط با سرور کارخانه برقرار است" : "حالت کارگاهی آفلاین فعال است"}
                    </h4>
                    <p className="text-[11px] text-slate-600 mt-0.5">
                      {isOnline 
                        ? "تمام تغییرات به صورت زنده با پایگاه داده سرور داخلی کارخانه همگام می‌شوند." 
                        : "تغییرات شما در حافظه محلی ذخیره شده و هیچ داده‌ای از بین نمی‌رود."}
                    </p>
                  </div>
                </div>
              </div>

              {/* Status Breakdown Table */}
              <div className="space-y-2 border border-slate-200 rounded-xl p-3 bg-slate-50">
                <div className="flex items-center justify-between py-1.5 border-b border-slate-200">
                  <span className="text-slate-600 font-medium">اتصال اینترنت / شبکه کارخانه:</span>
                  <span className={`font-bold flex items-center gap-1 ${isOnline ? 'text-emerald-700' : 'text-amber-700'}`}>
                    {isOnline ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
                    {isOnline ? 'برخط (Online)' : 'قطع (Offline)'}
                  </span>
                </div>

                <div className="flex items-center justify-between py-1.5 border-b border-slate-200">
                  <span className="text-slate-600 font-medium">پایگاه داده کارخانه:</span>
                  <span className="font-mono font-semibold text-slate-800">
                    {user ? 'سرور کارخانه (متصل)' : 'نامشخص'}
                  </span>
                </div>

                <div className="flex items-center justify-between py-1.5 border-b border-slate-200">
                  <span className="text-slate-600 font-medium">حافظه موقت محلی (Service Worker Cache):</span>
                  <span className="text-emerald-700 font-semibold flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5" /> فعال و آماده
                  </span>
                </div>

                <div className="flex items-center justify-between py-1.5">
                  <span className="text-slate-600 font-medium">تغییرات در صف ارسال به ابر:</span>
                  <span className="font-mono font-bold text-slate-900 bg-white px-2 py-0.5 rounded border border-slate-200">
                    {pendingSyncCount} مورد
                  </span>
                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-col gap-2 pt-2">
                <button
                  onClick={async () => {
                    await syncOfflineQueue();
                    await handleCheckConnection();
                  }}
                  disabled={isSyncing || isCheckingConnection}
                  className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold transition-colors flex items-center justify-center gap-2 shadow-md cursor-pointer"
                >
                  <RefreshCw className={`w-4 h-4 ${isSyncing || isCheckingConnection ? 'animate-spin' : ''}`} />
                  همگام‌سازی فوری با سرور کارخانه
                </button>

                <button
                  onClick={() => setShowSyncModal(false)}
                  className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-semibold transition-colors cursor-pointer"
                >
                  بستن
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Camera QR Scanner Modal */}
      <MachineQRScannerModal
        isOpen={showQRScanner}
        onClose={() => setShowQRScanner(false)}
      />

      {/* Hands-Free Voice Work Order Recorder */}
      <VoiceWorkOrderRecorder
        isOpen={showVoiceRecorder}
        onClose={() => setShowVoiceRecorder(false)}
        onApplyVoiceData={(data) => {
          navigate('/work-orders');
        }}
      />
    </div>
  );
}
