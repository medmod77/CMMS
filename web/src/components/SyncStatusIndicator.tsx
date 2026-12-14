import React, { useState } from 'react';
import {
  Cloud, CloudOff, RefreshCw, CheckCircle2, Wifi, WifiOff,
  Database, HardDrive, ArrowUpCircle, AlertCircle, ChevronDown,
  Check, Info
} from 'lucide-react';
import { useNetworkStatus } from '../hooks/useNetworkStatus';
import { useAuth } from '../context/AuthContext';
import { useSync } from '../context/SyncContext';

interface SyncStatusIndicatorProps {
  className?: string;
  showModalOnClick?: boolean;
  onOpenModal?: () => void;
}

export const SyncStatusIndicator: React.FC<SyncStatusIndicatorProps> = ({
  className = '',
  showModalOnClick = false,
  onOpenModal
}) => {
  const { isOnline } = useNetworkStatus();
  const { user } = useAuth();
  const { state, pending, lastSyncedAt, syncNow } = useSync();

  const [showDropdown, setShowDropdown] = useState(false);
  const [syncFeedback, setSyncFeedback] = useState<string | null>(null);
  const [isManualSyncing, setIsManualSyncing] = useState(false);

  const handleManualSync = async () => {
    setIsManualSyncing(true);
    setSyncFeedback(null);
    try {
      await syncNow();
      setSyncFeedback(
        pending > 0
          ? 'بخشی از تغییرات هنوز ارسال نشده و به‌محض برقراری ارتباط فرستاده می‌شود.'
          : 'همگام‌سازی با سرور کارخانه انجام شد.',
      );
    } catch {
      setSyncFeedback('ارتباط با سرور برقرار نشد. تغییرات در صف محلی باقی ماندند.');
    } finally {
      setIsManualSyncing(false);
      setTimeout(() => setSyncFeedback(null), 4000);
    }
  };

  const handleClick = () => {
    if (onOpenModal) {
      onOpenModal();
    } else {
      setShowDropdown((prev) => !prev);
    }
  };

  // Determine state:
  // 1. Offline Mode
  // 2. Syncing Mode (automatic sync running, or a manual sync in flight)
  // 3. Local/Guest Mode (user is local session)
  // 4. Synced with the plant server
  const isOffline = !isOnline;
  const isCurrentlySyncing = state === 'syncing' || isManualSyncing;
  const hasPendingItems = pending > 0;

  return (
    <div className={`relative inline-block text-right ${className}`}>
      {/* Sync Status Button in Navbar */}
      <button
        type="button"
        onClick={handleClick}
        className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-bold transition-all shadow-xs cursor-pointer select-none ${
          isOffline
            ? 'bg-amber-500/10 hover:bg-amber-500/20 text-amber-900 border-amber-300 dark:border-amber-600/40 dark:text-amber-300'
            : isCurrentlySyncing || hasPendingItems
            ? 'bg-indigo-50 hover:bg-indigo-100 text-indigo-900 border-indigo-300 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-700/50 animate-pulse'
            : 'bg-emerald-50 hover:bg-emerald-100/90 text-emerald-800 border-emerald-300 dark:bg-emerald-950/30 dark:text-emerald-300 dark:border-emerald-700/50'
        }`}
        title="وضعیت همگام‌سازی با سرور داخلی کارخانه و حالت آفلاین"
        aria-label="وضعیت همگام‌سازی"
      >
        {/* Animated Status Dot */}
        <span className="relative flex h-2 w-2">
          {isOffline ? (
            <>
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
            </>
          ) : isCurrentlySyncing ? (
            <>
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-indigo-600"></span>
            </>
          ) : (
            <>
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-60"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </>
          )}
        </span>

        {/* Icon */}
        {isOffline ? (
          <CloudOff className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
        ) : isCurrentlySyncing ? (
          <RefreshCw className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 animate-spin shrink-0" />
        ) : (
          <Cloud className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
        )}

        {/* Status Text label */}
        <span className="font-bold flex items-center gap-1">
          {isOffline ? (
            <>
              <span>آفلاین (کف کارخانه)</span>
              {hasPendingItems && (
                <span className="bg-amber-200 dark:bg-amber-900/60 text-amber-900 dark:text-amber-200 px-1.5 py-0.2 rounded text-[10px] font-mono">
                  {pending} در صف
                </span>
              )}
            </>
          ) : isCurrentlySyncing ? (
            <>
              <span>در حال همگام‌سازی...</span>
              {hasPendingItems && (
                <span className="bg-indigo-200 dark:bg-indigo-900/60 text-indigo-950 dark:text-indigo-200 px-1.5 py-0.2 rounded text-[10px] font-mono">
                  {pending}
                </span>
              )}
            </>
          ) : (
            <span>همگام با سرور کارخانه</span>
          )}
        </span>

        <ChevronDown className="w-3 h-3 text-slate-400 dark:text-slate-500" />
      </button>

      {/* Popover / Dropdown Details (if modal is not used) */}
      {showDropdown && !onOpenModal && (
        <>
          <div 
            className="fixed inset-0 z-40" 
            onClick={() => setShowDropdown(false)} 
          />
          <div className="absolute left-0 mt-2 w-80 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl p-4 z-50 animate-in fade-in zoom-in-95 text-xs space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
              <span className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <Database className="w-4 h-4 text-indigo-600" />
                وضعیت همگام‌سازی با سرور کارخانه
              </span>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                isOffline ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
              }`}>
                {isOffline ? 'آفلاین' : 'برخط'}
              </span>
            </div>

            {/* Network & Database Details */}
            <div className="space-y-1.5 text-slate-600 dark:text-slate-400">
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800/60">
                <span className="flex items-center gap-1">
                  {isOnline ? <Wifi className="w-3.5 h-3.5 text-emerald-600" /> : <WifiOff className="w-3.5 h-3.5 text-amber-600" />}
                  وضعیت شبکه کارخانه:
                </span>
                <span className="font-bold text-slate-800 dark:text-slate-200">
                  {isOnline ? 'متصل (Online)' : 'قطع (Offline)'}
                </span>
              </div>

              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800/60">
                <span className="flex items-center gap-1">
                  <HardDrive className="w-3.5 h-3.5 text-indigo-600" />
                  ذخیره‌سازی محلی (Cache):
                </span>
                <span className="font-bold text-emerald-600">فعال (بدون قطعی)</span>
              </div>

              <div className="flex justify-between py-1">
                <span className="flex items-center gap-1">
                  <ArrowUpCircle className="w-3.5 h-3.5 text-violet-600" />
                  تغییرات در انتظار ارسال:
                </span>
                <span className="font-mono font-bold text-slate-900 dark:text-slate-100 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded">
                  {pending} عملیات
                </span>
              </div>
            </div>

            {/* Feedback message */}
            {syncFeedback && (
              <div className="p-2.5 bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800 rounded-xl text-indigo-900 dark:text-indigo-200 text-[11px] flex items-start gap-1.5 animate-fadeIn">
                <Info className="w-3.5 h-3.5 text-indigo-600 mt-0.5 shrink-0" />
                <span>{syncFeedback}</span>
              </div>
            )}

            {/* Action buttons */}
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2">
              <button
                type="button"
                onClick={handleManualSync}
                disabled={isCurrentlySyncing}
                className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold transition-all disabled:opacity-50 cursor-pointer shadow-xs active:scale-[0.98]"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isCurrentlySyncing ? 'animate-spin' : ''}`} />
                <span>{isCurrentlySyncing ? 'در حال همگام‌سازی...' : 'همگام‌سازی اکنون با سرور'}</span>
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default SyncStatusIndicator;
