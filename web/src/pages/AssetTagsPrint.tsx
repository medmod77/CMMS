import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { 
  Printer, Filter, Factory, CheckSquare, Square, 
  ArrowRight, ShieldAlert, Sparkles, Tag, Layers
} from 'lucide-react';
import { useMachines } from '../context/MachineContext';
import { useNavigate } from 'react-router-dom';

export const AssetTagsPrint: React.FC = () => {
  const { machines } = useMachines();
  const navigate = useNavigate();

  const [selectedDept, setSelectedDept] = useState<string>('all');
  const [selectedIds, setSelectedIds] = useState<string[]>(() => machines.map(m => m.id));

  const departments = ['all', ...Array.from(new Set(machines.map(m => m.department || 'عمومی')))];

  const filteredMachines = machines.filter(m => {
    if (selectedDept === 'all') return true;
    return (m.department || 'عمومی') === selectedDept;
  });

  const toggleSelectAll = () => {
    if (selectedIds.length === filteredMachines.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredMachines.map(m => m.id));
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const handlePrint = () => {
    window.print();
  };

  const printableMachines = filteredMachines.filter(m => selectedIds.includes(m.id));

  return (
    <div className="space-y-6 pb-16" dir="rtl">
      {/* Screen Controls Header (Hidden during Print) */}
      <div className="print:hidden flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="p-2 rounded-xl bg-indigo-50 text-indigo-600">
              <Tag className="w-5 h-5" />
            </span>
            <h2 className="text-xl font-black text-slate-800">
              چاپ دسته‌جمعی شیت پلاک و برچسب‌های QR ماشین‌آلات
            </h2>
          </div>
          <p className="text-xs text-slate-500">
            آماده‌سازی پلاک‌های استاندارد صنعتی جهت چاپ روی کاغذ لیبل ضدآب و چسباندن روی بدنه تجهیزات
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => navigate('/machines')}
            className="px-3 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
          >
            بازگشت به لیست
          </button>

          <button
            type="button"
            onClick={handlePrint}
            disabled={printableMachines.length === 0}
            className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition-all shadow-md cursor-pointer active:scale-98"
          >
            <Printer className="w-4 h-4" />
            <span>پرینت {printableMachines.length} برچسب انتخابی</span>
          </button>
        </div>
      </div>

      {/* Screen Filter Bar (Hidden during Print) */}
      <div className="print:hidden bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={toggleSelectAll}
            className="flex items-center gap-1.5 font-bold text-slate-700 hover:text-indigo-600 cursor-pointer"
          >
            {selectedIds.length === filteredMachines.length ? (
              <CheckSquare className="w-4 h-4 text-indigo-600" />
            ) : (
              <Square className="w-4 h-4 text-slate-400" />
            )}
            <span>انتخاب همه ({filteredMachines.length} دستگاه)</span>
          </button>

          <span className="text-slate-300">|</span>

          <span className="text-slate-500">
            تعداد انتخاب‌شده برای پرینت: <strong className="text-indigo-600">{printableMachines.length}</strong>
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-slate-500 font-medium">فیلتر بخش سالن:</span>
          <select
            value={selectedDept}
            onChange={(e) => setSelectedDept(e.target.value)}
            className="p-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 font-medium focus:outline-hidden"
          >
            {departments.map((dept) => (
              <option key={dept} value={dept}>
                {dept === 'all' ? 'همه بخش‌ها' : dept}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* PRINTABLE SHEET CONTAINER (Standard A4 Grid: 2 Columns x 4 Rows per page) */}
      <div className="bg-slate-100 print:bg-white p-4 sm:p-8 rounded-3xl border print:border-none border-slate-200 shadow-inner">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-4xl mx-auto print:max-w-none print:grid-cols-2 print:gap-3">
          {printableMachines.map((m) => {
            const isSelected = selectedIds.includes(m.id);
            const qrPayload = JSON.stringify({
              cmmsCode: m.code,
              id: m.id,
              name: m.name,
              dept: m.department || 'تولید'
            });

            return (
              <div
                key={m.id}
                onClick={() => toggleSelect(m.id)}
                className={`bg-white rounded-2xl border-2 p-4 transition-all relative cursor-pointer print:cursor-default select-none ${
                  isSelected 
                    ? 'border-slate-800 shadow-md print:shadow-none' 
                    : 'border-slate-300 opacity-50 print:hidden'
                }`}
                style={{ pageBreakInside: 'avoid' }}
              >
                {/* Tag Header with Factory Branding */}
                <div className="flex items-center justify-between border-b-2 border-slate-800 pb-2 mb-3">
                  <div className="flex items-center gap-1.5">
                    <Factory className="w-4 h-4 text-slate-900" />
                    <span className="font-black text-[11px] text-slate-900 tracking-tight">
                      شناسنامه صنعتی و پلاک نت
                    </span>
                  </div>
                  <span className="text-[9px] font-mono font-bold bg-slate-900 text-white px-2 py-0.5 rounded">
                    ASSET TAG
                  </span>
                </div>

                {/* Tag Body */}
                <div className="flex items-center gap-3">
                  {/* High Quality Crisp QR Code */}
                  <div className="p-2 border border-slate-200 rounded-xl bg-white shadow-xs shrink-0 flex items-center justify-center">
                    <QRCodeSVG
                      value={qrPayload}
                      size={92}
                      level="M"
                      includeMargin={false}
                    />
                  </div>

                  {/* Machine Details */}
                  <div className="flex-1 space-y-1 text-right">
                    <h3 className="font-black text-xs text-slate-900 line-clamp-1 leading-snug">
                      {m.name}
                    </h3>
                    
                    <div className="flex items-center gap-1">
                      <span className="text-[10px] text-slate-500">کد تجهیز:</span>
                      <span className="font-mono font-black text-xs text-indigo-700 bg-indigo-50 px-1.5 py-0.2 rounded border border-indigo-200">
                        {m.code}
                      </span>
                    </div>

                    <div className="text-[10px] text-slate-600">
                      <span>سالن / خط: </span>
                      <strong className="text-slate-800">{m.department || 'خط اصلی تولید'}</strong>
                    </div>

                    <div className="text-[9px] text-slate-500 font-mono">
                      <span>مدل: </span>
                      <span>{m.model || 'Standard Industrial'}</span>
                    </div>
                  </div>
                </div>

                {/* Tag Footer & Warning Bar */}
                <div className="mt-3 pt-2 border-t border-slate-200 flex items-center justify-between text-[9px] text-slate-500">
                  <div className="flex items-center gap-1">
                    <ShieldAlert className="w-3 h-3 text-amber-600" />
                    <span>رعایت الزامات ایمنی و بازرسی دوره‌ای الزامی است</span>
                  </div>
                  <span className="font-mono font-semibold">ISO 55000</span>
                </div>
              </div>
            );
          })}
        </div>

        {printableMachines.length === 0 && (
          <div className="text-center py-12 text-slate-400">
            هیچ دستگاهی برای چاپ برچسب انتخاب نشده است.
          </div>
        )}
      </div>
    </div>
  );
};

export default AssetTagsPrint;
