import React, { useState } from 'react';
import { useCMMS } from '../context/CMMSContext';
import { useMachines } from '../context/MachineContext';
import { useNetworkStatus } from '../hooks/useNetworkStatus';
import { WorkOrder } from '../types';
import { 
  ClipboardList, AlertCircle, Clock, CheckCircle2, UserCheck, Plus, 
  Search, Filter, FileSpreadsheet, ArrowRight, PenTool, X, Wrench,
  AlertTriangle, ShieldAlert, Check, Calendar, User, Wifi, WifiOff,
  HardDrive, Edit, Trash2, Save, FileText, CalendarDays, LayoutList, Mic
} from 'lucide-react';
import { exportWorkOrdersToExcel } from '../lib/exportExcel';
import { DigitalSignaturePad } from '../components/DigitalSignaturePad';
import { WorkOrderCalendarView } from '../components/WorkOrderCalendarView';
import { VoiceWorkOrderRecorder } from '../components/VoiceWorkOrderRecorder';

export default function WorkOrders() {
  const { 
    workOrders, 
    addWorkOrder, 
    updateWorkOrder, 
    updateWorkOrderStatus, 
    deleteWorkOrder,
    spareParts, 
    adjustStock 
  } = useCMMS();

  const { machines } = useMachines();
  const { isOnline } = useNetworkStatus();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [selectedPriority, setSelectedPriority] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'calendar' | 'table'>('calendar');

  // Modals & Actions
  const [showNewOrderModal, setShowNewOrderModal] = useState(false);
  const [showVoiceRecorder, setShowVoiceRecorder] = useState(false);
  const [selectedOrderForAction, setSelectedOrderForAction] = useState<WorkOrder | null>(null);
  const [actionType, setActionType] = useState<'assign' | 'complete' | 'details' | 'edit'>('details');
  const [notification, setNotification] = useState<string | null>(null);

  // New Work Order Form
  const [newOrder, setNewOrder] = useState({
    title: '',
    machineId: '',
    priority: 'critical' as WorkOrder['priority'],
    requestedBy: '',
    failureDescription: '',
    dueDate: new Date().toISOString().split('T')[0]
  });

  // Edit Order Form
  const [editOrderData, setEditOrderData] = useState<Partial<WorkOrder>>({});

  // Assign Form
  const [assignedTechnician, setAssignedTechnician] = useState('');
  const [assignedDueDate, setAssignedDueDate] = useState('');

  // Complete Form
  const [completionNotes, setCompletionNotes] = useState('');
  const [downtimeMinutes, setDowntimeMinutes] = useState(30);
  const [laborHours, setLaborHours] = useState(1.5);
  const [selectedPartId, setSelectedPartId] = useState('');
  const [partQuantity, setPartQuantity] = useState(1);
  const [signatureData, setSignatureData] = useState<string | undefined>(undefined);

  // Open New Order modal pre-filled for a specific calendar date
  const handleOpenNewOrderForDate = (isoDate: string, _jalaliDate: string) => {
    setNewOrder(prev => ({
      ...prev,
      dueDate: isoDate
    }));
    setShowNewOrderModal(true);
  };

  const showToast = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 3500);
  };

  // Filtered Orders
  const filteredOrders = workOrders.filter((wo) => {
    const matchesSearch = 
      wo.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
      wo.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      wo.machineName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (wo.assignedTo || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      wo.requestedBy.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus = selectedStatus === 'all' || wo.status === selectedStatus;
    const matchesPriority = selectedPriority === 'all' || wo.priority === selectedPriority;

    return matchesSearch && matchesStatus && matchesPriority;
  });

  // KPI counts
  const totalCount = workOrders.length;
  const pendingCount = workOrders.filter(wo => wo.status === 'pending').length;
  const inProgressCount = workOrders.filter(wo => wo.status === 'assigned' || wo.status === 'in_progress').length;
  const completedCount = workOrders.filter(wo => wo.status === 'completed').length;

  const handleCreateOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newOrder.title || !newOrder.machineId) return;

    const machine = machines.find(m => m.id === newOrder.machineId);
    if (!machine) return;

    addWorkOrder({
      title: newOrder.title,
      machineId: machine.id,
      machineName: machine.name,
      machineCode: machine.code,
      priority: newOrder.priority,
      status: 'pending',
      requestedBy: newOrder.requestedBy || 'اپراتور خط تولید',
      requestDate: new Date().toLocaleDateString('fa-IR'),
      dueDate: newOrder.dueDate,
      failureDescription: newOrder.failureDescription,
      downtimeMinutes: newOrder.priority === 'critical' ? 30 : 0
    });

    setShowNewOrderModal(false);
    setNewOrder({
      title: '',
      machineId: '',
      priority: 'critical',
      requestedBy: '',
      failureDescription: '',
      dueDate: new Date().toISOString().split('T')[0]
    });
    showToast(isOnline ? "دستور کار جدید ثبت گردید." : "دستور کار جدید در حافظه محلی ذخیره شد (آفلاین).");
  };

  const handleAssignSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrderForAction || !assignedTechnician) return;

    updateWorkOrder(selectedOrderForAction.id, {
      assignedTo: assignedTechnician,
      dueDate: assignedDueDate || selectedOrderForAction.dueDate,
      status: 'assigned'
    });

    setSelectedOrderForAction(null);
    setAssignedTechnician('');
    showToast("دستور کار به تکنسین ارجاع گردید.");
  };

  // Open Edit Modal
  const handleOpenEdit = (wo: WorkOrder) => {
    setSelectedOrderForAction(wo);
    setEditOrderData({
      title: wo.title,
      priority: wo.priority,
      status: wo.status,
      assignedTo: wo.assignedTo || '',
      dueDate: wo.dueDate,
      failureDescription: wo.failureDescription,
      actionTaken: wo.actionTaken || '',
      downtimeMinutes: wo.downtimeMinutes || 0,
      laborHours: wo.laborHours || 0
    });
    setActionType('edit');
  };

  // Save Edit Order
  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrderForAction) return;

    updateWorkOrder(selectedOrderForAction.id, editOrderData);
    setSelectedOrderForAction(null);
    showToast(isOnline ? "تغییرات دستور کار ثبت گردید." : "تغییرات در حافظه محلی (حالت آفلاین) ذخیره شد.");
  };

  // Delete Order
  const handleDeleteOrder = (id: string) => {
    if (window.confirm('آیا از حذف این دستور کار اطمینان دارید؟')) {
      deleteWorkOrder(id);
      showToast("دستور کار با موفقیت حذف شد.");
    }
  };

  const handleCompleteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrderForAction) return;

    const partsUsedList = [];
    if (selectedPartId && partQuantity > 0) {
      const part = spareParts.find(p => p.id === selectedPartId);
      if (part) {
        partsUsedList.push({
          partId: part.id,
          partName: part.name,
          quantity: partQuantity,
          unitCost: part.unitCost
        });
        // Automatically deduct from warehouse inventory!
        adjustStock(
          part.id,
          -partQuantity,
          `مصرف در دستور کار ${selectedOrderForAction.code} (${selectedOrderForAction.machineName})`,
          {
            machineId: selectedOrderForAction.machineId,
            machineName: selectedOrderForAction.machineName,
            technician: selectedOrderForAction.assignedTo || 'تکنسین فنی'
          }
        );
      }
    }

    updateWorkOrder(selectedOrderForAction.id, {
      status: 'completed',
      completionDate: new Date().toLocaleDateString('fa-IR'),
      actionTaken: completionNotes,
      downtimeMinutes: Number(downtimeMinutes),
      laborHours: Number(laborHours),
      signature: signatureData,
      partsUsed: partsUsedList
    });

    setSelectedOrderForAction(null);
    setCompletionNotes('');
    setSelectedPartId('');
    setPartQuantity(1);
    setSignatureData(undefined);
    showToast("دستور کار با موفقیت تکمیل، امضا و قطعات کسر شد.");
  };

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {notification && (
        <div className="fixed bottom-6 left-6 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-2xl flex items-center gap-3 border border-slate-700 animate-in fade-in slide-in-from-bottom duration-300">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0" />
          <span className="text-xs font-semibold">{notification}</span>
        </div>
      )}

      {/* Header and Action Buttons */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">کارتابل دستور کارهای تعمیراتی (Work Orders)</h2>
          <p className="text-xs text-slate-500 mt-1">
            سیستم صدور، ارجاع، ثبت اقدامات فنی، کسر خودکار قطعه از انبار و اخذ امضای دیجیتال قلمی تکنسین
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Connectivity Badge */}
          {!isOnline ? (
            <div className="inline-flex items-center gap-1.5 px-3 py-2 bg-amber-50 border border-amber-300 rounded-lg text-amber-800 text-xs font-medium shadow-xs">
              <WifiOff className="w-4 h-4 text-amber-600 animate-pulse" />
              <span>حالت کارگاهی (آفلاین)</span>
            </div>
          ) : (
            <div className="inline-flex items-center gap-1.5 px-3 py-2 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-800 text-xs font-medium">
              <Wifi className="w-4 h-4 text-emerald-600" />
              <span>آنلاین و متصل</span>
            </div>
          )}

          <button
            onClick={() => exportWorkOrdersToExcel(filteredOrders)}
            className="px-3.5 py-2 inline-flex items-center bg-white border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-50 shadow-xs transition-colors cursor-pointer"
          >
            <FileSpreadsheet className="ml-1.5 h-4 w-4 text-emerald-600" /> خروجی اکسل
          </button>
          <button
            onClick={() => setShowVoiceRecorder(true)}
            className="px-3.5 py-2 inline-flex items-center bg-indigo-50 border border-indigo-200 text-indigo-700 hover:bg-indigo-100 rounded-lg text-xs font-bold shadow-xs transition-colors cursor-pointer group"
            title="ثبت سریع دستورکار و توقف خط با صحبت کردن (Hands-Free)"
          >
            <Mic className="ml-1.5 h-4 w-4 text-indigo-600 group-hover:scale-110 transition-transform" />
            <span>ثبت صوتی خرابی</span>
          </button>
          <button
            onClick={() => setShowNewOrderModal(true)}
            className="px-4 py-2 inline-flex items-center bg-rose-600 text-white rounded-lg text-xs font-bold hover:bg-rose-700 shadow-md transition-colors cursor-pointer"
          >
            <Plus className="ml-1.5 h-4 w-4" /> ثبت اعلام خرابی / توقف خط
          </button>
        </div>
      </div>

      {/* Offline Alert Callout (Shows when offline) */}
      {!isOnline && (
        <div className="p-4 bg-amber-500/10 border border-amber-300 rounded-xl flex items-start gap-3">
          <HardDrive className="w-5 h-5 text-amber-600 mt-0.5 flex-shrink-0" />
          <div className="space-y-1">
            <h4 className="text-xs font-bold text-amber-900">حالت کارگاهی آفلاین (Offline Factory Mode) فعال است:</h4>
            <p className="text-[11px] text-amber-800 leading-relaxed">
              تمامی دستور کارهای نت در حافظه محلی دستگاه شما کَش شده‌اند. شما می‌توانید دستور کار جدید صادر کنید، تکنسین را تغییر دهید، دستور کارها را <strong>ویرایش</strong> کنید یا با امضای دیجیتال قلمی کار را نهایی نمایید. تمام اطلاعات به صورت دائمی در حافظه محلی ذخیره می‌ماند.
            </p>
          </div>
        </div>
      )}

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">کل دستور کارها</span>
            <ClipboardList className="w-4 h-4 text-slate-400" />
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-2">{totalCount}</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-amber-600">در انتظار ارجاع</span>
            <AlertCircle className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-bold text-amber-600 mt-2">{pendingCount}</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-blue-600">در حال اقدام فنی</span>
            <Clock className="w-4 h-4 text-blue-500" />
          </div>
          <div className="text-2xl font-bold text-blue-600 mt-2">{inProgressCount}</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-emerald-600">تکمیل و رفع عیب شده</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-bold text-emerald-600 mt-2">{completedCount}</div>
        </div>
      </div>

      {/* Filter and Search Bar with View Switcher */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="جستجو بر اساس شماره دستور کار، عنوان، نام دستگاه، نام تکنسین یا درخواست‌کننده..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pr-9 pl-4 py-2 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Filter className="w-4 h-4 text-slate-400" />
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium"
          >
            <option value="all">همه وضعیت‌ها</option>
            <option value="pending">در انتظار بررسی</option>
            <option value="assigned">ارجاع شده</option>
            <option value="in_progress">در حال تعمیر</option>
            <option value="completed">تکمیل شده</option>
          </select>

          <select
            value={selectedPriority}
            onChange={(e) => setSelectedPriority(e.target.value)}
            className="border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium"
          >
            <option value="all">همه اولویت‌ها</option>
            <option value="critical">🔴 توقف خط (Critical)</option>
            <option value="high">🟠 اولویت بالا</option>
            <option value="medium">🟡 اولویت متوسط</option>
            <option value="low">🟢 اولویت عادی</option>
          </select>
        </div>

        {/* View Switcher: Calendar vs Table */}
        <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 shrink-0">
          <button
            type="button"
            onClick={() => setViewMode('calendar')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              viewMode === 'calendar'
                ? 'bg-white text-indigo-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
            title="تقویم ماهانه جهت زمان‌بندی و بالانس بار کاری با Drag & Drop"
          >
            <CalendarDays className="w-4 h-4 text-indigo-600" />
            <span>تقویم ماهانه نت</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('table')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              viewMode === 'table'
                ? 'bg-white text-indigo-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
            title="نمایش فهرست جدولی کامل دستور کارها"
          >
            <LayoutList className="w-4 h-4 text-slate-600" />
            <span>فهرست جدولی</span>
          </button>
        </div>
      </div>

      {/* Main View: Monthly Calendar View OR Table View */}
      {viewMode === 'calendar' ? (
        <WorkOrderCalendarView
          workOrders={workOrders}
          machines={machines}
          onUpdateOrder={(id, updates) => updateWorkOrder(id, updates)}
          onOpenAction={(order, type) => {
            setSelectedOrderForAction(order);
            setActionType(type);
            if (type === 'edit') handleOpenEdit(order);
          }}
          onOpenNewOrderForDate={handleOpenNewOrderForDate}
          searchQuery={searchQuery}
          selectedStatus={selectedStatus}
          selectedPriority={selectedPriority}
          isOnline={isOnline}
        />
      ) : (
        /* Orders Table */
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-700">
                <tr>
                  <th className="px-4 py-3 font-semibold">شماره دستور</th>
                  <th className="px-4 py-3 font-semibold">دستگاه و خط</th>
                  <th className="px-4 py-3 font-semibold">شرح نقص فنی</th>
                  <th className="px-4 py-3 font-semibold text-center">اولویت</th>
                  <th className="px-4 py-3 font-semibold">درخواست‌کننده</th>
                  <th className="px-4 py-3 font-semibold">تکنسین مسئول</th>
                  <th className="px-4 py-3 font-semibold">وضعیت</th>
                  <th className="px-4 py-3 font-semibold text-center">عملیات فنی و ویرایش</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredOrders.map((wo) => (
                  <tr key={wo.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-4 py-3 whitespace-nowrap font-mono font-bold text-indigo-700">
                      {wo.code}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="font-semibold text-slate-900">{wo.machineName}</div>
                      <div className="text-[10px] text-slate-500 font-mono">کد: {wo.machineCode}</div>
                    </td>
                    <td className="px-4 py-3 max-w-xs">
                      <div className="font-medium text-slate-800 line-clamp-1">{wo.title}</div>
                      <div className="text-[11px] text-slate-500 truncate" title={wo.failureDescription}>
                        {wo.failureDescription}
                      </div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-center">
                      <span className={`inline-block px-2 py-0.5 rounded text-[11px] font-bold ${
                        wo.priority === 'critical' ? 'bg-rose-100 text-rose-800' :
                        wo.priority === 'high' ? 'bg-amber-100 text-amber-800' :
                        wo.priority === 'medium' ? 'bg-blue-100 text-blue-800' :
                        'bg-slate-100 text-slate-700'
                      }`}>
                        {wo.priority === 'critical' ? '🔴 توقف خط' :
                         wo.priority === 'high' ? '🟠 بالا' :
                         wo.priority === 'medium' ? '🟡 متوسط' : '🟢 عادی'}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-slate-600">
                      <div>{wo.requestedBy}</div>
                      <div className="text-[10px] font-mono text-slate-400">{wo.requestDate}</div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {wo.assignedTo ? (
                        <span className="font-medium text-slate-800 flex items-center gap-1">
                          <UserCheck className="w-3.5 h-3.5 text-indigo-600" />
                          {wo.assignedTo}
                        </span>
                      ) : (
                        <span className="text-slate-400 italic text-[11px]">تعیین نشده</span>
                      )}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold ${
                        wo.status === 'completed' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                        wo.status === 'in_progress' ? 'bg-blue-50 text-blue-700 border border-blue-200' :
                        wo.status === 'assigned' ? 'bg-indigo-50 text-indigo-700 border border-indigo-200' :
                        'bg-amber-50 text-amber-700 border border-amber-200'
                      }`}>
                        {wo.status === 'completed' ? 'تکمیل شده' :
                         wo.status === 'in_progress' ? 'در حال تعمیر' :
                         wo.status === 'assigned' ? 'ارجاع شده' : 'در انتظار بررسی'}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        {/* Workflow Action Button */}
                        {wo.status === 'pending' && (
                          <button
                            onClick={() => {
                              setSelectedOrderForAction(wo);
                              setActionType('assign');
                            }}
                            className="px-2 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded font-semibold text-[11px] transition-colors cursor-pointer"
                          >
                            ارجاع به تکنسین
                          </button>
                        )}

                        {(wo.status === 'assigned' || wo.status === 'in_progress') && (
                          <button
                            onClick={() => {
                              setSelectedOrderForAction(wo);
                              setActionType('complete');
                            }}
                            className="px-2 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded font-semibold text-[11px] transition-colors cursor-pointer flex items-center gap-1"
                          >
                            <Check className="w-3 h-3" />
                            رفع عیب و تکمیل
                          </button>
                        )}

                        {wo.status === 'completed' && (
                          <button
                            onClick={() => {
                              setSelectedOrderForAction(wo);
                              setActionType('details');
                            }}
                            className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-[11px] font-medium transition-colors cursor-pointer flex items-center gap-1"
                          >
                            <FileText className="w-3 h-3" />
                            سند
                          </button>
                        )}

                        {/* Edit Button (NEW: Allows editing work orders on shop floor offline) */}
                        <button
                          onClick={() => handleOpenEdit(wo)}
                          className="p-1 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded transition-colors cursor-pointer"
                          title="ویرایش دستور کار (آفلاین / آنلاین)"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>

                        {/* Delete Button */}
                        <button
                          onClick={() => handleDeleteOrder(wo.id)}
                          className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors cursor-pointer"
                          title="حذف دستور کار"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredOrders.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-4 py-10 text-center text-slate-400">
                      هیچ دستور کاری با این مشخصات یافت نشد
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* New Emergency Request Modal */}
      {showNewOrderModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden border border-slate-200">
            <div className="px-6 py-4 bg-rose-700 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-rose-200" />
                <h3 className="font-bold text-sm">ثبت درخواست تعمیرات و توقف خط (اپراتور)</h3>
              </div>
              <button
                onClick={() => setShowNewOrderModal(false)}
                className="p-1 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateOrder} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">دستگاه آسیب‌دیده / متوقف</label>
                <select
                  required
                  value={newOrder.machineId}
                  onChange={(e) => setNewOrder({ ...newOrder, machineId: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-rose-500 font-medium"
                >
                  <option value="">-- انتخاب دستگاه از ۹۸ ماشین کارخانه --</option>
                  {machines.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.code}) - {m.location}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">عنوان خلاصه خرابی</label>
                <input
                  type="text"
                  required
                  placeholder="مثال: گیرپاژ هیدرولیک، داغ شدن الکتروموتور اصلی، شکستگی تسمه"
                  value={newOrder.title}
                  onChange={(e) => setNewOrder({ ...newOrder, title: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">سطح اولویت / فوریت</label>
                  <select
                    value={newOrder.priority}
                    onChange={(e) => setNewOrder({ ...newOrder, priority: e.target.value as any })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-rose-500 font-bold"
                  >
                    <option value="critical">🔴 توقف اضطراری کل خط</option>
                    <option value="high">🟠 بالا (خطر توقف شیفت)</option>
                    <option value="medium">🟡 متوسط (کارکرد با افت راندمان)</option>
                    <option value="low">🟢 عادی / سرویس بعدی</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">مهلت اقدام (Due Date)</label>
                  <input
                    type="date"
                    required
                    value={newOrder.dueDate}
                    onChange={(e) => setNewOrder({ ...newOrder, dueDate: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-rose-500"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">نام اعلام‌کننده / اپراتور</label>
                <input
                  type="text"
                  placeholder="نام و نام خانوادگی اپراتور شیفت"
                  value={newOrder.requestedBy}
                  onChange={(e) => setNewOrder({ ...newOrder, requestedBy: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">شرح دقیق مشاهدات عیب توسط اپراتور</label>
                <textarea
                  rows={3}
                  required
                  placeholder="علائم، صدای غیرعادی، لرزش، محل نشتی، ارورهای روی صفحه PLC..."
                  value={newOrder.failureDescription}
                  onChange={(e) => setNewOrder({ ...newOrder, failureDescription: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowNewOrderModal(false)}
                  className="px-4 py-2 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-lg font-bold shadow-md cursor-pointer"
                >
                  صدور دستور کار (آفلاین / آنلاین)
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Work Order Modal (NEW) */}
      {selectedOrderForAction && actionType === 'edit' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden border border-slate-200">
            <div className="px-6 py-4 bg-indigo-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Edit className="w-5 h-5 text-indigo-300" />
                <h3 className="font-bold text-sm">ویرایش دستور کار {selectedOrderForAction.code}</h3>
              </div>
              <button
                onClick={() => setSelectedOrderForAction(null)}
                className="p-1 rounded-lg text-slate-300 hover:text-white hover:bg-indigo-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">عنوان نقص / دستور کار</label>
                <input
                  type="text"
                  required
                  value={editOrderData.title || ''}
                  onChange={(e) => setEditOrderData({ ...editOrderData, title: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">اولویت</label>
                  <select
                    value={editOrderData.priority || 'medium'}
                    onChange={(e) => setEditOrderData({ ...editOrderData, priority: e.target.value as any })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 font-bold"
                  >
                    <option value="critical">🔴 توقف اضطراری</option>
                    <option value="high">🟠 اولویت بالا</option>
                    <option value="medium">🟡 اولویت متوسط</option>
                    <option value="low">🟢 اولویت عادی</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">وضعیت دستور کار</label>
                  <select
                    value={editOrderData.status || 'pending'}
                    onChange={(e) => setEditOrderData({ ...editOrderData, status: e.target.value as any })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 font-bold"
                  >
                    <option value="pending">در انتظار بررسی</option>
                    <option value="assigned">ارجاع شده</option>
                    <option value="in_progress">در حال اقدام فنی</option>
                    <option value="completed">تکمیل و رفع عیب شده</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">تکنسین مسئول</label>
                  <input
                    type="text"
                    value={editOrderData.assignedTo || ''}
                    onChange={(e) => setEditOrderData({ ...editOrderData, assignedTo: e.target.value })}
                    placeholder="نام تکنسین"
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">مهلت اقدام (Due Date)</label>
                  <input
                    type="date"
                    value={editOrderData.dueDate || ''}
                    onChange={(e) => setEditOrderData({ ...editOrderData, dueDate: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">شرح نقص فنی و مشاهدات</label>
                <textarea
                  rows={3}
                  value={editOrderData.failureDescription || ''}
                  onChange={(e) => setEditOrderData({ ...editOrderData, failureDescription: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">شرح اقدامات انجام شده (توسط تیم فنی)</label>
                <textarea
                  rows={2}
                  value={editOrderData.actionTaken || ''}
                  onChange={(e) => setEditOrderData({ ...editOrderData, actionTaken: e.target.value })}
                  placeholder="سرویس، تعویض بلبرینگ، تنظیم بادامک و..."
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">مدت توقف خط (دقیقه)</label>
                  <input
                    type="number"
                    min="0"
                    value={editOrderData.downtimeMinutes ?? 0}
                    onChange={(e) => setEditOrderData({ ...editOrderData, downtimeMinutes: Number(e.target.value) })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">ساعت کارکرد نفرات (نفر-ساعت)</label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    value={editOrderData.laborHours ?? 0}
                    onChange={(e) => setEditOrderData({ ...editOrderData, laborHours: Number(e.target.value) })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-200">
                <div className="text-[11px] text-slate-500 flex items-center gap-1">
                  <HardDrive className="w-3.5 h-3.5 text-indigo-600" />
                  ذخیره در حافظه محلی
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedOrderForAction(null)}
                    className="px-4 py-2 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    انصراف
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold flex items-center gap-1.5 shadow-md cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    ذخیره تغییرات
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Assign Modal */}
      {selectedOrderForAction && actionType === 'assign' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-200">
            <div className="px-6 py-4 bg-indigo-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <UserCheck className="w-5 h-5 text-indigo-300" />
                <h3 className="font-bold text-sm">ارجاع دستور کار {selectedOrderForAction.code}</h3>
              </div>
              <button
                onClick={() => setSelectedOrderForAction(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-indigo-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAssignSubmit} className="p-6 space-y-4 text-xs">
              <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
                <div className="font-bold text-slate-800">{selectedOrderForAction.title}</div>
                <div className="text-slate-500 mt-1">دستگاه: {selectedOrderForAction.machineName}</div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">انتخاب تکنسین مجری</label>
                <select
                  required
                  value={assignedTechnician}
                  onChange={(e) => setAssignedTechnician(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 font-semibold"
                >
                  <option value="">-- انتخاب تکنسین --</option>
                  <option value="مهندس محمدی (مکانیک ارشد)">مهندس محمدی (مکانیک ارشد)</option>
                  <option value="تکنسین رضایی (برق و اتوماسیون)">تکنسین رضایی (برق و اتوماسیون)</option>
                  <option value="استاد باقری (هیدرولیک و پنوماتیک)">استاد باقری (هیدرولیک و پنوماتیک)</option>
                  <option value="مهندس حسینی (ابزاردقیق)">مهندس حسینی (ابزاردقیق)</option>
                  <option value="پیمانکار بیرونی">پیمانکار تخصصی بیرونی</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">مهلت اقدام (Due Date)</label>
                <input
                  type="date"
                  value={assignedDueDate || selectedOrderForAction.dueDate}
                  onChange={(e) => setAssignedDueDate(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setSelectedOrderForAction(null)}
                  className="px-4 py-2 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold shadow-md cursor-pointer"
                >
                  ثبت ارجاع
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Complete & Digital Signature Modal */}
      {selectedOrderForAction && actionType === 'complete' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl max-w-xl w-full overflow-hidden border border-slate-200 max-h-[92vh] flex flex-col">
            <div className="px-6 py-4 bg-emerald-800 text-white flex items-center justify-between flex-shrink-0">
              <div className="flex items-center gap-2">
                <Check className="w-5 h-5 text-emerald-300" />
                <h3 className="font-bold text-sm">تکمیل دستور کار و اخذ امضای تکنسین ({selectedOrderForAction.code})</h3>
              </div>
              <button
                onClick={() => setSelectedOrderForAction(null)}
                className="p-1 rounded-lg text-slate-300 hover:text-white hover:bg-emerald-700 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCompleteSubmit} className="p-6 space-y-4 text-xs overflow-y-auto flex-1">
              <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
                <div className="font-bold text-slate-800">{selectedOrderForAction.title}</div>
                <div className="text-slate-500 mt-1">دستگاه: {selectedOrderForAction.machineName} ({selectedOrderForAction.machineCode})</div>
                <div className="text-slate-500">مسئول: {selectedOrderForAction.assignedTo}</div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">شرح دقیق اقدامات و علت خرابی</label>
                <textarea
                  rows={2}
                  required
                  placeholder="سرویس بلبرینگ، تنظیم فشار هیدرولیک، رفع لقی بادامک..."
                  value={completionNotes}
                  onChange={(e) => setCompletionNotes(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">مدت زمان توقف خط (دقیقه)</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={downtimeMinutes}
                    onChange={(e) => setDowntimeMinutes(Number(e.target.value))}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">ساعت کارکرد نفرات (ساعت)</label>
                  <input
                    type="number"
                    step="0.5"
                    min="0.5"
                    required
                    value={laborHours}
                    onChange={(e) => setLaborHours(Number(e.target.value))}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              {/* Spare Parts Deducting Section */}
              <div className="p-3 bg-indigo-50/50 rounded-xl border border-indigo-100 space-y-2">
                <div className="flex items-center gap-1.5 font-bold text-indigo-900">
                  <Wrench className="w-4 h-4 text-indigo-600" />
                  <span>کسر خودکار قطعه از انبار (اختیاری)</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div className="col-span-2">
                    <select
                      value={selectedPartId}
                      onChange={(e) => setSelectedPartId(e.target.value)}
                      className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      <option value="">-- در صورت تعویض قطعه انتخاب کنید --</option>
                      {spareParts.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} (موجودی فعلی: {p.currentStock} {p.unit})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <input
                      type="number"
                      min="1"
                      placeholder="تعداد"
                      value={partQuantity}
                      onChange={(e) => setPartQuantity(Number(e.target.value))}
                      className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>
              </div>

              {/* Digital Signature Pad */}
              <div className="pt-2 border-t border-slate-200">
                <span className="font-bold text-slate-800 block mb-2">امضای دیجیتال تایید تکنسین:</span>
                <DigitalSignaturePad
                  value={signatureData}
                  onChange={(sig) => setSignatureData(sig)}
                  height={130}
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setSelectedOrderForAction(null)}
                  className="px-4 py-2 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold shadow-md cursor-pointer flex items-center gap-1.5"
                >
                  <PenTool className="w-4 h-4" />
                  تایید، امضا و بستن دستور کار
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Details View Modal */}
      {selectedOrderForAction && actionType === 'details' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden border border-slate-200">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ClipboardList className="w-5 h-5 text-indigo-400" />
                <h3 className="font-bold text-sm">شناسنامه و سند دستور کار {selectedOrderForAction.code}</h3>
              </div>
              <button
                onClick={() => setSelectedOrderForAction(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900 text-sm">{selectedOrderForAction.title}</span>
                  <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded font-bold">تکمیل شده</span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-slate-600 mt-2 pt-2 border-t border-slate-200 font-mono">
                  <span>دستگاه: {selectedOrderForAction.machineName}</span>
                  <span>تکنسین: {selectedOrderForAction.assignedTo || '-'}</span>
                  <span>تاریخ ثبت: {selectedOrderForAction.requestDate}</span>
                  <span>تاریخ اتمام: {selectedOrderForAction.completionDate || '-'}</span>
                  <span>مدت توقف: {selectedOrderForAction.downtimeMinutes || 0} دقیقه</span>
                  <span>کارکرد: {selectedOrderForAction.laborHours || 0} نفر-ساعت</span>
                </div>
              </div>

              <div>
                <span className="font-bold text-slate-800 block mb-1">اقدامات انجام شده:</span>
                <p className="text-slate-600 bg-slate-50 p-3 rounded-lg border border-slate-100 leading-relaxed">
                  {selectedOrderForAction.actionTaken || 'سرویس و رفع عیب انجام گردید.'}
                </p>
              </div>

              {selectedOrderForAction.partsUsed && selectedOrderForAction.partsUsed.length > 0 && (
                <div>
                  <span className="font-bold text-slate-800 block mb-1">قطعات مصرف شده:</span>
                  <div className="space-y-1">
                    {selectedOrderForAction.partsUsed.map((p, idx) => (
                      <div key={idx} className="flex items-center justify-between bg-indigo-50/50 p-2 rounded border border-indigo-100">
                        <span>{p.partName}</span>
                        <span className="font-mono font-bold">{p.quantity} عدد ({p.unitCost != null ? p.unitCost.toLocaleString() : '-'} تومان)</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {selectedOrderForAction.signature && (
                <div className="border-t border-slate-200 pt-3 text-center">
                  <span className="font-bold text-slate-700 block mb-1">امضای دیجیتال تایید تکنسین:</span>
                  <img
                    src={selectedOrderForAction.signature}
                    alt="امضا"
                    className="max-h-24 mx-auto object-contain filter contrast-125 border border-slate-200 rounded p-1 bg-white"
                  />
                </div>
              )}

              <div className="flex gap-2">
                <button
                  onClick={() => handleOpenEdit(selectedOrderForAction)}
                  className="flex-1 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-semibold rounded-lg transition-colors text-xs flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Edit className="w-3.5 h-3.5" />
                  ویرایش اطلاعات دستور کار
                </button>
                <button
                  onClick={() => setSelectedOrderForAction(null)}
                  className="flex-1 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold rounded-lg transition-colors text-xs cursor-pointer"
                >
                  بستن پنجره
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Voice Work Order Modal */}
      <VoiceWorkOrderRecorder
        isOpen={showVoiceRecorder}
        onClose={() => setShowVoiceRecorder(false)}
        onApplyVoiceData={(data) => {
          setNewOrder({
            title: data.title,
            machineId: data.machineId || machines[0]?.id || '',
            priority: data.priority,
            requestedBy: 'تکنسین فنی (ثبت صوتی)',
            failureDescription: `${data.description}${data.partNeeded ? `\nقطعه مورد نیاز: ${data.partNeeded}` : ''}`,
            dueDate: new Date().toISOString().split('T')[0]
          });
          setShowNewOrderModal(true);
        }}
      />
    </div>
  );
}
