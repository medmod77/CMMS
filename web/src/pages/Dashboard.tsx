import React, { useState } from "react";
import { useMachines } from "../context/MachineContext";
import { useCMMS } from "../context/CMMSContext";
import { 
  AlertTriangle, Clock, Factory, ShieldAlert, ShieldCheck, MapPin, 
  Layers, Wrench, PieChart as PieChartIcon, CheckCircle2, Boxes, 
  ClipboardList, Gauge, BookOpen, ArrowLeft, ScanLine, Camera
} from "lucide-react";
import { isBefore, parseISO, addDays, isValid, isAfter, differenceInDays, addMonths } from "date-fns";
import { cn } from "../lib/utils";
import { Link } from "react-router-dom";
import { MachineQRScannerModal } from "../components/MachineQRScannerModal";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
  AreaChart,
  Area
} from "recharts";

function getMachineCategory(name: string, location: string): string {
  const text = (name + ' ' + location).toLowerCase();
  if (text.includes('پرس') || text.includes('ضربه‌ای') || text.includes('کشش') || text.includes('تشدید')) return 'پرس‌های هیدرولیک و ضربه‌ای';
  if (text.includes('اره') || text.includes('برش') || text.includes('پلاسما') || text.includes('کاستو') || text.includes('طالاری')) return 'اره‌ها و خطوط برش';
  if (text.includes('فرم') || text.includes('شکل') || text.includes('زانو') || text.includes('کارلووس') || text.includes('راینزلی') || text.includes('اکسپندر') || text.includes('اکسترود')) return 'خطوط شکل‌دهی و فورج';
  if (text.includes('کوره') || text.includes('حرارت') || text.includes('نرمال') || text.includes('القائ') || text.includes('تنش')) return 'کوره‌ها و عملیات حرارتی';
  if (text.includes('کوانتومتر') || text.includes('تست') || text.includes('شارپی') || text.includes('سختی') || text.includes('آزمایشگاه') || text.includes('میکروسکوپ')) return 'تجهیزات تست و آزمایشگاه';
  if (text.includes('کمپرسور') || text.includes('تاسیسات') || text.includes('جرثقیل') || text.includes('لیفتراک')) return 'تاسیسات و تجهیزات جانبی';
  return 'ماشین‌آلات عمومی و کارگاهی';
}

function getStandardLocation(location: string, name: string): string {
  const text = (location + ' ' + name).toLowerCase();
  if (text.includes('برش') || text.includes('اره')) return 'سالن برش';
  if (text.includes('پرس') || text.includes('سه راهی') || text.includes('کشش')) return 'سالن پرس و فرم‌دهی';
  if (text.includes('زانو') || text.includes('شکل') || text.includes('فورج') || text.includes('لوله')) return 'سالن شکل‌دهی و فورج';
  if (text.includes('حرارت') || text.includes('کوره') || text.includes('تنش')) return 'سالن عملیات حرارتی';
  if (text.includes('آزمایشگاه') || text.includes('کوانتومتر') || text.includes('qc') || text.includes('کنترل')) return 'آزمایشگاه متالورژی';
  if (text.includes('تاسیسات') || text.includes('کمپرسور') || text.includes('پشت ساختمان')) return 'محوطه تاسیسات کارخانه';
  return 'سالن تولید و مونتاژ';
}

