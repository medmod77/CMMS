import { useParams, Link, useNavigate } from "react-router-dom";
import { useMachines } from "../context/MachineContext";
import { useNetworkStatus } from "../hooks/useNetworkStatus";
import { 
  ArrowRight, Activity, Zap, Cpu, Droplets, Edit, Wrench, Plus, Trash2, 
  Printer, QrCode, Copy, ShieldCheck, CheckCircle2, XCircle, AlertTriangle, 
  ExternalLink, Download, PenTool, FileSignature, Eye, X, Wifi, WifiOff, 
  RefreshCw, HardDrive, Save, Check, Paperclip, Sliders
} from "lucide-react";
import React, { useState, useRef } from "react";
import { MaintenanceRecord, DailyChecklistRecord } from "../types";
import { useReactToPrint } from "react-to-print";
import { MachineReportPrint } from "../components/MachineReportPrint";
import { MachineQRCodeModal } from "../components/MachineQRCodeModal";
import { MachineDuplicateModal } from "../components/MachineDuplicateModal";
import { DailyChecklistModal } from "../components/DailyChecklistModal";
import { DigitalSignaturePad } from "../components/DigitalSignaturePad";
import { PredictiveHealthCard } from "../components/PredictiveHealthCard";

export default function MachineDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { machines, updateMachine, updateMaintenanceRecord, pendingSyncCount, syncOfflineQueue, isSyncing } = useMachines();
  const { isOnline, lastSyncTime } = useNetworkStatus();
  const machine = machines.find((m) => m.id === id);

  const [showHistoryForm, setShowHistoryForm] = useState(false);
  const [editingRecord, setEditingRecord] = useState<MaintenanceRecord | null>(null);
  const [showQRModal, setShowQRModal] = useState(false);
  const [showDuplicateModal, setShowDuplicateModal] = useState(false);
  const [showChecklistModal, setShowChecklistModal] = useState(false);
  const [viewingSignature, setViewingSignature] = useState<{ signature: string; technician: string; date: string; description: string } | null>(null);
  const [saveSuccessNotification, setSaveSuccessNotification] = useState<string | null>(null);

  const [newRecord, setNewRecord] = useState<Partial<MaintenanceRecord>>({
    date: new Date().toISOString().split('T')[0],
    status: 'completed',
    type: 'breakdown',
    signature: undefined
  });

  const printRef = useRef<HTMLDivElement>(null);

  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: `گزارش_${machine?.code}_${new Date().toISOString().split('T')[0]}`,
  });

  const showNotification = (msg: string) => {
    setSaveSuccessNotification(msg);
    setTimeout(() => setSaveSuccessNotification(null), 3500);
  };

  if (!machine) {
    return (
      <div className="p-8 text-center bg-white rounded-xl border border-slate-200">
        <AlertTriangle className="w-10 h-10 text-amber-500 mx-auto mb-2" />
        <h3 className="text-lg font-bold text-slate-800">دستگاه مورد نظر یافت نشد.</h3>
        <p className="text-xs text-slate-500 mt-1 mb-4">ممکن است کد دستگاه تغییر کرده باشد یا در حافظه بارگذاری نشده باشد.</p>
        <Link to="/machines" className="inline-flex items-center text-sm font-semibold text-indigo-600 hover:text-indigo-800">
          <ArrowRight className="w-4 h-4 ml-1" />
          بازگشت به فهرست ۹۸ دستگاه
        </Link>
      </div>
    );
  }

  const { generalSpecs, motors, parts, consumables, maintenanceHistory = [], dailyChecklists = [] } = machine;

  // Add new maintenance log
  const handleAddRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRecord.date || !newRecord.technician || !newRecord.description) return;

    const record: MaintenanceRecord = {
      id: crypto.randomUUID(),
      date: newRecord.date,
      technician: newRecord.technician,
      description: newRecord.description,
      cost: newRecord.cost,
      status: (newRecord.status as any) || 'completed',
      type: (newRecord.type as any) || 'breakdown',
      signature: newRecord.signature
    };

    const updatedHistory = [...maintenanceHistory, record].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    
    await updateMachine(machine.id, {
      ...machine,
      maintenanceHistory: updatedHistory
    });

    setNewRecord({
      date: new Date().toISOString().split('T')[0],
      status: 'completed',
      type: 'breakdown',
      signature: undefined
    });
    setShowHistoryForm(false);
    showNotification(isOnline ? "سابقه تعمیرات ثبت و با سرور همگام شد." : "سابقه تعمیرات با موفقیت در حافظه محلی دستگاه (حالت آفلاین کارگاهی) ذخیره گردید.");
  };

  // Edit existing maintenance log
  const handleUpdateRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRecord || !editingRecord.technician || !editingRecord.description) return;

    await updateMaintenanceRecord(machine.id, editingRecord.id, {
      date: editingRecord.date,
      technician: editingRecord.technician,
      description: editingRecord.description,
      cost: editingRecord.cost,
      status: editingRecord.status,
      type: editingRecord.type,
      signature: editingRecord.signature
    });

    setEditingRecord(null);
    showNotification(isOnline ? "تغییرات سابقه تعمیرات به‌روزرسانی شد." : "تغییرات سابقه در حافظه محلی ذخیره شد (آفلاین).");
  };

  const handleDeleteRecord = async (recordId: string) => {
    if (!window.confirm('آیا از حذف این سابقه مطمئن هستید؟')) return;
    const updatedHistory = maintenanceHistory.filter(r => r.id !== recordId);
    await updateMachine(machine.id, {
      ...machine,
      maintenanceHistory: updatedHistory
    });
    showNotification("سابقه تعمیرات حذف شد.");
  };

  const handleSaveChecklist = async (record: DailyChecklistRecord) => {
    const updatedChecklists = [record, ...dailyChecklists].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    await updateMachine(machine.id, {
      ...machine,
      dailyChecklists: updatedChecklists
    });
    showNotification(isOnline ? "چک‌لیست بازرسی ثبت شد." : "چک‌لیست بازرسی در حافظه محلی ذخیره شد.");
  };

  const handleDeleteChecklist = async (checklistId: string) => {
    if (!window.confirm('آیا از حذف این رکورد بازرسی روزانه مطمئن هستید؟')) return;
    const updated = dailyChecklists.filter(c => c.id !== checklistId);
    await updateMachine(machine.id, {
      ...machine,
      dailyChecklists: updated
    });
    showNotification("رکورد بازرسی روزانه حذف شد.");
  };

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {saveSuccessNotification && (
        <div className="fixed bottom-6 left-6 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-2xl flex items-center gap-3 border border-slate-700 animate-in fade-in slide-in-from-bottom duration-300">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0" />
          <span className="text-xs font-semibold">{saveSuccessNotification}</span>
        </div>
      )}

      {/* Modals */}
      {showQRModal && (
        <MachineQRCodeModal machine={machine} onClose={() => setShowQRModal(false)} />
      )}
      {showDuplicateModal && (
        <MachineDuplicateModal
          machine={machine}
          onClose={() => setShowDuplicateModal(false)}
          onSuccess={(newId) => navigate(`/machines/${newId}`)}
        />
      )}
      {showChecklistModal && (
        <DailyChecklistModal
          machineName={machine.name}
          machineCode={machine.code}
          onSave={handleSaveChecklist}
          onClose={() => setShowChecklistModal(false)}
        />
      )}

      {/* Navigation & Connectivity Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <Link to="/machines" className="inline-flex items-center text-sm font-medium text-slate-500 hover:text-slate-700 transition-colors">
          <ArrowRight className="ml-2 h-4 w-4" />
          بازگشت به لیست ماشین‌آلات
        </Link>

        {/* Offline / Online Connectivity Indicator */}
        <div className="flex items-center gap-2">
          {!isOnline ? (
            <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-amber-50 border border-amber-300 rounded-lg text-amber-800 text-xs font-medium shadow-xs">
              <WifiOff className="w-4 h-4 text-amber-600 animate-pulse" />
              <span>حالت کارگاهی آفلاین (کَش محلی فعال)</span>
              <span className="bg-amber-200 text-amber-900 px-1.5 py-0.5 rounded text-[10px] font-bold">
                بدون اینترنت
              </span>
            </div>
          ) : (
            <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-800 text-xs font-medium">
              <Wifi className="w-4 h-4 text-emerald-600" />
              <span>آنلاین • متصل به پایگاه داده کارخانه</span>
              {pendingSyncCount > 0 && (
                <button
                  onClick={() => syncOfflineQueue()}
                  disabled={isSyncing}
                  className="mr-1 inline-flex items-center gap-1 bg-indigo-600 text-white px-2 py-0.5 rounded text-[11px] font-bold hover:bg-indigo-700 cursor-pointer"
                  title="همگام‌سازی اطلاعات تغییر یافته در حالت آفلاین با سرور"
                >
                  <RefreshCw className={`w-3 h-3 ${isSyncing ? 'animate-spin' : ''}`} />
                  همگام‌سازی ({pendingSyncCount})
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Offline Alert Callout (Shows when offline) */}
      {!isOnline && (
        <div className="p-4 bg-amber-500/10 border border-amber-300 rounded-xl flex items-start gap-3">
          <HardDrive className="w-5 h-5 text-amber-600 mt-0.5 flex-shrink-0" />
          <div className="space-y-1">
            <h4 className="text-xs font-bold text-amber-900">حالت کارگاهی (Offline Factory Mode) فعال است:</h4>
            <p className="text-[11px] text-amber-800 leading-relaxed">
              شما می‌توانید در محیط سالن تولید حتی با قطعی کامل Wi-Fi یا شبکه، تمامی مشخصات، چک‌لیست‌ها و سوابق تعمیراتی این دستگاه را مشاهده، ثبت یا <strong>ویرایش</strong> نمایید. تغییرات شما به صورت خودکار در حافظه مرورگر دستگاه ذخیره شده و پس از اتصال به شبکه با سرور هماهنگ خواهد شد.
            </p>
          </div>
        </div>
      )}

      {/* Machine Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">{machine.name} <span className="text-slate-500 text-lg font-medium ml-2">({machine.code})</span></h2>
          <p className="text-xs text-slate-500 mt-0.5">دستگاه شماره {machine.code} • سالن: {machine.location || 'سالن اصلی تولید'}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button 
            onClick={() => setShowQRModal(true)} 
            className="px-3.5 py-2 inline-flex items-center bg-white border border-slate-300 rounded-md text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors shadow-sm cursor-pointer"
            title="نمایش و چاپ بارکد QR اختصاصی دستگاه"
          >
            <QrCode className="ml-1.5 h-4 w-4 text-indigo-600" /> بارکد QR دستگاه
          </button>
          <button 
            onClick={() => setShowDuplicateModal(true)} 
            className="px-3.5 py-2 inline-flex items-center bg-white border border-slate-300 rounded-md text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors shadow-sm cursor-pointer"
            title="ایجاد یک کپی کامل از این دستگاه با کد جدید"
          >
            <Copy className="ml-1.5 h-4 w-4 text-slate-600" /> تکثیر دستگاه
          </button>
          <button 
            onClick={() => handlePrint()} 
            className="px-3.5 py-2 inline-flex items-center bg-white border border-slate-300 rounded-md text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors shadow-sm cursor-pointer"
          >
            <Printer className="ml-1.5 h-4 w-4" /> چاپ شناسنامه (PDF)
          </button>
          <Link to={`/machines/edit/${machine.id}`} className="px-3.5 py-2 inline-flex items-center bg-white border border-slate-300 rounded-md text-sm font-medium text-slate-700 hover:bg-slate-50 shadow-sm">
            <Edit className="ml-1.5 h-4 w-4 text-amber-600"/> ویرایش مشخصات
          </Link>
        </div>
      </div>

      {/* Predictive Maintenance & Health Index Card (Industry 4.0) */}
      <PredictiveHealthCard machine={machine} />

      {/* Hidden Printable Component */}
      <div className="hidden">
        <MachineReportPrint ref={printRef} machine={machine} />
      </div>

      {/* General Specs with Dedicated Machine QR Badge */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div className="flex items-center">
            <Activity className="h-5 w-5 text-slate-400 ml-2" />
            <h3 className="text-lg font-medium text-slate-900">مشخصات کلی و شناسه فنی</h3>
          </div>
          <button
            onClick={() => setShowQRModal(true)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 px-3 py-1.5 rounded-lg border border-indigo-200 transition-colors cursor-pointer"
          >
            <QrCode className="w-4 h-4 text-indigo-600" />
            برچسب و چاپ کامل بارکد QR
          </button>
        </div>

        <div className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-4 md:col-span-2">
              <h3 className="text-sm font-bold text-slate-800 flex items-center gap-1.5 border-b border-slate-100 pb-2">
                <Sliders className="w-4 h-4 text-indigo-600" />
                مشخصات اصلی مکانیکی، ابعادی و الکتریکی دستگاه
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                <div>
                  <span className="text-xs text-slate-500 block">مدل دستگاه</span>
                  <span className="text-sm font-bold text-slate-900 font-mono">{generalSpecs.model || '-'}</span>
                </div>
                <div>
                  <span className="text-xs text-slate-500 block">سال ساخت</span>
                  <span className="text-sm font-bold text-slate-900">{generalSpecs.yearBuilt || (generalSpecs as any).year || '-'}</span>
                </div>
                <div>
                  <span className="text-xs text-slate-500 block">سازنده</span>
                  <span className="text-sm font-medium text-slate-900">{generalSpecs.manufacturer || '-'}</span>
                </div>
                <div>
                  <span className="text-xs text-slate-500 block">محل استقرار</span>
                  <span className="text-sm font-medium text-slate-900">{generalSpecs.location || machine.location || '-'}</span>
                </div>
                <div>
                  <span className="text-xs text-slate-500 block">طول دستگاه</span>
                  <span className="text-sm font-bold text-slate-900 font-mono">
                    {typeof generalSpecs.dimensionsMm === 'object' && generalSpecs.dimensionsMm?.length
                      ? `${generalSpecs.dimensionsMm.length} mm`
                      : '-'}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-slate-500 block">عرض دستگاه</span>
                  <span className="text-sm font-bold text-slate-900 font-mono">
                    {typeof generalSpecs.dimensionsMm === 'object' && generalSpecs.dimensionsMm?.width
                      ? `${generalSpecs.dimensionsMm.width} mm`
                      : '-'}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-slate-500 block">ارتفاع دستگاه</span>
                  <span className="text-sm font-bold text-slate-900 font-mono">
                    {typeof generalSpecs.dimensionsMm === 'object' && generalSpecs.dimensionsMm?.height
                      ? `${generalSpecs.dimensionsMm.height} mm`
                      : '-'}
                  </span>
                </div>
                <div className="bg-indigo-50/60 p-2 rounded-lg border border-indigo-100">
                  <span className="text-xs text-indigo-700 block font-semibold">مساحت مفید</span>
                  <span className="text-sm font-bold text-indigo-950 font-mono">
                    {generalSpecs.usefulAreaM2 ? `${generalSpecs.usefulAreaM2} m²` : '-'}
                  </span>
                </div>
                <div className="bg-amber-50/60 p-2 rounded-lg border border-amber-100">
                  <span className="text-xs text-amber-800 block font-semibold">ولتاژ کاری</span>
                  <span className="text-sm font-bold text-amber-950 font-mono">
                    {generalSpecs.voltageV || '-'}
                  </span>
                </div>
                <div className="bg-amber-50/60 p-2 rounded-lg border border-amber-100">
                  <span className="text-xs text-amber-800 block font-semibold">فرکانس کاری</span>
                  <span className="text-sm font-bold text-amber-950 font-mono">
                    {generalSpecs.frequencyHz ? `${generalSpecs.frequencyHz} Hz` : '50 Hz'}
                  </span>
                </div>
                <div className="bg-amber-50/60 p-2 rounded-lg border border-amber-100">
                  <span className="text-xs text-amber-800 block font-semibold">جریان نامی (کل)</span>
                  <span className="text-sm font-bold text-amber-950 font-mono">
                    {generalSpecs.currentA ? `${generalSpecs.currentA} A` : '-'}
                  </span>
                </div>
                <div className="bg-amber-50/60 p-2 rounded-lg border border-amber-100">
                  <span className="text-xs text-amber-800 block font-semibold">توان نامی (کل)</span>
                  <span className="text-sm font-bold text-amber-950 font-mono">
                    {generalSpecs.powerKw ? `${generalSpecs.powerKw} kW` : '-'}
                  </span>
                </div>
              </div>
            </div>

            {/* Quick QR & Inspection Box */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col items-center justify-center text-center space-y-3">
              <span className="text-xs font-bold text-slate-700">پلاک دیجیتال دستگاه</span>
              <button
                onClick={() => setShowQRModal(true)}
                className="bg-white p-3 rounded-lg shadow-xs border border-slate-200 hover:border-indigo-400 transition-colors group cursor-pointer"
                title="کلیک برای بزرگنمایی و پرینت بارکد"
              >
                <div className="w-24 h-24 bg-white flex items-center justify-center">
                  <QrCode className="w-20 h-20 text-indigo-700 group-hover:scale-105 transition-transform" />
                </div>
              </button>
              <div className="text-[11px] text-slate-500 space-y-1">
                <div>کد: <strong className="font-mono text-slate-800">{machine.code}</strong></div>
                <div className="text-emerald-700 font-semibold flex items-center justify-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  قابل اسکن در خط تولید با موبایل
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Motors Section */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div className="flex items-center">
            <Zap className="h-5 w-5 text-indigo-600 ml-2" />
            <h3 className="text-lg font-bold text-slate-900">مشخصات موتورها ({motors.length})</h3>
          </div>
          <span className="text-xs text-slate-500 font-medium">الکتروموتورها، پمپ‌ها و درایوها</span>
        </div>

        {/* Structured Motor Specifications Hero Info */}
        {machine.motorSpecifications && (machine.motorSpecifications.application || machine.motorSpecifications.power) && (
          <div className="p-4 bg-indigo-50/60 border-b border-indigo-100 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 bg-indigo-600 text-white rounded font-bold text-[11px]">موتور اصلی (ساختار تودرتو)</span>
              <span className="font-bold text-slate-900">{machine.motorSpecifications.application}</span>
              {machine.motorSpecifications.manufacturer && (
                <span className="text-slate-600">({machine.motorSpecifications.manufacturer})</span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
              {machine.motorSpecifications.power && (
                <span className="bg-white px-2 py-1 rounded border border-indigo-200 font-bold text-indigo-900">
                  {machine.motorSpecifications.power} kW
                </span>
              )}
              {machine.motorSpecifications.current && (
                <span className="bg-white px-2 py-1 rounded border border-indigo-200 font-bold text-indigo-900">
                  {machine.motorSpecifications.current} A
                </span>
              )}
              {machine.motorSpecifications.rpm && (
                <span className="bg-white px-2 py-1 rounded border border-indigo-200 text-slate-700">
                  {machine.motorSpecifications.rpm} RPM
                </span>
              )}
              {machine.motorSpecifications.powerFactor && (
                <span className="bg-white px-2 py-1 rounded border border-indigo-200 text-slate-700">
                  cos φ: {machine.motorSpecifications.powerFactor}
                </span>
              )}
            </div>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-right text-xs">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-5 py-3 font-bold text-slate-700">کاربرد موتور</th>
                <th className="px-5 py-3 font-bold text-slate-700">سازنده</th>
                <th className="px-5 py-3 font-bold text-slate-700">شماره سریال</th>
                <th className="px-5 py-3 font-bold text-slate-700">نوع موتور</th>
                <th className="px-5 py-3 font-bold text-slate-700">جریان (A)</th>
                <th className="px-5 py-3 font-bold text-slate-700">توان (kW)</th>
                <th className="px-5 py-3 font-bold text-slate-700">دور (RPM)</th>
                <th className="px-5 py-3 font-bold text-slate-700">ضریب قدرت (cos φ)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {motors.map((motor, idx) => (
                <tr key={idx} className="hover:bg-slate-50">
                  <td className="px-5 py-3.5 font-bold text-slate-900">{motor.application || (motor as any).description || '-'}</td>
                  <td className="px-5 py-3.5 text-slate-600">{motor.manufacturer || '-'}</td>
                  <td className="px-5 py-3.5 font-mono text-slate-600">{motor.serialNumber || '-'}</td>
                  <td className="px-5 py-3.5 text-slate-600">{motor.type || (motor as any).voltage || 'سه فاز القایی'}</td>
                  <td className="px-5 py-3.5 font-mono font-bold text-slate-700">{motor.currentA ? `${motor.currentA} A` : '-'}</td>
                  <td className="px-5 py-3.5 font-mono font-bold text-slate-700">{motor.powerKw ? `${motor.powerKw} kW` : '-'}</td>
                  <td className="px-5 py-3.5 font-mono text-slate-600">{motor.speedRpm ? `${motor.speedRpm} RPM` : '-'}</td>
                  <td className="px-5 py-3.5 font-mono text-slate-600">{motor.powerFactor || '-'}</td>
                </tr>
              ))}
              {motors.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-6 py-6 text-center text-slate-500">موتوری برای این دستگاه ثبت نشده است</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Parts Section */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div className="flex items-center">
            <Cpu className="h-5 w-5 text-indigo-600 ml-2" />
            <h3 className="text-lg font-bold text-slate-900">قطعات اصلی دستگاه ({parts.length})</h3>
          </div>
          <span className="text-xs text-slate-500 font-medium">اجزای کلیدی و یدکی بحرانی</span>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-right text-xs">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-5 py-3 font-bold text-slate-700 w-16 text-center">ردیف</th>
                <th className="px-5 py-3 font-bold text-slate-700 min-w-[200px]">نام قطعه</th>
                <th className="px-5 py-3 font-bold text-slate-700 min-w-[320px]">مشخصات کلی</th>
                <th className="px-5 py-3 font-bold text-slate-700 text-center w-28">تعداد</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {parts.map((part, idx) => (
                <tr key={idx} className="hover:bg-slate-50">
                  <td className="px-5 py-3.5 text-center font-mono font-bold text-slate-500">{idx + 1}</td>
                  <td className="px-5 py-3.5 font-bold text-slate-900">{part.name}</td>
                  <td className="px-5 py-3.5 text-slate-600">{part.generalSpecs || (part as any).specs || '-'}</td>
                  <td className="px-5 py-3.5 text-center font-bold font-mono text-indigo-700">{part.quantity}</td>
                </tr>
              ))}
              {parts.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-6 py-6 text-center text-slate-500">قطعه اصلی برای این دستگاه ثبت نشده است</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Consumables Section */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div className="flex items-center">
            <Droplets className="h-5 w-5 text-indigo-600 ml-2" />
            <h3 className="text-lg font-bold text-slate-900">مواد مصرفی و روانکارها ({consumables.length})</h3>
          </div>
          <span className="text-xs text-slate-500 font-medium">برنامه و جدول سرویس و نگهداری دوره‌ای (PM)</span>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-right text-xs">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-5 py-3 font-bold text-slate-700">نوع ماده مصرفی</th>
                <th className="px-5 py-3 font-bold text-slate-700">میزان مصرف</th>
                <th className="px-5 py-3 font-bold text-slate-700">معادل مصرف</th>
                <th className="px-5 py-3 font-bold text-slate-700">دوره تعویض مصرف</th>
                <th className="px-5 py-3 font-bold text-slate-700">توضیحات و دستورالعمل</th>
                <th className="px-5 py-3 font-bold text-slate-700">تعویض بعدی</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {consumables.map((item, idx) => (
                <tr key={idx} className="hover:bg-slate-50">
                  <td className="px-5 py-3.5 font-bold text-slate-900">{item.materialType || item.description}</td>
                  <td className="px-5 py-3.5 font-bold text-slate-700">{item.consumptionRate || (item as any).volume || '-'}</td>
                  <td className="px-5 py-3.5 text-slate-600">{item.equivalentConsumption || (item as any).type || '-'}</td>
                  <td className="px-5 py-3.5 text-slate-600">{item.replacementPeriod || '-'}</td>
                  <td className="px-5 py-3.5 text-slate-600 max-w-xs">{item.description || '-'}</td>
                  <td className="px-5 py-3.5 font-mono text-xs">
                    <span className={item.nextReplacementDate && new Date(item.nextReplacementDate) < new Date() ? 'text-rose-600 font-bold' : 'text-slate-600'}>
                      {item.nextReplacementDate || (item as any).nextReplacement || '-'}
                    </span>
                  </td>
                </tr>
              ))}
              {consumables.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-6 text-center text-slate-500">ماده مصرفی ثبت نشده است</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Attachments Section */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div className="flex items-center">
            <Paperclip className="h-5 w-5 text-indigo-600 ml-2" />
            <h3 className="text-lg font-bold text-slate-900">الحاقیات دستگاه ({machine.attachments?.length || 0})</h3>
          </div>
          <span className="text-xs text-slate-500 font-medium">متعلقات، یونیت‌های همراه، کابل‌ها و ابزار جانبی</span>
        </div>
        <div className="p-6">
          {(!machine.attachments || machine.attachments.length === 0) ? (
            <p className="text-xs text-slate-500 text-center py-4">الحاقیه‌ای برای این دستگاه ثبت نشده است.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {machine.attachments.map((att, idx) => (
                <div key={idx} className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <span className="w-6 h-6 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-xs font-bold font-mono flex-shrink-0">
                    {idx + 1}
                  </span>
                  <span className="text-xs font-semibold text-slate-800">{att}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Maintenance History & Online/Offline Edit Section */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center">
            <Wrench className="h-5 w-5 text-slate-400 ml-2" />
            <div>
              <h3 className="text-lg font-medium text-slate-900">سوابق تعمیرات و نگهداری ({maintenanceHistory.length})</h3>
              <p className="text-xs text-slate-500">قابلیت مشاهده، ثبت و ویرایش مستقیم سوابق حتی بدون اتصال اینترنت (آفلاین)</p>
            </div>
          </div>
          <button
            onClick={() => {
              setShowHistoryForm(!showHistoryForm);
              setEditingRecord(null);
            }}
            className="px-3.5 py-1.5 inline-flex items-center bg-indigo-600 text-white rounded-lg text-xs font-semibold hover:bg-indigo-700 transition-colors shadow-xs cursor-pointer self-start sm:self-auto"
          >
            <Plus className="ml-1.5 h-4 w-4" />
            ثبت سابقه جدید
          </button>
        </div>
        
        {/* Add Record Form */}
        {showHistoryForm && (
          <div className="p-6 bg-slate-50 border-b border-slate-200 animate-in fade-in duration-200">
            <div className="flex items-center justify-between mb-4">
              <h4 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                <FileSignature className="w-4 h-4 text-indigo-600" />
                ثبت سابقه جدید تعمیرات برای دستگاه {machine.name}
              </h4>
              <span className="text-[11px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 font-medium">
                ذخیره آنی در حافظه محلی
              </span>
            </div>

            <form onSubmit={handleAddRecord} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">تاریخ</label>
                  <input
                    type="date"
                    required
                    value={newRecord.date}
                    onChange={e => setNewRecord({...newRecord, date: e.target.value})}
                    className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">نوع اقدام و تعمیر</label>
                  <select
                    value={newRecord.type || 'breakdown'}
                    onChange={e => setNewRecord({...newRecord, type: e.target.value as any})}
                    className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 font-medium"
                  >
                    <option value="breakdown">🔴 خرابی اضطراری (توقف خط)</option>
                    <option value="preventive">🔵 سرویس پیشگیرانه (PM)</option>
                    <option value="overhaul">🟣 اورهال و تعمیر اساسی</option>
                    <option value="inspection">🟢 بازرسی و عیب‌یابی</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">تکنسین / تعمیرکار</label>
                  <input
                    type="text"
                    required
                    value={newRecord.technician || ''}
                    onChange={e => setNewRecord({...newRecord, technician: e.target.value})}
                    placeholder="نام تعمیرکار"
                    className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">هزینه (تومان)</label>
                  <input
                    type="number"
                    min="0"
                    step="1000"
                    value={newRecord.cost || ''}
                    onChange={e => setNewRecord({...newRecord, cost: e.target.value ? Number(e.target.value) : undefined})}
                    placeholder="هزینه انجام شده"
                    className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">وضعیت</label>
                  <select
                    value={newRecord.status}
                    onChange={e => setNewRecord({...newRecord, status: e.target.value as any})}
                    className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  >
                    <option value="completed">انجام شده</option>
                    <option value="in-progress">در حال انجام</option>
                    <option value="pending">در انتظار</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">شرح عملیات / قطعات تعویض شده</label>
                <textarea
                  required
                  rows={2}
                  value={newRecord.description || ''}
                  onChange={e => setNewRecord({...newRecord, description: e.target.value})}
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  placeholder="توضیحات کامل درباره تعمیرات انجام شده، علت خرابی و قطعات تعویض شده..."
                />
              </div>

              {/* Digital Signature Pad */}
              <div className="pt-2 border-t border-slate-200">
                <DigitalSignaturePad
                  value={newRecord.signature}
                  onChange={(sig) => setNewRecord({ ...newRecord, signature: sig })}
                  height={130}
                />
              </div>

              <div className="flex justify-end space-x-3 space-x-reverse pt-2">
                <button
                  type="button"
                  onClick={() => setShowHistoryForm(false)}
                  className="px-4 py-2 border border-slate-300 rounded-md text-sm font-medium text-slate-700 bg-white hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 border border-transparent rounded-md shadow-sm text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <FileSignature className="w-4 h-4" />
                  ثبت سابقه (آفلاین / آنلاین)
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Edit Record Modal (NEW: Enables editing maintenance logs offline!) */}
        {editingRecord && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
            <div className="bg-white rounded-2xl shadow-2xl max-w-xl w-full overflow-hidden border border-slate-200">
              <div className="px-6 py-4 bg-indigo-900 text-white flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Edit className="w-5 h-5 text-indigo-300" />
                  <h3 className="font-bold text-sm">ویرایش سابقه تعمیرات (حالت کارگاهی)</h3>
                </div>
                <button
                  onClick={() => setEditingRecord(null)}
                  className="p-1 rounded-lg text-slate-300 hover:text-white hover:bg-indigo-800 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleUpdateRecord} className="p-6 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">تاریخ عملیات</label>
                    <input
                      type="date"
                      required
                      value={editingRecord.date}
                      onChange={e => setEditingRecord({ ...editingRecord, date: e.target.value })}
                      className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">نوع اقدام و تعمیر</label>
                    <select
                      value={editingRecord.type || 'breakdown'}
                      onChange={e => setEditingRecord({ ...editingRecord, type: e.target.value as any })}
                      className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    >
                      <option value="breakdown">🔴 خرابی اضطراری (توقف خط)</option>
                      <option value="preventive">🔵 سرویس پیشگیرانه (PM)</option>
                      <option value="overhaul">🟣 اورهال و تعمیر اساسی</option>
                      <option value="inspection">🟢 بازرسی و عیب‌یابی</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">نام تکنسین / پیمانکار</label>
                    <input
                      type="text"
                      required
                      value={editingRecord.technician}
                      onChange={e => setEditingRecord({ ...editingRecord, technician: e.target.value })}
                      className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">هزینه نهایی (تومان)</label>
                    <input
                      type="number"
                      min="0"
                      value={editingRecord.cost || ''}
                      onChange={e => setEditingRecord({ ...editingRecord, cost: e.target.value ? Number(e.target.value) : undefined })}
                      className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">وضعیت انجام</label>
                    <select
                      value={editingRecord.status}
                      onChange={e => setEditingRecord({ ...editingRecord, status: e.target.value as any })}
                      className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    >
                      <option value="completed">انجام شده و تحویل خط</option>
                      <option value="in-progress">در حال انجام توسط تیم فنی</option>
                      <option value="pending">در انتظار قطعه یا توقف</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">شرح کارهای انجام شده و قطعات تعویضی</label>
                  <textarea
                    required
                    rows={3}
                    value={editingRecord.description}
                    onChange={e => setEditingRecord({ ...editingRecord, description: e.target.value })}
                    className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>

                {/* Digital Signature Pad for Editing */}
                <div className="pt-2 border-t border-slate-200">
                  <span className="text-xs font-bold text-slate-700 block mb-2">امضای دیجیتال تکنسین (ویرایش یا تایید مجدد):</span>
                  <DigitalSignaturePad
                    value={editingRecord.signature}
                    onChange={(sig) => setEditingRecord({ ...editingRecord, signature: sig })}
                    height={120}
                  />
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-slate-200">
                  <div className="text-[11px] text-slate-500 flex items-center gap-1">
                    <HardDrive className="w-3.5 h-3.5 text-indigo-600" />
                    ذخیره‌سازی بلافاصله در حافظه محلی دستگاه اعمال می‌شود.
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingRecord(null)}
                      className="px-4 py-2 border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      انصراف
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-md cursor-pointer"
                    >
                      <Save className="w-4 h-4" />
                      ذخیره تغییرات سابقه
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Signature Inspection Modal */}
        {viewingSignature && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
            <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-200">
              <div className="px-5 py-4 bg-slate-900 text-white flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <PenTool className="w-5 h-5 text-indigo-400" />
                  <h3 className="font-bold text-sm">سند امضای دیجیتال تعمیرکار</h3>
                </div>
                <button
                  onClick={() => setViewingSignature(null)}
                  className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-6 space-y-4">
                <div className="text-center bg-slate-50 border border-slate-200 rounded-xl p-4">
                  <img
                    src={viewingSignature.signature}
                    alt="امضای تکنسین"
                    className="max-h-36 max-w-full mx-auto object-contain filter contrast-125"
                  />
                  <div className="mt-3 pt-3 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
                    <span className="font-semibold text-slate-800">امضاکننده: {viewingSignature.technician}</span>
                    <span className="font-mono text-slate-500">تاریخ: {viewingSignature.date}</span>
                  </div>
                </div>

                <div className="bg-indigo-50/60 border border-indigo-100 rounded-lg p-3 text-xs text-indigo-900">
                  <span className="font-bold block mb-1">شرح تعمیرات تایید شده:</span>
                  <p className="text-slate-700 leading-relaxed">{viewingSignature.description}</p>
                </div>

                <button
                  onClick={() => setViewingSignature(null)}
                  className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-xs rounded-lg transition-colors cursor-pointer"
                >
                  بستن پنجره
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-right text-sm">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-5 py-3 font-semibold text-slate-600">تاریخ</th>
                <th className="px-5 py-3 font-semibold text-slate-600">نوع اقدام</th>
                <th className="px-5 py-3 font-semibold text-slate-600">تکنسین</th>
                <th className="px-5 py-3 font-semibold text-slate-600">امضای دیجیتال</th>
                <th className="px-5 py-3 font-semibold text-slate-600">هزینه (تومان)</th>
                <th className="px-5 py-3 font-semibold text-slate-600">شرح عملیات</th>
                <th className="px-5 py-3 font-semibold text-slate-600">وضعیت</th>
                <th className="px-5 py-3 font-semibold text-slate-600 text-center">عملیات (ویرایش/حذف)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {maintenanceHistory.map((record) => (
                <tr key={record.id} className="hover:bg-slate-50/60 transition-colors">
                  <td className="px-5 py-4 whitespace-nowrap text-slate-900 font-medium font-mono text-xs">{record.date}</td>
                  <td className="px-5 py-4 whitespace-nowrap">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold ${
                      record.type === 'preventive' ? 'bg-blue-100 text-blue-800' :
                      record.type === 'overhaul' ? 'bg-purple-100 text-purple-800' :
                      record.type === 'inspection' ? 'bg-emerald-100 text-emerald-800' :
                      'bg-rose-100 text-rose-800'
                    }`}>
                      {record.type === 'preventive' ? 'پیشگیرانه PM' :
                       record.type === 'overhaul' ? 'اورهال اساسی' :
                       record.type === 'inspection' ? 'بازرسی فنی' :
                       'خرابی اضطراری'}
                    </span>
                  </td>
                  <td className="px-5 py-4 whitespace-nowrap text-slate-700 font-medium">{record.technician}</td>
                  <td className="px-5 py-4 whitespace-nowrap">
                    {record.signature ? (
                      <button
                        onClick={() => setViewingSignature({
                          signature: record.signature!,
                          technician: record.technician,
                          date: record.date,
                          description: record.description
                        })}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-lg text-xs font-semibold transition-colors group cursor-pointer shadow-xs"
                        title="مشاهده امضای ثبت شده تکنسین"
                      >
                        <PenTool className="w-3.5 h-3.5 text-emerald-600" />
                        <span>امضا شده</span>
                        <Eye className="w-3 h-3 text-emerald-500 opacity-60 group-hover:opacity-100" />
                      </button>
                    ) : (
                      <span className="text-xs text-slate-400 font-normal">فاقد امضا</span>
                    )}
                  </td>
                  <td className="px-5 py-4 whitespace-nowrap text-slate-700 font-medium">
                    {record.cost ? record.cost.toLocaleString() : '-'}
                  </td>
                  <td className="px-5 py-4 text-slate-700 max-w-xs truncate" title={record.description}>
                    {record.description}
                  </td>
                  <td className="px-5 py-4 whitespace-nowrap">
                    <span className={`inline-flex items-center px-2 py-1 rounded-md text-xs font-medium ${
                      record.status === 'completed' ? 'bg-emerald-100 text-emerald-800' :
                      record.status === 'in-progress' ? 'bg-amber-100 text-amber-800' :
                      'bg-slate-100 text-slate-800'
                    }`}>
                      {record.status === 'completed' ? 'انجام شده' :
                       record.status === 'in-progress' ? 'در حال انجام' : 'در انتظار'}
                    </span>
                  </td>
                  <td className="px-5 py-4 whitespace-nowrap text-slate-500 text-center">
                    <div className="flex items-center justify-center gap-1.5">
                      <button 
                        onClick={() => {
                          setEditingRecord(record);
                          setShowHistoryForm(false);
                        }} 
                        className="text-indigo-600 hover:text-indigo-800 bg-indigo-50 hover:bg-indigo-100 p-1.5 rounded-md transition-colors cursor-pointer" 
                        title="ویرایش این سابقه تعمیرات"
                      >
                        <Edit className="h-4 w-4" />
                      </button>
                      <button 
                        onClick={() => handleDeleteRecord(record.id)} 
                        className="text-rose-500 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 p-1.5 rounded-md transition-colors cursor-pointer" 
                        title="حذف سابقه"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {maintenanceHistory.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-6 py-6 text-center text-slate-500">هیچ سابقه تعمیراتی برای این دستگاه ثبت نشده است</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Daily Operator Checklist Section */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center">
            <CheckCircle2 className="h-5 w-5 text-slate-400 ml-2" />
            <div>
              <h3 className="text-lg font-medium text-slate-900">چک‌لیست‌های بازرسی روزانه اپراتوری ({dailyChecklists.length})</h3>
              <p className="text-xs text-slate-500">پایش روزانه سلامت دستگاه شامل سطح روغن، لرزش، نشتی، عملکرد اضطراری و نظافت</p>
            </div>
          </div>
          <button
            onClick={() => setShowChecklistModal(true)}
            className="px-3.5 py-1.5 inline-flex items-center bg-emerald-600 text-white rounded-lg text-xs font-semibold hover:bg-emerald-700 transition-colors shadow-xs cursor-pointer self-start sm:self-auto"
          >
            <Plus className="ml-1.5 h-4 w-4" />
            ثبت بازرسی شیفت
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-right text-sm">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-5 py-3 font-semibold text-slate-600">تاریخ و شیفت</th>
                <th className="px-5 py-3 font-semibold text-slate-600">اپراتور</th>
                <th className="px-5 py-3 font-semibold text-slate-600">روغن</th>
                <th className="px-5 py-3 font-semibold text-slate-600">صدا/لرزش</th>
                <th className="px-5 py-3 font-semibold text-slate-600">نشتی</th>
                <th className="px-5 py-3 font-semibold text-slate-600">قطع اضطراری</th>
                <th className="px-5 py-3 font-semibold text-slate-600">نظافت</th>
                <th className="px-5 py-3 font-semibold text-slate-600">وضعیت نهایی</th>
                <th className="px-5 py-3 font-semibold text-slate-600 text-center">حذف</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {dailyChecklists.map((chk) => (
                <tr key={chk.id} className="hover:bg-slate-50/60 transition-colors">
                  <td className="px-5 py-3 whitespace-nowrap text-slate-900 font-mono text-xs">
                    <div>{chk.date}</div>
                    <div className="text-[10px] text-slate-500">شیفت {chk.shift}</div>
                  </td>
                  <td className="px-5 py-3 whitespace-nowrap text-slate-700 text-xs font-medium">
                    {chk.operatorName}
                  </td>
                  <td className="px-5 py-3 whitespace-nowrap text-center">
                    {chk.oilLevelChecked ? <CheckCircle2 className="w-4 h-4 text-emerald-600 inline" /> : <XCircle className="w-4 h-4 text-rose-500 inline" />}
                  </td>
                  <td className="px-5 py-3 whitespace-nowrap text-center">
                    {chk.abnormalNoiseChecked ? <CheckCircle2 className="w-4 h-4 text-emerald-600 inline" /> : <XCircle className="w-4 h-4 text-rose-500 inline" />}
                  </td>
                  <td className="px-5 py-3 whitespace-nowrap text-center">
                    {chk.leakageChecked ? <CheckCircle2 className="w-4 h-4 text-emerald-600 inline" /> : <XCircle className="w-4 h-4 text-rose-500 inline" />}
                  </td>
                  <td className="px-5 py-3 whitespace-nowrap text-center">
                    {chk.emergencyStopChecked ? <CheckCircle2 className="w-4 h-4 text-emerald-600 inline" /> : <XCircle className="w-4 h-4 text-rose-500 inline" />}
                  </td>
                  <td className="px-5 py-3 whitespace-nowrap text-center">
                    {chk.cleanlinessChecked ? <CheckCircle2 className="w-4 h-4 text-emerald-600 inline" /> : <XCircle className="w-4 h-4 text-rose-500 inline" />}
                  </td>
                  <td className="px-5 py-3 whitespace-nowrap">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold ${
                      chk.overallStatus === 'normal' ? 'bg-emerald-100 text-emerald-800' :
                      chk.overallStatus === 'maintenance_required' ? 'bg-amber-100 text-amber-800' :
                      'bg-rose-100 text-rose-800'
                    }`}>
                      {chk.overallStatus === 'normal' ? 'عادی و آماده' :
                       chk.overallStatus === 'maintenance_required' ? 'نیازمند بررسی نت' : 'توقف اضطراری'}
                    </span>
                  </td>
                  <td className="px-5 py-3 whitespace-nowrap text-center">
                    <button 
                      onClick={() => handleDeleteChecklist(chk.id)} 
                      className="text-rose-500 hover:text-rose-700 bg-rose-50 p-1.5 rounded-md transition-colors cursor-pointer"
                      title="حذف بازرسی"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
              {dailyChecklists.length === 0 && (
                <tr>
                  <td colSpan={9} className="px-6 py-6 text-center text-slate-500">هیچ بازرسی روزانه‌ای برای این دستگاه ثبت نشده است</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
