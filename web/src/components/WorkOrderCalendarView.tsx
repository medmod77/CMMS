import React, { useState, useMemo } from 'react';
import { WorkOrder, Machine } from '../types';
import { 
  buildJalaliMonthGrid, 
  gregorianToJalali, 
  parseWorkOrderDate, 
  JALALI_MONTH_NAMES, 
  PERSIAN_WEEK_DAYS, 
  toPersianDigits,
  CalendarDayItem,
  GREGORIAN_MONTH_NAMES_FA
} from '../lib/persianCalendar';
import { 
  ChevronRight, ChevronLeft, Calendar as CalendarIcon, Clock, User, 
  Wrench, AlertTriangle, AlertCircle, CheckCircle2, GripVertical, 
  Plus, Search, Filter, Layers, Zap, ArrowRight, Eye, Edit, ShieldAlert,
  Flame, X, Check, HelpCircle
} from 'lucide-react';
import { cn } from '../lib/utils';

interface WorkOrderCalendarViewProps {
  workOrders: WorkOrder[];
  machines: Machine[];
  onUpdateOrder: (id: string, updates: Partial<WorkOrder>) => void;
  onOpenAction: (order: WorkOrder, type: 'details' | 'assign' | 'complete' | 'edit') => void;
  onOpenNewOrderForDate: (isoDate: string, jalaliDate: string) => void;
  searchQuery: string;
  selectedStatus: string;
  selectedPriority: string;
  isOnline: boolean;
}