export default function Dashboard() {
  const { machines } = useMachines();
  const { 
    spareParts, 
    criticalStockCount, 
    pendingWorkOrdersCount, 
    workOrders, 
    operatingHours 
  } = useCMMS();

  const [breakdownGrouping, setBreakdownGrouping] = useState<'location' | 'machineType'>('location');
  const [showQRScanner, setShowQRScanner] = useState(false);

  const allConsumables = machines.flatMap(m => 
    m.consumables.map(c => ({ ...c, machineName: m.name, machineId: m.id }))
  );

  const today = new Date();
  
  // Calculate stats for Pie Chart
  let overdueCount = 0;
  let warningCount = 0;
  let healthyCount = 0;

  const validConsumables = allConsumables.filter(c => c.nextReplacementDate && isValid(parseISO(c.nextReplacementDate)));

  validConsumables.forEach(c => {
    const nextDate = parseISO(c.nextReplacementDate!);
    if (isBefore(nextDate, today)) {
      overdueCount++;
    } else if (isBefore(nextDate, addDays(today, 30))) {
      warningCount++;
    } else {
      healthyCount++;
    }
  });

  const pieData = [
    { name: 'نیازمند تعویض (گذشته)', value: overdueCount, color: '#ef4444' }, // rose-500
    { name: 'هشدار (زیر ۳۰ روز)', value: warningCount, color: '#f59e0b' },    // amber-500
    { name: 'سالم (بیش از ۳۰ روز)', value: healthyCount, color: '#10b981' }, // emerald-500
  ];

  // Calculate stats for Bar Chart (Days Remaining)
  const barData = validConsumables
    .map(c => {
      const nextDate = parseISO(c.nextReplacementDate!);
      return {
        name: `${c.machineName} - ${c.materialType.substring(0, 15)}...`,
        fullName: `${c.machineName} - ${c.materialType}`,
        daysRemaining: differenceInDays(nextDate, today),
        isOverdue: isBefore(nextDate, today)
      };
    })
    .sort((a, b) => a.daysRemaining - b.daysRemaining)
    .slice(0, 7); // Top 7 most urgent

  const upcomingMaintenance = allConsumables.filter(c => {
    if (!c.nextReplacementDate) return false;
    const nextDate = parseISO(c.nextReplacementDate);
    if (!isValid(nextDate)) return false;
    const in30Days = addDays(today, 30);
    return isBefore(nextDate, in30Days);
  }).sort((a, b) => {
    return parseISO(a.nextReplacementDate!).getTime() - parseISO(b.nextReplacementDate!).getTime();
  });

  const criticalIssues = upcomingMaintenance.filter(item => {
    const nextDate = parseISO(item.nextReplacementDate!);
    return isBefore(nextDate, addDays(today, 3)); // overdue or due within 3 days
  });

  // Financial Analysis Data (Next 6 Months)
  const financialData: any[] = [];
  for (let i = 0; i < 6; i++) {
    const d = addMonths(today, i);
    const monthKey = `${d.getFullYear()}-${d.getMonth()}`;
    const label = new Intl.DateTimeFormat('fa-IR', { month: 'long', year: 'numeric' }).format(d);
    
    financialData.push({
      key: monthKey,
      label,
      predictedCost: 0,
    });
  }

  validConsumables.forEach(c => {
    if (c.nextReplacementDate && c.estimatedCost) {
      const d = parseISO(c.nextReplacementDate);
      if (isBefore(d, today) && !c.lastReplaced) {
        // If it's overdue and hasn't been replaced, count it towards the current month
        financialData[0].predictedCost += c.estimatedCost;
      } else {
        const monthKey = `${d.getFullYear()}-${d.getMonth()}`;
        const dataPoint = financialData.find(f => f.key === monthKey);
        if (dataPoint) {
          dataPoint.predictedCost += c.estimatedCost;
        }
      }
    }
  });

  // Daily Inspection Analytics
  const machinesWithInspectionIssues = machines.filter(m => {
    const latest = (m.dailyChecklists || [])[0];
    return latest && (latest.overallStatus === 'critical' || latest.overallStatus === 'needs_attention');
  });

  // Breakdown Incident Extraction & Categorization for Recharts Pie Chart
  const breakdownIncidents: Array<{
    id: string;
    machineId: string;
    machineName: string;
    machineCode: string;
    location: string;
    machineType: string;
    description: string;
    date: string;
    cost?: number;
  }> = [];

  machines.forEach((m) => {
    const loc = getStandardLocation(m.generalSpecs?.location || '', m.name);
    const type = getMachineCategory(m.name, m.generalSpecs?.location || '');

    // 1. Maintenance records
    (m.maintenanceHistory || []).forEach((hist) => {
      if (hist.type === 'breakdown' || (!hist.type && hist.status === 'completed')) {
        breakdownIncidents.push({
          id: hist.id,
          machineId: m.id,
          machineName: m.name,
          machineCode: m.code,
          location: loc,
          machineType: type,
          description: hist.description,
          date: hist.date,
          cost: hist.cost,
        });
      }
    });

    // 2. Checklists indicating issues or stoppage
    (m.dailyChecklists || []).forEach((chk) => {
      if (chk.overallStatus === 'critical' || chk.overallStatus === 'needs_attention') {
        breakdownIncidents.push({
          id: chk.id,
          machineId: m.id,
          machineName: m.name,
          machineCode: m.code,
          location: loc,
          machineType: type,
          description: chk.notes || (chk.overallStatus === 'critical' ? 'توقف اضطراری اعلامی در شیفت' : 'گزارش عیب در بازرسی روزانه'),
          date: chk.date,
        });
      }
    });
  });

  const totalBreakdowns = breakdownIncidents.length;
  const groupCounts: Record<string, number> = {};
  const groupCosts: Record<string, number> = {};

  breakdownIncidents.forEach((item) => {
    const key = breakdownGrouping === 'location' ? item.location : item.machineType;
    groupCounts[key] = (groupCounts[key] || 0) + 1;
    if (item.cost) {
      groupCosts[key] = (groupCosts[key] || 0) + item.cost;
    }
  });

  const BREAKDOWN_COLORS = [
    '#f43f5e', // rose-500
    '#3b82f6', // blue-500
    '#8b5cf6', // violet-500
    '#f59e0b', // amber-500
    '#10b981', // emerald-500
    '#06b6d4', // cyan-500
    '#ec4899', // pink-500
    '#64748b', // slate-500
  ];

  const breakdownPieData = Object.entries(groupCounts)
    .map(([name, count], index) => {
      const percentage = totalBreakdowns > 0 ? Math.round((count / totalBreakdowns) * 100) : 0;
      return {
        name,
        value: count,
        percentage,
        cost: groupCosts[name] || 0,
        color: BREAKDOWN_COLORS[index % BREAKDOWN_COLORS.length],
      };
    })
    .sort((a, b) => b.value - a.value);

  const highestBreakdownGroup = breakdownPieData[0] || null;

  return (
    <div className="space-y-6">
      {/* Operator Inspection Warning Banner (Preventing Negligence) */}
      {machinesWithInspectionIssues.length > 0 && (
        <div className="bg-amber-50 border-r-4 border-amber-500 p-4 rounded-xl shadow-sm border border-amber-200/60">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-amber-100 rounded-lg text-amber-700 flex-shrink-0">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <div className="flex-1">
              <h3 className="text-sm font-bold text-amber-900">
                هشدارهای ثبت شده در بازرسی روزانه اپراتورها ({machinesWithInspectionIssues.length} دستگاه)
              </h3>
              <p className="text-xs text-amber-800 mt-0.5">
                اپراتورهای شیفت در آخرین بازرسی این دستگاه‌ها گزارش عیب، نشتی یا لرزش غیرعادی ثبت کرده‌اند:
              </p>
              <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-2 gap-2">
                {machinesWithInspectionIssues.map((m) => {
                  const check = m.dailyChecklists![0];
                  return (
                    <Link
                      key={m.id}
                      to={`/machines/${m.id}`}
                      className="p-2.5 bg-white rounded-lg border border-amber-200 hover:border-amber-400 text-xs flex items-center justify-between transition-colors shadow-sm"
                    >
                      <div>
                        <span className="font-bold text-slate-800">{m.name}</span>
                        <span className="text-slate-500 font-mono mr-1.5">({m.code})</span>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          توسط: {check.operatorName} - {check.date}
                        </div>
                      </div>
                      <span className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                        check.overallStatus === 'critical' ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800'
                      }`}>
                        {check.overallStatus === 'critical' ? 'توقف اضطراری' : 'نیازمند بررسی نت'}
                      </span>
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Critical Scheduler Alerts */}
      {criticalIssues.length > 0 && (
        <div className="bg-rose-50 border-r-4 border-rose-500 p-4 rounded-xl shadow-sm border border-rose-200/60">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-rose-100 rounded-lg text-rose-700 flex-shrink-0">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div className="flex-1">
              <h3 className="text-sm font-bold text-rose-900">
                وضعیت بحرانی سرویس‌ها ({criticalIssues.length} مورد)
              </h3>
              <div className="mt-2 text-xs text-rose-800">
                <ul className="list-disc pr-5 space-y-1">
                  {criticalIssues.map((issue, idx) => {
                    const daysRemaining = differenceInDays(parseISO(issue.nextReplacementDate!), today);
                    return (
                      <li key={idx}>
                        دستگاه <strong>{issue.machineName}</strong>: نیاز به تعویض {issue.materialType} 
                        {daysRemaining < 0 ? ` (${Math.abs(daysRemaining)} روز گذشته)` : daysRemaining === 0 ? ' (امروز)' : ` (تا ${daysRemaining} روز دیگر)`}
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">کل ماشین‌آلات</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">{machines.length}</p>
            </div>
            <div className="h-10 w-10 bg-blue-50 rounded-lg flex items-center justify-center">
              <Factory className="h-5 w-5 text-blue-600" />
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">سرویس‌های ۳۰ روز آینده</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">{upcomingMaintenance.length}</p>
            </div>
            <div className="h-10 w-10 bg-amber-50 rounded-lg flex items-center justify-center">
              <Clock className="h-5 w-5 text-amber-600" />
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">موارد نیازمند تعویض قطعه</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">{overdueCount}</p>
            </div>
            <div className="h-10 w-10 bg-rose-50 rounded-lg flex items-center justify-center">
              <AlertTriangle className="h-5 w-5 text-rose-600" />
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">هشدارهای بازرسی اپراتوری</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">{machinesWithInspectionIssues.length}</p>
            </div>
            <div className="h-10 w-10 bg-indigo-50 rounded-lg flex items-center justify-center">
              <ShieldCheck className="h-5 w-5 text-indigo-600" />
            </div>
          </div>
        </div>
      </div>

      {/* CMMS Advanced Capabilities Hub */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-2xl p-5 text-white shadow-md">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 pb-3 border-b border-slate-800">
          <div>
            <h2 className="text-sm font-bold flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-indigo-400 animate-ping" />
              مرکز کنترل و ماژول‌های یکپارچه نگهداری و تعمیرات پیشرفته (CMMS)
            </h2>
            <p className="text-[11px] text-slate-400 mt-0.5">
              دسترسی سریع به انبار قطعات یدکی، گردش کار دستور کارها، شاخص‌های قابلیت اطمینان و تحلیل ریشه‌ای
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowQRScanner(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white rounded-lg text-xs font-bold transition-all shadow-sm cursor-pointer group"
              title="اسکن دوربین برای خواندن کد QR یا پلاک دستگاه و باز کردن مستقیم شناسنامه"
            >
              <ScanLine className="w-3.5 h-3.5 group-hover:scale-110 transition-transform" />
              <span>اسکن QR پلاک (دوربین)</span>
            </button>
            <Link
              to="/kpi"
              className="inline-flex items-center gap-1 px-3 py-1.5 bg-indigo-600/80 hover:bg-indigo-600 text-white rounded-lg text-xs font-semibold transition-colors"
            >
              <Gauge className="w-3.5 h-3.5" />
              داشبورد کامل OEE
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Inventory Hub Card */}
          <Link
            to="/inventory"
            className="bg-white/10 hover:bg-white/15 backdrop-blur-xs border border-white/10 rounded-xl p-3.5 transition-all group flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-slate-200 group-hover:text-white flex items-center gap-1.5">
                  <Boxes className="w-4 h-4 text-indigo-400" />
                  انبار قطعات یدکی
                </span>
                {criticalStockCount > 0 ? (
                  <span className="text-[10px] font-bold bg-rose-500/80 text-white px-1.5 py-0.5 rounded font-mono">
                    {criticalStockCount} کسری
                  </span>
                ) : (
                  <span className="text-[10px] font-bold bg-emerald-500/30 text-emerald-300 px-1.5 py-0.5 rounded">
                    مطلوب
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-400">
                {spareParts.length} قلم کالا · کنترل نقطه سفارش و کسر خودکار قطعات
              </p>
            </div>
            <div className="flex items-center justify-between text-[10px] text-indigo-300 mt-3 pt-2 border-t border-white/10">
              <span>ورود به انبارداری</span>
              <ArrowLeft className="w-3 h-3 group-hover:-translate-x-1 transition-transform" />
            </div>
          </Link>

          {/* Work Orders Hub Card */}
          <Link
            to="/work-orders"
            className="bg-white/10 hover:bg-white/15 backdrop-blur-xs border border-white/10 rounded-xl p-3.5 transition-all group flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-slate-200 group-hover:text-white flex items-center gap-1.5">
                  <ClipboardList className="w-4 h-4 text-amber-400" />
                  دستور کارهای تعمیراتی
                </span>
                {pendingWorkOrdersCount > 0 && (
                  <span className="text-[10px] font-bold bg-amber-500/80 text-white px-1.5 py-0.5 rounded font-mono">
                    {pendingWorkOrdersCount} اقدام
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-400">
                {workOrders.length} دستور کار ثبت شده · ارجاع به تکنسین و امضای دیجیتال
              </p>
            </div>
            <div className="flex items-center justify-between text-[10px] text-amber-300 mt-3 pt-2 border-t border-white/10">
              <span>مشاهده و ارجاع کار</span>
              <ArrowLeft className="w-3 h-3 group-hover:-translate-x-1 transition-transform" />
            </div>
          </Link>

          {/* Hour Meter Hub Card */}
          <Link
            to="/operating-hours"
            className="bg-white/10 hover:bg-white/15 backdrop-blur-xs border border-white/10 rounded-xl p-3.5 transition-all group flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-slate-200 group-hover:text-white flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-emerald-400" />
                  کنتور ساعت کارکرد
                </span>
                <span className="text-[10px] font-bold bg-emerald-500/30 text-emerald-300 px-1.5 py-0.5 rounded font-mono">
                  {operatingHours.length} دستگاه
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                سرویس‌های پیشگیرانه ساعتی · تعویض روغن و گریس بر مبنای کارکرد واقعی
              </p>
            </div>
            <div className="flex items-center justify-between text-[10px] text-emerald-300 mt-3 pt-2 border-t border-white/10">
              <span>قرائت ساعت کار</span>
              <ArrowLeft className="w-3 h-3 group-hover:-translate-x-1 transition-transform" />
            </div>
          </Link>

          {/* 5-Why RCA & Knowledge Hub Card */}
          <Link
            to="/knowledge-base"
            className="bg-white/10 hover:bg-white/15 backdrop-blur-xs border border-white/10 rounded-xl p-3.5 transition-all group flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-slate-200 group-hover:text-white flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4 text-purple-400" />
                  تحلیل ۵-چرا و پایگاه دانش
                </span>
                <span className="text-[10px] font-bold bg-purple-500/30 text-purple-300 px-1.5 py-0.5 rounded font-mono">
                  RCA
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                ریشه‌یابی توقفات خط تولید · آرشیو نقشه‌های هیدرولیک و برق
              </p>
            </div>
            <div className="flex items-center justify-between text-[10px] text-purple-300 mt-3 pt-2 border-t border-white/10">
              <span>بانک تجارب و نقشه‌ها</span>
              <ArrowLeft className="w-3 h-3 group-hover:-translate-x-1 transition-transform" />
            </div>
          </Link>
        </div>
      </div>

      {/* Analytics Dashboard */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Financial Chart: Predicted Costs */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 lg:col-span-2">
          <h3 className="text-base font-medium text-slate-900 mb-6">پیش‌بینی هزینه‌های نگهداری (۶ ماه آینده)</h3>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={financialData}
                margin={{ top: 10, right: 30, left: 30, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="colorCost" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#4f46e5" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis 
                  dataKey="label" 
                  tick={{ fontSize: 12, fontFamily: 'Vazirmatn, sans-serif' }}
                />
                <YAxis 
                  tickFormatter={(value) => value === 0 ? '0' : `${(value / 1000000).toFixed(1)}M`}
                  tick={{ fontSize: 12, fontFamily: 'Vazirmatn, sans-serif' }}
                />
                <RechartsTooltip 
                  formatter={(value: number) => [`${value.toLocaleString()} تومان`, 'هزینه برآوردی']}
                  contentStyle={{ fontFamily: 'Vazirmatn, sans-serif', direction: 'rtl', textAlign: 'right' }}
                />
                <Area type="monotone" dataKey="predictedCost" stroke="#4f46e5" fillOpacity={1} fill="url(#colorCost)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Failure & Breakdown Analytics (Pie Chart by Location / Machine Type) */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 lg:col-span-2">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100 mb-6">
            <div>
              <div className="flex items-center gap-2">
                <div className="p-2 bg-rose-50 text-rose-600 rounded-lg">
                  <PieChartIcon className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-slate-900">
                  تحلیل درصد خرابی‌های ثبت شده (توزیع ریشه‌ای توقفات)
                </h3>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                توزیع آماری حوادث خرابی و توقفات اضطراری خط تولید جهت برنامه‌ریزی نگهداری پیشگیرانه (PM) و کاهش توقفات ناخواسته
              </p>
            </div>

            {/* Toggle Buttons */}
            <div className="flex items-center bg-slate-100 p-1 rounded-xl self-start sm:self-auto border border-slate-200/80">
              <button
                type="button"
                onClick={() => setBreakdownGrouping('location')}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  breakdownGrouping === 'location'
                    ? 'bg-white text-indigo-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <MapPin className="w-3.5 h-3.5" />
                بر اساس محل نصب
              </button>
              <button
                type="button"
                onClick={() => setBreakdownGrouping('machineType')}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  breakdownGrouping === 'machineType'
                    ? 'bg-white text-indigo-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                بر اساس نوع دستگاه
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            {/* Pie Chart Display */}
            <div className="lg:col-span-7 h-72 w-full flex items-center justify-center">
              {breakdownPieData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={breakdownPieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={65}
                      outerRadius={95}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {breakdownPieData.map((entry, index) => (
                        <Cell key={`breakdown-cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <RechartsTooltip
                      formatter={(value: any, _name: string, props: any) => [
                        `${value} مورد خرابی (${props.payload.percentage}٪)`,
                        props.payload.name
                      ]}
                      contentStyle={{
                        fontFamily: 'Vazirmatn, sans-serif',
                        direction: 'rtl',
                        textAlign: 'right',
                        borderRadius: '0.75rem',
                        borderColor: '#e2e8f0',
                        boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
                      }}
                    />
                    <Legend wrapperStyle={{ fontFamily: 'Vazirmatn, sans-serif', fontSize: '12px' }} />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="text-center text-slate-400 py-12 text-sm">
                  هنوز داده خرابی ثبت نشده است
                </div>
              )}
            </div>

            {/* Breakdown Detail and Summary Cards */}
            <div className="lg:col-span-5 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-slate-50 border border-slate-200/70 rounded-xl p-3.5">
                  <span className="text-xs text-slate-500 block mb-1">کل خرابی‌های ثبت شده</span>
                  <span className="text-xl font-black text-slate-900 font-mono">{totalBreakdowns}</span>
                  <span className="text-xs text-slate-500 mr-1.5 font-medium">مورد</span>
                </div>
                <div className="bg-slate-50 border border-slate-200/70 rounded-xl p-3.5">
                  <span className="text-xs text-slate-500 block mb-1">بیشترین کانون خرابی</span>
                  <span className="text-sm font-bold text-rose-600 truncate block" title={highestBreakdownGroup?.name || '-'}>
                    {highestBreakdownGroup?.name || '-'}
                  </span>
                  <span className="text-xs text-slate-500 font-mono mt-0.5 block">
                    {highestBreakdownGroup ? `${highestBreakdownGroup.percentage}% از کل توقفات` : '-'}
                  </span>
                </div>
              </div>

              {/* Progress Distribution List */}
              <div className="space-y-2.5 pt-1">
                <span className="text-xs font-bold text-slate-700 block">سهم درصد تفکیکی خرابی‌ها:</span>
                <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
                  {breakdownPieData.map((item, idx) => (
                    <div key={idx} className="bg-slate-50/70 hover:bg-slate-50 border border-slate-200/60 rounded-lg p-2 text-xs transition-colors">
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center gap-2 truncate">
                          <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                          <span className="font-semibold text-slate-800 truncate">{item.name}</span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0 font-mono">
                          <span className="text-slate-500">{item.value} مورد</span>
                          <span className="font-bold text-slate-900 bg-white px-1.5 py-0.5 rounded border border-slate-200">
                            {item.percentage}٪
                          </span>
                        </div>
                      </div>
                      <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                        <div
                          className="h-1.5 rounded-full transition-all duration-500"
                          style={{ width: `${item.percentage}%`, backgroundColor: item.color }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Pie Chart: Parts Health Status */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <h3 className="text-base font-medium text-slate-900 mb-6">وضعیت سلامت مواد مصرفی و قطعات</h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={90}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <RechartsTooltip 
                  formatter={(value) => [`${value} مورد`, 'تعداد']}
                  contentStyle={{ fontFamily: 'Vazirmatn, sans-serif', direction: 'rtl', textAlign: 'right' }}
                />
                <Legend wrapperStyle={{ fontFamily: 'Vazirmatn, sans-serif' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Bar Chart: Days Remaining */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <h3 className="text-base font-medium text-slate-900 mb-6">فوری‌ترین سرویس‌ها (روز باقیمانده)</h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={barData}
                layout="vertical"
                margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} />
                <XAxis type="number" />
                <YAxis 
                  dataKey="name" 
                  type="category" 
                  width={120} 
                  tick={{ fontSize: 11, fontFamily: 'Vazirmatn, sans-serif' }}
                />
                <RechartsTooltip 
                  formatter={(value: number, name: string, props: any) => [`${value} روز`, props.payload.fullName]}
                  contentStyle={{ fontFamily: 'Vazirmatn, sans-serif', direction: 'rtl', textAlign: 'right' }}
                />
                <Bar dataKey="daysRemaining" radius={[0, 4, 4, 0]}>
                  {barData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.isOverdue ? '#ef4444' : '#f59e0b'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="px-6 py-5 border-b border-slate-200">
          <h3 className="text-base font-medium text-slate-900">لیست هشدارهای نگهداری پیش‌رو</h3>
        </div>
        <div className="divide-y divide-slate-200">
          {upcomingMaintenance.length > 0 ? (
            upcomingMaintenance.map((item, idx) => {
              const isOverdue = isBefore(parseISO(item.nextReplacementDate!), new Date());
              return (
                <div key={idx} className="px-6 py-4 flex items-center justify-between hover:bg-slate-50 transition-colors">
                  <div className="flex flex-col">
                    <span className="text-sm font-medium text-slate-900">
                      تعویض {item.materialType}
                    </span>
                    <span className="text-sm text-slate-500 mt-1">
                      دستگاه: {item.machineName}
                    </span>
                  </div>
                  <div className="flex items-center space-x-4 space-x-reverse">
                    <span className={cn(
                      "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium",
                      isOverdue ? "bg-rose-100 text-rose-800" : "bg-amber-100 text-amber-800"
                    )}>
                      تاریخ: {item.nextReplacementDate}
                    </span>
                    <Link to={`/machines/${item.machineId}`} className="text-sm text-indigo-600 hover:text-indigo-900 font-medium">
                      مشاهده
                    </Link>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="px-6 py-8 text-center text-slate-500">
              هیچ سرویس پیش‌رویی در ۳۰ روز آینده وجود ندارد.
            </div>
          )}
        </div>
      </div>

      {/* QR Scanner Camera Modal */}
      <MachineQRScannerModal
        isOpen={showQRScanner}
        onClose={() => setShowQRScanner(false)}
      />
    </div>
  );
}
