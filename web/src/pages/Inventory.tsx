import React, { useState } from 'react';
import { useCMMS } from '../context/CMMSContext';
import { useMachines } from '../context/MachineContext';
import { SparePart } from '../types';
import { 
  Boxes, AlertTriangle, ArrowDownRight, ArrowUpRight, Search, Plus, 
  FileSpreadsheet, Filter, CheckCircle2, History, Package, DollarSign,
  MapPin, Tag, Wrench, X, Edit2, Trash2
} from 'lucide-react';
import { exportSparePartsToExcel } from '../lib/exportExcel';

export default function Inventory() {
  const { 
    spareParts, 
    stockTransactions, 
    addSparePart, 
    updateSparePart, 
    deleteSparePart, 
    adjustStock 
  } = useCMMS();

  const { machines } = useMachines();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedStockFilter, setSelectedStockFilter] = useState<'all' | 'critical' | 'reorder'>('all');
  const [activeTab, setActiveTab] = useState<'inventory' | 'transactions'>('inventory');

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [adjustingPart, setAdjustingPart] = useState<SparePart | null>(null);
  const [adjustDelta, setAdjustDelta] = useState<number>(1);
  const [adjustType, setAdjustType] = useState<'in' | 'out'>('in');
  const [adjustReason, setAdjustReason] = useState('');
  const [adjustMachineId, setAdjustMachineId] = useState('');
  const [adjustTechnician, setAdjustTechnician] = useState('');

  // New Part Form state
  const [newPart, setNewPart] = useState<Omit<SparePart, 'id'>>({
    code: '',
    name: '',
    category: 'hydraulic',
    currentStock: 1,
    minStock: 2,
    maxStock: 10,
    reorderPoint: 4,
    unit: 'عدد',
    unitCost: 1000000,
    locationBin: '',
    supplier: '',
    notes: ''
  });

  // KPI Calculations
  const totalPartsCount = spareParts.length;
  const totalValuation = spareParts.reduce((acc, p) => acc + (p.currentStock * p.unitCost), 0);
  const criticalCount = spareParts.filter(p => p.currentStock <= p.minStock).length;
  const reorderCount = spareParts.filter(p => p.currentStock > p.minStock && p.currentStock <= p.reorderPoint).length;

  // Filtered Parts
  const filteredParts = spareParts.filter(p => {
    const matchesSearch = 
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.locationBin.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.supplier.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesCategory = selectedCategory === 'all' || p.category === selectedCategory;

    const matchesStock = 
      selectedStockFilter === 'all' ||
      (selectedStockFilter === 'critical' && p.currentStock <= p.minStock) ||
      (selectedStockFilter === 'reorder' && p.currentStock <= p.reorderPoint);

    return matchesSearch && matchesCategory && matchesStock;
  });

  const categoryLabels: Record<string, string> = {
    all: 'همه دسته‌ها',
    hydraulic: 'هیدرولیک',
    electrical: 'برق و اتوماسیون',
    mechanical: 'مکانیکال',
    lubricant: 'روغن و گریس',
    filter: 'فیلتر و سپراتور',
    seals: 'آب‌بندی و پکینگ',
    tools: 'ابزار و تیغه اره',
    consumable: 'مصرفی عمومی'
  };

  const handleSaveNewPart = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPart.name || !newPart.code) return;

    addSparePart(newPart);
    setShowAddModal(false);
    setNewPart({
      code: '',
      name: '',
      category: 'hydraulic',
      currentStock: 1,
      minStock: 2,
      maxStock: 10,
      reorderPoint: 4,
      unit: 'عدد',
      unitCost: 1000000,
      locationBin: '',
      supplier: '',
      notes: ''
    });
  };

  const handleAdjustStockSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustingPart || adjustDelta <= 0) return;

    const delta = adjustType === 'in' ? adjustDelta : -adjustDelta;
    const selectedMachine = machines.find(m => m.id === adjustMachineId);

    const success = adjustStock(
      adjustingPart.id,
      delta,
      adjustReason || (adjustType === 'in' ? 'خرید و ورود به انبار' : 'مصرف در تعمیرات کارخانه'),
      {
        machineId: adjustMachineId,
        machineName: selectedMachine?.name,
        technician: adjustTechnician
      }
    );

    if (!success) {
      alert('خطا: موجودی انبار کمتر از مقدار درخواستی برای خروج است!');
      return;
    }

    setAdjustingPart(null);
    setAdjustDelta(1);
    setAdjustReason('');
    setAdjustMachineId('');
    setAdjustTechnician('');
  };

  return (
    <div className="space-y-6">
      {/* Top Header & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 bg-indigo-50 text-indigo-700 rounded-lg">
              <Boxes className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">
                مدیریت انبار قطعات یدکی و مواد مصرفی
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                کنترل موجودی اقلام یدکی، نقطه سفارش مجدد، ثبت ورود/خروج و محاسبه خودکار هزینه‌های مصرفی
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => exportSparePartsToExcel(spareParts)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 text-xs font-semibold rounded-lg shadow-xs transition-colors cursor-pointer"
            title="دانلود فایل اکسل موجودی انبار و وضعیت قطعات"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            خروجی اکسل انبار
          </button>
          <button
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg shadow-xs transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            تعریف قطعه یدکی جدید
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Parts */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">تنوع اقلام تعریف شده</span>
            <Package className="w-5 h-5 text-indigo-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-1">
            <span className="text-2xl font-black text-slate-900 font-mono">{totalPartsCount}</span>
            <span className="text-xs text-slate-500">قلم کالا</span>
          </div>
          <span className="text-[11px] text-slate-400 mt-1 block">در انبار مرکزی و انبارک‌های کارگاهی</span>
        </div>

        {/* Total Value */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">ارزش کل ریالی موجودی</span>
            <DollarSign className="w-5 h-5 text-emerald-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-1">
            <span className="text-xl font-black text-slate-900 font-mono">
              {(totalValuation / 1000000).toLocaleString(undefined, { maximumFractionDigits: 1 })}
            </span>
            <span className="text-xs text-slate-500">میلیون تومان</span>
          </div>
          <span className="text-[11px] text-slate-400 mt-1 block">ارزش جاری قطعات آماده به کار</span>
        </div>

        {/* Critical Shortage Alert */}
        <div 
          onClick={() => { setSelectedStockFilter(selectedStockFilter === 'critical' ? 'all' : 'critical'); setActiveTab('inventory'); }}
          className={`bg-white rounded-xl border p-4 shadow-xs cursor-pointer transition-all ${
            criticalCount > 0 ? 'border-rose-300 bg-rose-50/20 hover:border-rose-400' : 'border-slate-200'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">کسری بحرانی (زیر حداقل)</span>
            <AlertTriangle className={`w-5 h-5 ${criticalCount > 0 ? 'text-rose-600 animate-pulse' : 'text-slate-400'}`} />
          </div>
          <div className="mt-2 flex items-baseline gap-1">
            <span className={`text-2xl font-black font-mono ${criticalCount > 0 ? 'text-rose-600' : 'text-slate-900'}`}>
              {criticalCount}
            </span>
            <span className="text-xs text-slate-500">قلم بحرانی</span>
          </div>
          <span className="text-[11px] text-rose-500 mt-1 block">ریسک توقف خط تولید در صورت مصرف</span>
        </div>

        {/* Reorder Warning */}
        <div 
          onClick={() => { setSelectedStockFilter(selectedStockFilter === 'reorder' ? 'all' : 'reorder'); setActiveTab('inventory'); }}
          className={`bg-white rounded-xl border p-4 shadow-xs cursor-pointer transition-all ${
            reorderCount > 0 ? 'border-amber-300 bg-amber-50/20 hover:border-amber-400' : 'border-slate-200'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">نیاز به سفارش مجدد</span>
            <History className="w-5 h-5 text-amber-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-1">
            <span className="text-2xl font-black text-amber-600 font-mono">{reorderCount}</span>
            <span className="text-xs text-slate-500">قلم کالا</span>
          </div>
          <span className="text-[11px] text-amber-600 mt-1 block">رسیده به نقطه سفارش برای صدور PO</span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center border-b border-slate-200 bg-white px-4 rounded-xl shadow-xs">
        <button
          onClick={() => setActiveTab('inventory')}
          className={`py-3.5 px-4 text-xs font-bold border-b-2 transition-colors cursor-pointer flex items-center gap-2 ${
            activeTab === 'inventory'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <Boxes className="w-4 h-4" />
          موجودی قطعات یدکی ({filteredParts.length})
        </button>
        <button
          onClick={() => setActiveTab('transactions')}
          className={`py-3.5 px-4 text-xs font-bold border-b-2 transition-colors cursor-pointer flex items-center gap-2 ${
            activeTab === 'transactions'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <History className="w-4 h-4" />
          تاریخچه تراکنش‌های ورود و خروج ({stockTransactions.length})
        </button>
      </div>

      {/* Main Inventory Tab Content */}
      {activeTab === 'inventory' && (
        <div className="space-y-4">
          {/* Search & Filters */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col md:flex-row gap-3 items-center justify-between">
            <div className="relative w-full md:w-80">
              <Search className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="جستجو در نام، کد کالا، قفسه یا تامین‌کننده..."
                className="w-full pl-3 pr-9 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 bg-slate-50/50"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
              {/* Category Filter */}
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
              >
                {Object.entries(categoryLabels).map(([key, label]) => (
                  <option key={key} value={key}>{label}</option>
                ))}
              </select>

              {/* Stock status filter */}
              <select
                value={selectedStockFilter}
                onChange={(e) => setSelectedStockFilter(e.target.value as any)}
                className="px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-indigo-500 font-medium"
              >
                <option value="all">همه وضعیت‌های موجودی</option>
                <option value="critical">🔴 فقط کسری بحرانی (&lt; حداقل)</option>
                <option value="reorder">🟡 نیاز به سفارش (&lt; نقطه سفارش)</option>
              </select>
            </div>
          </div>

          {/* Parts Table */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-right text-xs">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-4 py-3 font-semibold text-slate-600">کد انبار</th>
                    <th className="px-4 py-3 font-semibold text-slate-600">نام قطعه و مشخصات</th>
                    <th className="px-4 py-3 font-semibold text-slate-600">دسته‌بندی</th>
                    <th className="px-4 py-3 font-semibold text-slate-600 text-center">موجودی فعلی</th>
                    <th className="px-4 py-3 font-semibold text-slate-600">حدود کنترلی (حداقل / سفارش)</th>
                    <th className="px-4 py-3 font-semibold text-slate-600">قیمت واحد (تومان)</th>
                    <th className="px-4 py-3 font-semibold text-slate-600">موقعیت قفسه</th>
                    <th className="px-4 py-3 font-semibold text-slate-600">وضعیت انبار</th>
                    <th className="px-4 py-3 font-semibold text-slate-600 text-center">عملیات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white">
                  {filteredParts.map((part) => {
                    const isCritical = part.currentStock <= part.minStock;
                    const isReorder = !isCritical && part.currentStock <= part.reorderPoint;

                    return (
                      <tr key={part.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="px-4 py-3 whitespace-nowrap font-mono text-slate-600 font-semibold">
                          {part.code}
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-bold text-slate-900">{part.name}</div>
                          {part.notes && <div className="text-[11px] text-slate-500 truncate max-w-xs">{part.notes}</div>}
                          {part.supplier && (
                            <div className="text-[10px] text-indigo-600 mt-0.5">تامین: {part.supplier}</div>
                          )}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-slate-600">
                          {categoryLabels[part.category] || part.category}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-center">
                          <span className={`text-base font-black font-mono px-2 py-0.5 rounded ${
                            isCritical ? 'bg-rose-100 text-rose-700' :
                            isReorder ? 'bg-amber-100 text-amber-800' :
                            'text-slate-800'
                          }`}>
                            {part.currentStock} {part.unit}
                          </span>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap font-mono text-slate-500">
                          حداقل: <span className="text-rose-600 font-bold">{part.minStock}</span> / سفارش: <span className="text-amber-600 font-bold">{part.reorderPoint}</span>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap font-mono font-medium text-slate-700">
                          {part.unitCost != null ? part.unitCost.toLocaleString() : '-'}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-slate-600">
                          <div className="flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-slate-400" />
                            <span>{part.locationBin || '-'}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          {isCritical ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
                              <AlertTriangle className="w-3 h-3 text-rose-600" />
                              کسری بحرانی
                            </span>
                          ) : isReorder ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                              نیاز به سفارش
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                              موجودی مطلوب
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              onClick={() => { setAdjustingPart(part); setAdjustType('in'); }}
                              className="px-2 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded font-semibold text-[11px] transition-colors cursor-pointer"
                              title="ورود کالا به انبار"
                            >
                              + ورود
                            </button>
                            <button
                              onClick={() => { setAdjustingPart(part); setAdjustType('out'); }}
                              className="px-2 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded font-semibold text-[11px] transition-colors cursor-pointer"
                              title="صدور قطعه جهت مصرف در خط تولید"
                            >
                              - خروج
                            </button>
                            <button
                              onClick={() => {
                                if (confirm(`آیا از حذف قطعه "${part.name}" از لیست انبار اطمینان دارید؟`)) {
                                  deleteSparePart(part.id);
                                }
                              }}
                              className="p-1 text-slate-400 hover:text-rose-600 transition-colors"
                              title="حذف قطعه"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {filteredParts.length === 0 && (
                    <tr>
                      <td colSpan={9} className="px-4 py-10 text-center text-slate-400">
                        هیچ قطعه‌ای با این فیلتر یا عبارت جستجو یافت نشد
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Transactions Tab Content */}
      {activeTab === 'transactions' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between">
            <h3 className="text-xs font-bold text-slate-800">
              دفتر ثبت مکانیزه تراکنش‌های ورودی و خروجی انبار قطعات کارخانه
            </h3>
            <span className="text-[11px] text-slate-500 font-mono">
              تعداد تراکنش‌ها: {stockTransactions.length}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-right text-xs">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-4 py-3 font-semibold text-slate-600">تاریخ</th>
                  <th className="px-4 py-3 font-semibold text-slate-600">نوع تراکنش</th>
                  <th className="px-4 py-3 font-semibold text-slate-600">نام قطعه</th>
                  <th className="px-4 py-3 font-semibold text-slate-600 text-center">تعداد</th>
                  <th className="px-4 py-3 font-semibold text-slate-600">هزینه کل (تومان)</th>
                  <th className="px-4 py-3 font-semibold text-slate-600">دستگاه مقصد / سالن</th>
                  <th className="px-4 py-3 font-semibold text-slate-600">مسئول / تحویل‌گیرنده</th>
                  <th className="px-4 py-3 font-semibold text-slate-600">توضیحات و علت</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                {stockTransactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-4 py-3 whitespace-nowrap font-mono text-slate-600">{tx.date}</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {tx.type === 'in' ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded font-bold">
                          <ArrowDownRight className="w-3.5 h-3.5 text-emerald-600" />
                          ورود به انبار
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-rose-700 bg-rose-50 px-2 py-0.5 rounded font-bold">
                          <ArrowUpRight className="w-3.5 h-3.5 text-rose-600" />
                          خروج برای تعمیرات
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-bold text-slate-900">{tx.partName}</td>
                    <td className="px-4 py-3 whitespace-nowrap text-center font-mono font-bold text-slate-800">
                      {tx.quantity}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap font-mono text-slate-700">
                      {tx.totalCost ? tx.totalCost.toLocaleString() : '-'}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-slate-700">
                      {tx.machineName || '-'}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-slate-600">
                      {tx.technician || '-'}
                    </td>
                    <td className="px-4 py-3 text-slate-500 max-w-xs truncate" title={tx.notes}>
                      {tx.notes || '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Stock Adjust Modal (In/Out) */}
      {adjustingPart && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-200">
            <div className={`px-5 py-4 text-white flex items-center justify-between ${
              adjustType === 'in' ? 'bg-emerald-700' : 'bg-rose-700'
            }`}>
              <div className="flex items-center gap-2">
                {adjustType === 'in' ? <ArrowDownRight className="w-5 h-5" /> : <ArrowUpRight className="w-5 h-5" />}
                <h3 className="font-bold text-sm">
                  {adjustType === 'in' ? 'ثبت ورود کالا به انبار' : 'صدور قطعه برای خط تولید'}
                </h3>
              </div>
              <button
                onClick={() => setAdjustingPart(null)}
                className="p-1 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAdjustStockSubmit} className="p-6 space-y-4">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs">
                <span className="font-bold text-slate-800 block text-sm mb-1">{adjustingPart.name}</span>
                <div className="flex items-center justify-between text-slate-600 mt-2 font-mono">
                  <span>کد کالا: {adjustingPart.code}</span>
                  <span>موجودی فعلی: <strong>{adjustingPart.currentStock} {adjustingPart.unit}</strong></span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  تعداد ({adjustingPart.unit})
                </label>
                <input
                  type="number"
                  min="1"
                  max={adjustType === 'out' ? adjustingPart.currentStock : 9999}
                  value={adjustDelta}
                  onChange={(e) => setAdjustDelta(Math.max(1, parseInt(e.target.value) || 1))}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  required
                />
              </div>

              {adjustType === 'out' && (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      دستگاه مصرف‌کننده
                    </label>
                    <select
                      value={adjustMachineId}
                      onChange={(e) => setAdjustMachineId(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      <option value="">انتخاب دستگاه (اختیاری)</option>
                      {machines.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.code} - {m.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      تکنسین تحویل‌گیرنده
                    </label>
                    <input
                      type="text"
                      value={adjustTechnician}
                      onChange={(e) => setAdjustTechnician(e.target.value)}
                      placeholder="مثال: مهندس احمدی"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  شرح و علل تراکنش
                </label>
                <input
                  type="text"
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value)}
                  placeholder={adjustType === 'in' ? 'شماره فاکتور، نام تامین‌کننده' : 'شرح عیب، دستور کار تعویض'}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setAdjustingPart(null)}
                  className="px-4 py-2 border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 transition-colors"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className={`px-5 py-2 text-white text-xs font-semibold rounded-lg shadow-xs transition-colors ${
                    adjustType === 'in' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-rose-600 hover:bg-rose-700'
                  }`}
                >
                  {adjustType === 'in' ? 'ثبت ورود به انبار' : 'ثبت خروج و کسر موجودی'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add New Part Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl max-w-xl w-full overflow-hidden border border-slate-200 max-h-[90vh] flex flex-col">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Package className="w-5 h-5 text-indigo-400" />
                <h3 className="font-bold text-sm">تعریف و ثبت قطعه یدکی جدید در انبار</h3>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveNewPart} className="p-6 space-y-4 overflow-y-auto flex-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">کد انبارداری *</label>
                  <input
                    type="text"
                    value={newPart.code}
                    onChange={(e) => setNewPart({ ...newPart, code: e.target.value })}
                    placeholder="مثال: SEAL-VIT-100"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">دسته‌بندی تخصصی</label>
                  <select
                    value={newPart.category}
                    onChange={(e) => setNewPart({ ...newPart, category: e.target.value as any })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  >
                    <option value="hydraulic">هیدرولیک</option>
                    <option value="electrical">برق و اتوماسیون</option>
                    <option value="mechanical">مکانیکال</option>
                    <option value="lubricant">روغن و گریس</option>
                    <option value="filter">فیلتر و سپراتور</option>
                    <option value="seals">آب‌بندی و پکینگ</option>
                    <option value="tools">ابزار و تیغه اره</option>
                    <option value="consumable">مصرفی عمومی</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">نام دقیق قطعه / کالا *</label>
                <input
                  type="text"
                  value={newPart.name}
                  onChange={(e) => setNewPart({ ...newPart, name: e.target.value })}
                  placeholder="مثال: پکینگ سیلندر اصلی هیدرولیک ۸۰۰ میلی‌متری"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  required
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">موجودی فعلی</label>
                  <input
                    type="number"
                    min="0"
                    value={newPart.currentStock}
                    onChange={(e) => setNewPart({ ...newPart, currentStock: parseInt(e.target.value) || 0 })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">واحد شمارش</label>
                  <input
                    type="text"
                    value={newPart.unit}
                    onChange={(e) => setNewPart({ ...newPart, unit: e.target.value })}
                    placeholder="عدد، لیتر، حلقه"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">حداقل مجاز (Min)</label>
                  <input
                    type="number"
                    min="0"
                    value={newPart.minStock}
                    onChange={(e) => setNewPart({ ...newPart, minStock: parseInt(e.target.value) || 0 })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">نقطه سفارش</label>
                  <input
                    type="number"
                    min="0"
                    value={newPart.reorderPoint}
                    onChange={(e) => setNewPart({ ...newPart, reorderPoint: parseInt(e.target.value) || 0 })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">قیمت واحد (تومان)</label>
                  <input
                    type="number"
                    min="0"
                    value={newPart.unitCost}
                    onChange={(e) => setNewPart({ ...newPart, unitCost: parseInt(e.target.value) || 0 })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">موقعیت در قفسه انبار</label>
                  <input
                    type="text"
                    value={newPart.locationBin}
                    onChange={(e) => setNewPart({ ...newPart, locationBin: e.target.value })}
                    placeholder="مثال: قفسه B3 - ردیف ۲"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">تامین‌کننده معتبر / برند</label>
                <input
                  type="text"
                  value={newPart.supplier}
                  onChange={(e) => setNewPart({ ...newPart, supplier: e.target.value })}
                  placeholder="مثال: اشنایدر الکتریک / شرکت بهران"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">توضیحات فنی و سازگاری دستگاه</label>
                <textarea
                  rows={2}
                  value={newPart.notes}
                  onChange={(e) => setNewPart({ ...newPart, notes: e.target.value })}
                  placeholder="مشخصات استاندارد متریال، ابعاد، سازگاری با روغن و..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 transition-colors"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg shadow-xs transition-colors"
                >
                  ذخیره در بانک انبار
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
