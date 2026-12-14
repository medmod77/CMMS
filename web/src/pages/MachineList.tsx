import { useState, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMachines } from "../context/MachineContext";
import { Eye, FileSpreadsheet, Trash2, Edit, Search, Filter, AlertTriangle, FileUp, QrCode, Copy, CloudUpload, CheckCircle2, ScanLine, Camera, Tag, Plus, Download } from "lucide-react";
import { exportToExcel } from "../lib/export";
import { Machine } from "../types";
import { MachineImportModal } from "../components/MachineImportModal";
import { MachineQRCodeModal } from "../components/MachineQRCodeModal";
import { MachineDuplicateModal } from "../components/MachineDuplicateModal";
import { MachineQRScannerModal } from "../components/MachineQRScannerModal";

export default function MachineList() {
  const navigate = useNavigate();
  const { machines, totalCatalogCount, isSyncing, syncCatalogToServer, deleteMachine } = useMachines();

  const [searchTerm, setSearchTerm] = useState("");
  const [filterLocation, setFilterLocation] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [syncFeedback, setSyncFeedback] = useState<string | null>(null);
  const [machineToDelete, setMachineToDelete] = useState<Machine | null>(null);
  const [machineForQR, setMachineForQR] = useState<Machine | null>(null);
  const [machineForDuplicate, setMachineForDuplicate] = useState<Machine | null>(null);
  const [showImportModal, setShowImportModal] = useState(false);
  const [showQRScanner, setShowQRScanner] = useState(false);

  // Derive unique locations
  const locations = useMemo(() => {
    const locs = machines.map(m => m.generalSpecs.location).filter(Boolean);
    return Array.from(new Set(locs));
  }, [machines]);

  const handleSyncToCloud = async () => {
    const res = await syncCatalogToServer();
    if (res.success) {
      setSyncFeedback(`همگام‌سازی موفق: ${res.count} دستگاه روی سرور کارخانه ذخیره شدند.`);
    } else {
      setSyncFeedback(res.error || "خطا در همگام‌سازی با دیتابیس ابری");
    }
    setTimeout(() => setSyncFeedback(null), 6000);
  };

  // Determine Machine Health for filtering
  const getMachineHealthStatus = (machine: Machine) => {
    if (!machine.consumables) return "healthy";
    const today = new Date();
    const needsService = machine.consumables.some(c => {
      if (!c.nextReplacementDate) return false;
      const d = new Date(c.nextReplacementDate);
      return d <= today; // overdue or due today
    });
    return needsService ? "needs_service" : "healthy";
  };

  const filteredMachines = useMemo(() => {
    return machines.filter(m => {
      // Text Search
      const searchMatch = m.name.includes(searchTerm) || m.code.includes(searchTerm);
      
      // Location Filter
      const locationMatch = filterLocation ? m.generalSpecs.location === filterLocation : true;

      // Status Filter
      const statusMatch = filterStatus ? getMachineHealthStatus(m) === filterStatus : true;

      return searchMatch && locationMatch && statusMatch;
    });
  }, [machines, searchTerm, filterLocation, filterStatus]);

  const confirmDelete = async () => {
    if (machineToDelete) {
      await deleteMachine(machineToDelete.id);
      setMachineToDelete(null);
    }
  };

  const exportToCSV = () => {
    // Generate CSV content
    const headers = ['Code', 'Name', 'Model', 'Location', 'Manufacturer', 'Status'];
    const rows = filteredMachines.map(m => [
      m.code,
      m.name,
      m.generalSpecs.model,
      m.generalSpecs.location,
      m.generalSpecs.manufacturer,
      getMachineHealthStatus(m) === 'needs_service' ? 'Needs Service' : 'Healthy'
    ]);
    
    const csvContent = [
      headers.join(','),
      ...rows.map(r => r.map(cell => `"${(cell || '').replace(/"/g, '""')}"`).join(','))
    ].join('\n');

    // Create a Blob and trigger download
    const blob = new Blob(["\uFEFF" + csvContent], { type: 'text/csv;charset=utf-8;' }); // \uFEFF for Excel UTF-8 BOM
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `machines_export_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Modals */}
      {showImportModal && (
        <MachineImportModal onClose={() => setShowImportModal(false)} />
      )}
      {machineForQR && (
        <MachineQRCodeModal machine={machineForQR} onClose={() => setMachineForQR(null)} />
      )}
      {machineForDuplicate && (
        <MachineDuplicateModal
          machine={machineForDuplicate}
          onClose={() => setMachineForDuplicate(null)}
          onSuccess={(newId) => navigate(`/machines/${newId}`)}
        />
      )}
      <MachineQRScannerModal
        isOpen={showQRScanner}
        onClose={() => setShowQRScanner(false)}
      />

      {/* Delete Confirmation Modal */}
      {machineToDelete && (
        <div className="fixed inset-0 z-50 overflow-y-auto" aria-labelledby="modal-title" role="dialog" aria-modal="true">
          <div className="flex items-end justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
            <div className="fixed inset-0 bg-slate-500 bg-opacity-75 transition-opacity" aria-hidden="true" onClick={() => setMachineToDelete(null)}></div>
            <span className="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>
            <div className="inline-block align-bottom bg-white rounded-lg text-right overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full">
              <div className="bg-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
                <div className="sm:flex sm:items-start sm:flex-row-reverse">
                  <div className="mx-auto flex-shrink-0 flex items-center justify-center h-12 w-12 rounded-full bg-rose-100 sm:mx-0 sm:h-10 sm:w-10 sm:ml-4">
                    <AlertTriangle className="h-6 w-6 text-rose-600" aria-hidden="true" />
                  </div>
                  <div className="mt-3 text-center sm:mt-0 sm:text-right">
                    <h3 className="text-lg leading-6 font-medium text-gray-900" id="modal-title">
                      حذف دستگاه
                    </h3>
                    <div className="mt-2">
                      <p className="text-sm text-gray-500">
                        آیا از حذف دستگاه <strong>{machineToDelete.name}</strong> ({machineToDelete.code}) مطمئن هستید؟ این عملیات غیرقابل بازگشت است و تمام سوابق و قطعات مرتبط با آن حذف خواهند شد.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
              <div className="bg-gray-50 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse sm:justify-start space-x-3 space-x-reverse">
                <button
                  type="button"
                  className="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-rose-600 text-base font-medium text-white hover:bg-rose-700 focus:outline-none sm:ml-3 sm:w-auto sm:text-sm"
                  onClick={confirmDelete}
                >
                  بله، حذف شود
                </button>
                <button
                  type="button"
                  className="mt-3 w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none sm:mt-0 sm:w-auto sm:text-sm"
                  onClick={() => setMachineToDelete(null)}
                >
                  انصراف
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Database Status & Cloud Sync Banner */}
      {syncFeedback && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center justify-between shadow-sm animate-fadeIn">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
            <span>{syncFeedback}</span>
          </div>
          <button onClick={() => setSyncFeedback(null)} className="text-xs text-emerald-600 hover:text-emerald-800 font-semibold">بستن</button>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <h2 className="text-lg font-bold text-slate-900">فهرست ماشین‌آلات</h2>
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-100 text-indigo-800">
            {machines.length} دستگاه ثبت‌شده در پایگاه داده
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/machines/new"
            className="inline-flex items-center px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold rounded-md shadow-sm transition-all cursor-pointer"
            title="ثبت شناسنامه اولیه دستگاه جدید (مشخصات اصلی، ابعاد، موتورها، قطعات، مواد مصرفی، الحاقیات)"
          >
            <Plus className="ml-1.5 -mr-0.5 h-4 w-4" />
            ثبت دستگاه جدید
          </Link>
          <button 
            onClick={() => setShowQRScanner(true)}
            className="inline-flex items-center px-3.5 py-2 bg-gradient-to-r from-indigo-600 via-indigo-700 to-violet-700 text-white text-sm font-bold rounded-md hover:from-indigo-700 hover:to-violet-800 focus:outline-none shadow-sm transition-all cursor-pointer group"
            title="اسکن مستقیم پلاک یا برچسب بارکد/QR دستگاه با دوربین"
          >
            <ScanLine className="ml-1.5 -mr-0.5 h-4 w-4 group-hover:scale-110 transition-transform" />
            اسکن QR پلاک
          </button>
          <button 
            onClick={() => navigate('/asset-tags')}
            className="inline-flex items-center px-3.5 py-2 bg-slate-800 text-white text-sm font-medium rounded-md hover:bg-slate-900 focus:outline-none shadow-sm transition-colors cursor-pointer"
            title="چاپ دسته‌جمعی شیت پلاک‌ها و برچسب‌های QR ضدآب"
          >
            <Tag className="ml-1.5 -mr-0.5 h-4 w-4 text-indigo-400" />
            چاپ شیت پلاک‌ها (QR)
          </button>
          <button
            onClick={handleSyncToCloud}
            disabled={isSyncing}
            className="inline-flex items-center px-3.5 py-2 bg-indigo-50 border border-indigo-200 text-indigo-700 text-sm font-medium rounded-md hover:bg-indigo-100 focus:outline-none shadow-sm transition-colors disabled:opacity-50"
            title="ذخیره و همگام‌سازی دستگاه‌ها روی سرور داخلی کارخانه"
          >
            <CloudUpload className="ml-1.5 -mr-0.5 h-4 w-4 text-indigo-600" />
            {isSyncing ? "در حال همگام‌سازی..." : "همگام‌سازی ابری دیتابیس"}
          </button>
          <button 
            onClick={() => setShowImportModal(true)}
            className="inline-flex items-center px-3.5 py-2 bg-emerald-600 text-white text-sm font-medium rounded-md hover:bg-emerald-700 focus:outline-none shadow-sm transition-colors"
            title="ورود دسته‌جمعی ماشین‌آلات با اکسل یا CSV"
          >
            <FileUp className="ml-1.5 -mr-0.5 h-4 w-4" />
            ورود از اکسل / CSV
          </button>
          <button 
            onClick={exportToCSV}
            className="inline-flex items-center px-3.5 py-2 bg-white border border-slate-300 text-slate-700 text-sm font-medium rounded-md hover:bg-slate-50 focus:outline-none shadow-sm transition-colors"
          >
            <FileSpreadsheet className="ml-1.5 -mr-0.5 h-4 w-4 text-emerald-600" />
            خروجی CSV
          </button>
          <button 
            onClick={() => exportToExcel(machines)}
            className="inline-flex items-center px-3.5 py-2 bg-indigo-600 text-white text-sm font-medium rounded-md hover:bg-indigo-700 focus:outline-none shadow-sm transition-colors"
          >
            <FileSpreadsheet className="ml-1.5 -mr-0.5 h-4 w-4" />
            خروجی اکسل کامل
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="relative">
          <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
            <Search className="h-4 w-4 text-slate-400" />
          </div>
          <input
            type="text"
            className="block w-full pr-10 pl-10 border-slate-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm h-10"
            placeholder="جستجو کد یا نام دستگاه..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          <button
            type="button"
            onClick={() => setShowQRScanner(true)}
            className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 hover:text-indigo-600 transition-colors cursor-pointer"
            title="اسکن بارکد/QR با دوربین"
          >
            <Camera className="h-4 w-4" />
          </button>
        </div>
        <div>
          <select
            className="block w-full border-slate-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm h-10"
            value={filterLocation}
            onChange={(e) => setFilterLocation(e.target.value)}
          >
            <option value="">همه مکان‌ها</option>
            {locations.map(loc => (
              <option key={loc} value={loc}>{loc}</option>
            ))}
          </select>
        </div>
        <div>
          <select
            className="block w-full border-slate-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm h-10"
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
          >
            <option value="">همه وضعیت‌ها</option>
            <option value="healthy">سالم</option>
            <option value="needs_service">نیاز به سرویس/خراب</option>
          </select>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-right">
            <thead className="bg-slate-50">
              <tr>
                <th scope="col" className="px-6 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">کد دستگاه</th>
                <th scope="col" className="px-6 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">نام دستگاه</th>
                <th scope="col" className="px-6 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">مدل</th>
                <th scope="col" className="px-6 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">محل استقرار</th>
                <th scope="col" className="px-6 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">وضعیت</th>
                <th scope="col" className="px-6 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">عملیات</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-slate-200">
              {filteredMachines.map((machine) => {
                const status = getMachineHealthStatus(machine);
                return (
                  <tr key={machine.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-slate-900">
                      {machine.code}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-700">
                      {machine.name}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">
                      {machine.generalSpecs.model}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">
                      {machine.generalSpecs.location}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        status === 'needs_service' ? 'bg-rose-100 text-rose-800' : 'bg-emerald-100 text-emerald-800'
                      }`}>
                        {status === 'needs_service' ? 'نیاز به سرویس' : 'سالم'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium flex space-x-2 space-x-reverse items-center">
                      <Link to={`/machines/${machine.id}`} className="text-indigo-600 hover:text-indigo-900 bg-indigo-50 px-2 py-1.5 rounded-md" title="مشاهده شناسنامه فنی">
                        <Eye className="h-4 w-4" />
                      </Link>
                      <button 
                        onClick={() => setMachineForQR(machine)} 
                        className="text-slate-600 hover:text-slate-900 bg-slate-100 px-2 py-1.5 rounded-md" 
                        title="بارکد QR اختصاصی و چاپ برچسب"
                      >
                        <QrCode className="h-4 w-4" />
                      </button>
                      <button 
                        onClick={() => setMachineForDuplicate(machine)} 
                        className="text-teal-600 hover:text-teal-900 bg-teal-50 px-2 py-1.5 rounded-md" 
                        title="تکثیر دستگاه مشابه"
                      >
                        <Copy className="h-4 w-4" />
                      </button>
                      <Link to={`/machines/edit/${machine.id}`} className="text-amber-600 hover:text-amber-900 bg-amber-50 px-2 py-1.5 rounded-md" title="ویرایش">
                        <Edit className="h-4 w-4" />
                      </Link>
                      <button onClick={() => setMachineToDelete(machine)} className="text-rose-600 hover:text-rose-900 bg-rose-50 px-2 py-1.5 rounded-md" title="حذف">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
              {filteredMachines.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-slate-500 text-sm">
                    هیچ دستگاهی با این مشخصات یافت نشد.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