export function WorkOrderCalendarView({
  workOrders,
  machines,
  onUpdateOrder,
  onOpenAction,
  onOpenNewOrderForDate,
  searchQuery,
  selectedStatus,
  selectedPriority,
  isOnline
}: WorkOrderCalendarViewProps) {
  // Current active Jalali month and year
  const [currentJy, setCurrentJy] = useState<number>(() => gregorianToJalali(new Date()).jy);
  const [currentJm, setCurrentJm] = useState<number>(() => gregorianToJalali(new Date()).jm);

  // Selected technician filter inside calendar
  const [selectedTechnician, setSelectedTechnician] = useState<string>('all');
  // Backlog drawer state
  const [showBacklogShelf, setShowBacklogShelf] = useState<boolean>(true);
  // Drag state
  const [draggedOrderId, setDraggedOrderId] = useState<string | null>(null);
  const [dragOverDayId, setDragOverDayId] = useState<string | null>(null);
  // Day detail inspection modal
  const [inspectingDay, setInspectingDay] = useState<{ day: CalendarDayItem; orders: WorkOrder[] } | null>(null);
  // Reschedule notification
  const [scheduleNotice, setScheduleNotice] = useState<string | null>(null);

  const showNotice = (msg: string) => {
    setScheduleNotice(msg);
    setTimeout(() => setScheduleNotice(null), 4000);
  };

  // Build 35 or 42 day cells
  const monthDays = useMemo(() => {
    return buildJalaliMonthGrid(currentJy, currentJm);
  }, [currentJy, currentJm]);

  // Unique technicians list
  const technicians = useMemo(() => {
    const list = new Set<string>();
    workOrders.forEach(wo => {
      if (wo.assignedTo) list.add(wo.assignedTo.trim());
    });
    return Array.from(list);
  }, [workOrders]);

  // Map each work order to its dates and keys
  const ordersWithDates = useMemo(() => {
    return workOrders.map(wo => {
      const parsed = parseWorkOrderDate(wo.dueDate);
      return {
        order: wo,
        parsed
      };
    });
  }, [workOrders]);

  // Filtered orders map by Jalali formatted date ("YYYY/MM/DD") and ISO date ("YYYY-MM-DD")
  const { dateToOrdersMap, backlogOrders } = useMemo(() => {
    const map = new Map<string, WorkOrder[]>();
    const backlog: WorkOrder[] = [];

    ordersWithDates.forEach(({ order, parsed }) => {
      // General filters
      const matchesSearch = 
        !searchQuery ||
        order.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
        order.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        order.machineName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (order.assignedTo || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        order.requestedBy.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesStatus = selectedStatus === 'all' || order.status === selectedStatus;
      const matchesPriority = selectedPriority === 'all' || order.priority === selectedPriority;
      const matchesTech = selectedTechnician === 'all' || (order.assignedTo || '').trim() === selectedTechnician;

      if (!matchesSearch || !matchesStatus || !matchesPriority || !matchesTech) {
        return;
      }

      if (!parsed) {
        backlog.push(order);
        return;
      }

      // Add to both jalaliKey and iso for robust lookups
      const jalaliKey = parsed.jalaliKey;
      const isoKey = parsed.iso;

      if (!map.has(jalaliKey)) map.set(jalaliKey, []);
      map.get(jalaliKey)!.push(order);

      if (isoKey !== jalaliKey) {
        if (!map.has(isoKey)) map.set(isoKey, []);
        map.get(isoKey)!.push(order);
      }
    });

    return { dateToOrdersMap: map, backlogOrders: backlog };
  }, [ordersWithDates, searchQuery, selectedStatus, selectedPriority, selectedTechnician]);

  // Month Navigation
  const handlePrevMonth = () => {
    if (currentJm === 1) {
      setCurrentJm(12);
      setCurrentJy(prev => prev - 1);
    } else {
      setCurrentJm(prev => prev - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentJm === 12) {
      setCurrentJm(1);
      setCurrentJy(prev => prev + 1);
    } else {
      setCurrentJm(prev => prev + 1);
    }
  };

  const handleGoToToday = () => {
    const today = gregorianToJalali(new Date());
    setCurrentJy(today.jy);
    setCurrentJm(today.jm);
  };

  // DRAG AND DROP HANDLERS
  const handleDragStart = (e: React.DragEvent, order: WorkOrder) => {
    e.dataTransfer.setData('text/plain', order.id);
    e.dataTransfer.effectAllowed = 'move';
    setDraggedOrderId(order.id);
  };

  const handleDragEnd = () => {
    setDraggedOrderId(null);
    setDragOverDayId(null);
  };

  const handleDragOverCell = (e: React.DragEvent, day: CalendarDayItem) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverDayId !== day.id) {
      setDragOverDayId(day.id);
    }
  };

  const handleDragLeaveCell = (e: React.DragEvent, day: CalendarDayItem) => {
    e.preventDefault();
    if (dragOverDayId === day.id) {
      setDragOverDayId(null);
    }
  };

  const handleDropOnDay = (e: React.DragEvent, day: CalendarDayItem) => {
    e.preventDefault();
    setDragOverDayId(null);
    const orderId = e.dataTransfer.getData('text/plain') || draggedOrderId;
    if (!orderId) return;

    const targetOrder = workOrders.find(wo => wo.id === orderId);
    if (!targetOrder) return;

    // Save target date as standard ISO date "YYYY-MM-DD"
    onUpdateOrder(orderId, {
      dueDate: day.isoDate
    });

    setDraggedOrderId(null);
    showNotice(
      `دستور کار ${targetOrder.code} با موفقیت به تاریخ ${toPersianDigits(day.jd)} ${JALALI_MONTH_NAMES[day.jm - 1]} (${day.isoDate}) زمان‌بندی شد.`
    );
  };

  // Workload statistics for this month
  const monthStats = useMemo(() => {
    let total = 0;
    let critical = 0;
    let completed = 0;
    let busyDays = 0;

    monthDays.forEach(day => {
      if (!day.isCurrentMonth) return;
      const list = dateToOrdersMap.get(day.jalaliFormatted) || dateToOrdersMap.get(day.isoDate) || [];
      // Deduplicate if needed
      const unique = Array.from(new Set(list.map(o => o.id)));
      if (unique.length > 0) busyDays++;
      total += unique.length;
      list.forEach(o => {
        if (o.priority === 'critical') critical++;
        if (o.status === 'completed') completed++;
      });
    });

    return { total, critical, completed, busyDays };
  }, [monthDays, dateToOrdersMap]);

  // Helper for priority color accents
  const getPriorityBadge = (p: WorkOrder['priority']) => {
    switch (p) {
      case 'critical':
        return { bg: 'bg-rose-50 text-rose-700 border-rose-200', dot: 'bg-rose-600', label: 'بحرانی' };
      case 'high':
        return { bg: 'bg-amber-50 text-amber-700 border-amber-200', dot: 'bg-amber-600', label: 'بالا' };
      case 'medium':
        return { bg: 'bg-blue-50 text-blue-700 border-blue-200', dot: 'bg-blue-600', label: 'متوسط' };
      default:
        return { bg: 'bg-emerald-50 text-emerald-700 border-emerald-200', dot: 'bg-emerald-600', label: 'عادی' };
    }
  };

  const getStatusBadge = (status: WorkOrder['status']) => {
    switch (status) {
      case 'completed':
        return { text: 'تکمیل شده', color: 'text-emerald-700 bg-emerald-50' };
      case 'in_progress':
        return { text: 'در اقدام', color: 'text-blue-700 bg-blue-50' };
      case 'assigned':
        return { text: 'ارجاع شده', color: 'text-indigo-700 bg-indigo-50' };
      default:
        return { text: 'در صف بررسی', color: 'text-amber-700 bg-amber-50' };
    }
  };

  return (
    <div className="space-y-4">
      {/* Toast Notice */}
      {scheduleNotice && (
        <div className="fixed bottom-6 left-6 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-2xl flex items-center gap-3 border border-slate-700 animate-in fade-in slide-in-from-bottom duration-300">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0" />
          <span className="text-xs font-semibold">{scheduleNotice}</span>
        </div>
      )}

      {/* Top Calendar Toolbar */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-4 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        {/* Month & Year Navigation */}
        <div className="flex items-center gap-3">
          <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
            <button
              onClick={handlePrevMonth}
              className="p-1.5 hover:bg-white text-slate-700 rounded-lg transition-colors cursor-pointer"
              title="ماه قبل"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              onClick={handleGoToToday}
              className="px-3 py-1 text-xs font-bold text-slate-700 hover:bg-white rounded-lg transition-colors cursor-pointer"
            >
              امروز
            </button>
            <button
              onClick={handleNextMonth}
              className="p-1.5 hover:bg-white text-slate-700 rounded-lg transition-colors cursor-pointer"
              title="ماه بعد"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>

          <div>
            <div className="flex items-center gap-2">
              <CalendarIcon className="w-5 h-5 text-indigo-600" />
              <h3 className="text-base font-bold text-slate-900">
                {JALALI_MONTH_NAMES[currentJm - 1]} {toPersianDigits(currentJy)}
              </h3>
            </div>
            <p className="text-[11px] text-slate-400 font-sans mt-0.5">
              {/* Approximated Gregorian span */}
              تقویم زمان‌بندی تعمیرات پیشگیرانه و بار کاری شیفت‌ها
            </p>
          </div>
        </div>

        {/* Month KPI Metrics */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className="bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-lg flex items-center gap-2">
            <span className="text-slate-500">کل دستور کارها:</span>
            <span className="font-bold text-slate-900 font-mono text-sm">{monthStats.total}</span>
          </div>

          <div className="bg-rose-50 border border-rose-200 px-3 py-1.5 rounded-lg flex items-center gap-2 text-rose-700">
            <ShieldAlert className="w-3.5 h-3.5 text-rose-600" />
            <span>بحرانی / توقف خط:</span>
            <span className="font-bold font-mono text-sm">{monthStats.critical}</span>
          </div>

          <div className="bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-lg flex items-center gap-2 text-emerald-700">
            <Check className="w-3.5 h-3.5 text-emerald-600" />
            <span>تکمیل شده:</span>
            <span className="font-bold font-mono text-sm">{monthStats.completed}</span>
          </div>
        </div>

        {/* Technician Filter & Backlog Shelf Toggle */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 px-2.5 py-1.5 rounded-lg text-xs">
            <User className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={selectedTechnician}
              onChange={(e) => setSelectedTechnician(e.target.value)}
              className="bg-transparent text-slate-700 font-medium focus:outline-none cursor-pointer"
            >
              <option value="all">همه تکنسین‌ها (تیم کامل)</option>
              {technicians.map(t => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>

          <button
            onClick={() => setShowBacklogShelf(!showBacklogShelf)}
            className={cn(
              "px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer border",
              showBacklogShelf
                ? "bg-indigo-50 border-indigo-200 text-indigo-700 font-bold"
                : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
            )}
            title="نمایش یا پنهان‌سازی میز کارهای بدون تاریخ جهت کشیدن و رها کردن روی روزها"
          >
            <Layers className="w-3.5 h-3.5" />
            <span>میز برنامه‌ریزی ({backlogOrders.length})</span>
          </button>
        </div>
      </div>

      {/* Unscheduled / Backlog Shelf (Drag source) */}
      {showBacklogShelf && (
        <div className="bg-gradient-to-r from-slate-900 to-indigo-950 text-white rounded-xl p-4 shadow-md border border-indigo-900/50">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4 text-amber-400" />
              <h4 className="text-xs font-bold text-white">
                میز کارهای بدون تاریخ یا در انتظار تعیین نوبت (Backlog Scheduling Shelf)
              </h4>
              <span className="text-[10px] bg-indigo-500/30 text-indigo-200 px-2 py-0.5 rounded-full font-mono">
                {backlogOrders.length} دستور کار آماده زمان‌بندی
              </span>
            </div>
            <span className="text-[11px] text-slate-300">
              💡 برای زمان‌بندی، هر کارت را با ماوس بکشید و روی روز مورد نظر در تقویم پایین رها کنید.
            </span>
          </div>

          {backlogOrders.length === 0 ? (
            <div className="text-center py-4 text-slate-400 text-xs border border-dashed border-slate-700 rounded-lg bg-slate-800/40">
              تمام دستور کارهای فیلترشده دارای تاریخ مشخص هستند و در تقویم زیر جانمایی شده‌اند.
            </div>
          ) : (
            <div className="flex items-center gap-3 overflow-x-auto pb-2 scrollbar-thin">
              {backlogOrders.map(order => {
                const p = getPriorityBadge(order.priority);
                return (
                  <div
                    key={order.id}
                    draggable
                    onDragStart={(e) => handleDragStart(e, order)}
                    onDragEnd={handleDragEnd}
                    className="min-w-[240px] max-w-[260px] bg-slate-800 hover:bg-slate-700/90 border border-slate-700 rounded-lg p-3 text-xs shrink-0 cursor-grab active:cursor-grabbing transition-all shadow-sm group hover:border-indigo-400 hover:scale-[1.02]"
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="font-mono font-bold text-indigo-300 text-[11px] flex items-center gap-1">
                        <GripVertical className="w-3.5 h-3.5 text-slate-400 group-hover:text-indigo-300" />
                        {order.code}
                      </span>
                      <span className={cn("px-1.5 py-0.5 rounded text-[10px] font-bold border", p.bg)}>
                        {p.label}
                      </span>
                    </div>
                    <div className="font-semibold text-white truncate text-xs mb-1" title={order.title}>
                      {order.title}
                    </div>
                    <div className="text-[11px] text-slate-300 truncate mb-1">
                      {order.machineName}
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1.5 border-t border-slate-700">
                      <span>تکنسین: {order.assignedTo || 'نامشخص'}</span>
                      <button
                        onClick={() => onOpenAction(order, 'details')}
                        className="text-indigo-300 hover:text-white"
                      >
                        جزئیات
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Calendar Grid Container */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        {/* Day of Week Headers */}
        <div className="grid grid-cols-7 bg-slate-100 border-b border-slate-200 text-center text-xs font-bold text-slate-700 py-2.5">
          {PERSIAN_WEEK_DAYS.map(pwd => (
            <div key={pwd.key} className={cn("flex flex-col items-center", pwd.isWeekend && "text-rose-600 font-extrabold")}>
              <span>{pwd.name}</span>
              <span className="text-[10px] font-normal text-slate-400">{pwd.key.toUpperCase()}</span>
            </div>
          ))}
        </div>

        {/* Month Day Cells (7 columns) */}
        <div className="grid grid-cols-7 divide-x divide-y divide-slate-200 bg-slate-200">
          {monthDays.map(day => {
            // Retrieve orders for this day
            const dayOrdersList = dateToOrdersMap.get(day.jalaliFormatted) || dateToOrdersMap.get(day.isoDate) || [];
            // Deduplicate in case both keys matched
            const seen = new Set<string>();
            const dayOrders = dayOrdersList.filter(o => {
              if (seen.has(o.id)) return false;
              seen.add(o.id);
              return true;
            });

            const isDragOver = dragOverDayId === day.id;
            const taskCount = dayOrders.length;

            // Workload categorization for scheduling balance
            let workloadLevel: 'free' | 'light' | 'moderate' | 'heavy' = 'free';
            if (taskCount >= 5) workloadLevel = 'heavy';
            else if (taskCount >= 3) workloadLevel = 'moderate';
            else if (taskCount >= 1) workloadLevel = 'light';

            return (
              <div
                key={day.id}
                onDragOver={(e) => handleDragOverCell(e, day)}
                onDragLeave={(e) => handleDragLeaveCell(e, day)}
                onDrop={(e) => handleDropOnDay(e, day)}
                className={cn(
                  "min-h-[145px] p-2 flex flex-col transition-all relative group bg-white",
                  !day.isCurrentMonth && "bg-slate-50/60 opacity-60 text-slate-400",
                  day.isFriday && "bg-slate-50/40",
                  day.isToday && "ring-2 ring-indigo-500 ring-inset bg-indigo-50/15",
                  isDragOver && "bg-indigo-100/70 border-2 border-dashed border-indigo-600 scale-[1.01] z-10 shadow-lg"
                )}
              >
                {/* Day Header Inside Cell */}
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={cn(
                        "w-6 h-6 flex items-center justify-center text-xs font-bold rounded-full transition-transform",
                        day.isToday 
                          ? "bg-indigo-600 text-white shadow-xs" 
                          : day.isFriday 
                            ? "text-rose-600 font-extrabold" 
                            : "text-slate-800 group-hover:scale-110"
                      )}
                    >
                      {toPersianDigits(day.jd)}
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono">
                      {day.gd} {GREGORIAN_MONTH_NAMES_FA[day.gm - 1]?.slice(0, 4)}
                    </span>
                  </div>

                  {/* Workload Indicator Badge */}
                  <div className="flex items-center gap-1">
                    {workloadLevel === 'heavy' && (
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 bg-rose-100 text-rose-800 rounded text-[9px] font-bold border border-rose-300 animate-pulse" title="تراکم کاری بالا در این شیفت">
                        <Flame className="w-2.5 h-2.5 text-rose-600" />
                        {taskCount} کار
                      </span>
                    )}
                    {workloadLevel === 'moderate' && (
                      <span className="px-1.5 py-0.2 bg-amber-100 text-amber-800 rounded text-[9px] font-bold" title="بار کاری متوسط">
                        {taskCount} کار
                      </span>
                    )}
                    {workloadLevel === 'light' && (
                      <span className="px-1 py-0.2 bg-slate-100 text-slate-600 rounded text-[9px] font-mono">
                        {taskCount}
                      </span>
                    )}

                    {/* Quick Add Button on Day Hover */}
                    <button
                      onClick={() => onOpenNewOrderForDate(day.isoDate, day.jalaliFormatted)}
                      className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-indigo-600 hover:bg-slate-100 rounded transition-all cursor-pointer"
                      title="ثبت دستور کار جدید در این روز"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                {/* Drop Zone Visual Banner */}
                {isDragOver && (
                  <div className="absolute inset-0 bg-indigo-600/90 text-white flex flex-col items-center justify-center p-2 text-center rounded z-20 animate-in fade-in duration-150">
                    <CalendarIcon className="w-6 h-6 animate-bounce mb-1 text-indigo-200" />
                    <span className="font-bold text-xs">رها کنید برای انتقال</span>
                    <span className="text-[11px] text-indigo-200">
                      {toPersianDigits(day.jd)} {JALALI_MONTH_NAMES[day.jm - 1]}
                    </span>
                  </div>
                )}

                {/* Task Cards Container */}
                <div className="flex-1 space-y-1 overflow-y-auto max-h-[110px] scrollbar-none">
                  {dayOrders.slice(0, 3).map(order => {
                    const p = getPriorityBadge(order.priority);
                    const s = getStatusBadge(order.status);
                    const isBeingDragged = draggedOrderId === order.id;

                    return (
                      <div
                        key={order.id}
                        draggable
                        onDragStart={(e) => handleDragStart(e, order)}
                        onDragEnd={handleDragEnd}
                        onClick={() => onOpenAction(order, 'details')}
                        className={cn(
                          "p-1.5 rounded-md border text-[11px] transition-all cursor-grab active:cursor-grabbing hover:shadow-md relative group/card",
                          isBeingDragged ? "opacity-30 border-indigo-400 bg-indigo-50" : "bg-white border-slate-200 hover:border-indigo-300"
                        )}
                        title="برای تغییر تاریخ به روزی دیگر، این کارت را بکشید و رها کنید (Drag & Drop)"
                      >
                        <div className="flex items-center justify-between gap-1">
                          <div className="flex items-center gap-1 min-w-0">
                            <span className={cn("w-1.5 h-1.5 rounded-full flex-shrink-0", p.dot)} />
                            <span className="font-mono font-bold text-[10px] text-slate-800 truncate">
                              {order.code}
                            </span>
                          </div>
                          <GripVertical className="w-3 h-3 text-slate-300 group-hover/card:text-indigo-600 flex-shrink-0" />
                        </div>

                        <div className="text-[10px] font-medium text-slate-700 truncate mt-0.5">
                          {order.title}
                        </div>

                        <div className="flex items-center justify-between text-[9px] text-slate-500 mt-1 pt-1 border-t border-slate-100">
                          <span className="truncate max-w-[65px]">{order.assignedTo || 'تخصیص‌نیافته'}</span>
                          <span className={cn("px-1 rounded", s.color)}>{s.text}</span>
                        </div>
                      </div>
                    );
                  })}

                  {/* Show more button if > 3 orders */}
                  {dayOrders.length > 3 && (
                    <button
                      onClick={() => setInspectingDay({ day, orders: dayOrders })}
                      className="w-full py-1 text-[10px] text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded font-bold transition-colors cursor-pointer text-center"
                    >
                      + {toPersianDigits(dayOrders.length - 3)} کار دیگر (مشاهده همه)
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Day Inspection Modal (Opens when user clicks "+ N کار دیگر") */}
      {inspectingDay && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden border border-slate-200 flex flex-col max-h-[85vh]">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <CalendarIcon className="w-5 h-5 text-indigo-400" />
                <div>
                  <h3 className="font-bold text-sm">
                    دستور کارهای {toPersianDigits(inspectingDay.day.jd)} {JALALI_MONTH_NAMES[inspectingDay.day.jm - 1]} {toPersianDigits(inspectingDay.day.jy)}
                  </h3>
                  <span className="text-[11px] text-slate-400 font-mono">
                    تاریخ میلادی: {inspectingDay.day.isoDate} • {inspectingDay.orders.length} دستور کار
                  </span>
                </div>
              </div>
              <button
                onClick={() => setInspectingDay(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-3 flex-1">
              <div className="flex items-center justify-between text-xs pb-2 border-b border-slate-200">
                <span className="text-slate-600">
                  جهت تغییر تاریخ یا تکنسین هر کار، روی گزینه ویرایش یا ارجاع کلیک نمایید.
                </span>
                <button
                  onClick={() => {
                    const d = inspectingDay.day;
                    setInspectingDay(null);
                    onOpenNewOrderForDate(d.isoDate, d.jalaliFormatted);
                  }}
                  className="px-2.5 py-1 bg-indigo-600 text-white rounded text-xs font-bold hover:bg-indigo-700 transition-colors flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  کار جدید در این روز
                </button>
              </div>

              {inspectingDay.orders.map(order => {
                const p = getPriorityBadge(order.priority);
                const s = getStatusBadge(order.status);

                return (
                  <div key={order.id} className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-indigo-600">{order.code}</span>
                        <span className={cn("px-2 py-0.5 rounded text-[10px] font-bold border", p.bg)}>
                          {p.label}
                        </span>
                      </div>
                      <span className={cn("px-2 py-0.5 rounded text-[10px] font-semibold", s.color)}>
                        {s.text}
                      </span>
                    </div>

                    <div className="font-bold text-slate-900 text-sm">{order.title}</div>
                    <div className="text-slate-500 text-[11px] flex items-center gap-3">
                      <span>دستگاه: <strong>{order.machineName}</strong></span>
                      <span>تکنسین: <strong>{order.assignedTo || 'تخصیص‌نیافته'}</strong></span>
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
                      <button
                        onClick={() => {
                          setInspectingDay(null);
                          onOpenAction(order, 'details');
                        }}
                        className="px-2.5 py-1 bg-white border border-slate-200 text-slate-700 rounded hover:bg-slate-100 font-semibold cursor-pointer"
                      >
                        مشاهده جزئیات
                      </button>
                      <button
                        onClick={() => {
                          setInspectingDay(null);
                          onOpenAction(order, 'edit');
                        }}
                        className="px-2.5 py-1 bg-indigo-50 border border-indigo-200 text-indigo-700 rounded hover:bg-indigo-100 font-semibold cursor-pointer"
                      >
                        ویرایش زمان / شیفت
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end">
              <button
                onClick={() => setInspectingDay(null)}
                className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-lg text-xs font-bold transition-colors cursor-pointer"
              >
                بستن
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
