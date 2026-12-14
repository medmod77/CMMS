import React, { forwardRef } from 'react';
import { Machine } from '../types';
import { differenceInDays, parseISO, isValid } from 'date-fns';
import { QRCodeSVG } from 'qrcode.react';

interface MachineReportPrintProps {
  machine: Machine;
}

export const MachineReportPrint = forwardRef<HTMLDivElement, MachineReportPrintProps>(
  ({ machine }, ref) => {
    const today = new Date();
    
    const upcomingTasks = (machine.consumables || []).filter(c => {
      if (!c.nextReplacementDate || !isValid(parseISO(c.nextReplacementDate))) return false;
      return true;
    }).sort((a, b) => {
      return parseISO(a.nextReplacementDate!).getTime() - parseISO(b.nextReplacementDate!).getTime();
    });

    const maintenanceHistory = machine.maintenanceHistory || [];

    return (
      <div ref={ref} className="p-8 font-sans" dir="rtl" style={{ direction: 'rtl', fontFamily: 'Vazirmatn, sans-serif' }}>
        {/* Header with Machine QR */}
        <div className="border-b-2 border-slate-800 pb-5 mb-6 flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 mb-1">شناسنامه و گزارش وضعیت ماشین‌آلات</h1>
            <p className="text-slate-600 text-sm">سیستم مدیریت نت کارخانه (CMMS)</p>
            <p className="text-xs text-slate-500 mt-1">تاریخ گزارش: {new Date().toLocaleDateString('fa-IR')}</p>
          </div>
          <div className="flex items-center gap-3 bg-slate-50 p-2.5 rounded-lg border border-slate-200">
            <div className="text-left">
              <span className="text-[11px] font-mono font-bold block text-slate-900">کد: {machine.code}</span>
              <span className="text-[10px] text-slate-500 block">اسکن جهت دسترسی آنلاین</span>
            </div>
            <div className="bg-white p-1 rounded border border-slate-300">
              <QRCodeSVG
                value={typeof window !== 'undefined' ? `${window.location.origin}/machines/${machine.id}` : `/machines/${machine.id}`}
                size={68}
                level="M"
              />
            </div>
          </div>
        </div>

        {/* Machine Info */}
        <div className="mb-6">
          <h2 className="text-base font-bold text-slate-800 mb-3 bg-slate-100 p-2 rounded">۱. مشخصات اصلی و ابعادی دستگاه</h2>
          <div className="grid grid-cols-3 gap-3 text-xs border border-slate-200 p-3 rounded-lg">
            <div><span className="font-semibold text-slate-600">نام دستگاه:</span> {machine.name}</div>
            <div><span className="font-semibold text-slate-600">کد دستگاه:</span> <strong className="font-mono">{machine.code}</strong></div>
            <div><span className="font-semibold text-slate-600">مدل:</span> {machine.generalSpecs.model || '-'}</div>
            <div><span className="font-semibold text-slate-600">سال ساخت:</span> {machine.generalSpecs.yearBuilt || '-'}</div>
            <div><span className="font-semibold text-slate-600">سازنده:</span> {machine.generalSpecs.manufacturer || '-'}</div>
            <div><span className="font-semibold text-slate-600">محل استقرار:</span> {machine.generalSpecs.location || '-'}</div>
            <div><span className="font-semibold text-slate-600">طول دستگاه:</span> {typeof machine.generalSpecs.dimensionsMm === 'object' && machine.generalSpecs.dimensionsMm?.length ? `${machine.generalSpecs.dimensionsMm.length} mm` : '-'}</div>
            <div><span className="font-semibold text-slate-600">عرض دستگاه:</span> {typeof machine.generalSpecs.dimensionsMm === 'object' && machine.generalSpecs.dimensionsMm?.width ? `${machine.generalSpecs.dimensionsMm.width} mm` : '-'}</div>
            <div><span className="font-semibold text-slate-600">ارتفاع دستگاه:</span> {typeof machine.generalSpecs.dimensionsMm === 'object' && machine.generalSpecs.dimensionsMm?.height ? `${machine.generalSpecs.dimensionsMm.height} mm` : '-'}</div>
            <div><span className="font-semibold text-slate-600">مساحت مفید:</span> {machine.generalSpecs.usefulAreaM2 ? `${machine.generalSpecs.usefulAreaM2} m²` : '-'}</div>
            <div><span className="font-semibold text-slate-600">ولتاژ:</span> {machine.generalSpecs.voltageV || '-'}</div>
            <div><span className="font-semibold text-slate-600">فرکانس:</span> {machine.generalSpecs.frequencyHz ? `${machine.generalSpecs.frequencyHz} Hz` : '50 Hz'}</div>
            <div><span className="font-semibold text-slate-600">جریان نامی:</span> {machine.generalSpecs.currentA ? `${machine.generalSpecs.currentA} A` : '-'}</div>
            <div><span className="font-semibold text-slate-600">توان کل:</span> {machine.generalSpecs.powerKw ? `${machine.generalSpecs.powerKw} kW` : '-'}</div>
          </div>
        </div>

        {/* Motors Info */}
        <div className="mb-6">
          <h2 className="text-base font-bold text-slate-800 mb-3 bg-slate-100 p-2 rounded">۲. مشخصات موتورها ({machine.motors?.length || 0})</h2>
          {(machine.motors && machine.motors.length > 0) ? (
            <table className="min-w-full divide-y divide-slate-300 border border-slate-300 text-xs text-right">
              <thead className="bg-slate-50 font-bold">
                <tr>
                  <th className="px-3 py-1.5 border-l border-slate-300">کاربرد موتور</th>
                  <th className="px-3 py-1.5 border-l border-slate-300">سازنده</th>
                  <th className="px-3 py-1.5 border-l border-slate-300">شماره سریال</th>
                  <th className="px-3 py-1.5 border-l border-slate-300">نوع موتور</th>
                  <th className="px-3 py-1.5 border-l border-slate-300">جریان (A)</th>
                  <th className="px-3 py-1.5 border-l border-slate-300">توان (kW)</th>
                  <th className="px-3 py-1.5 border-l border-slate-300">دور (RPM)</th>
                  <th className="px-3 py-1.5">ضریب قدرت (cos φ)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {machine.motors.map((m, idx) => (
                  <tr key={idx}>
                    <td className="px-3 py-1.5 border-l border-slate-300 font-medium">{m.application}</td>
                    <td className="px-3 py-1.5 border-l border-slate-300">{m.manufacturer || '-'}</td>
                    <td className="px-3 py-1.5 border-l border-slate-300 font-mono">{m.serialNumber || '-'}</td>
                    <td className="px-3 py-1.5 border-l border-slate-300">{m.type || '-'}</td>
                    <td className="px-3 py-1.5 border-l border-slate-300 font-mono">{m.currentA || '-'}</td>
                    <td className="px-3 py-1.5 border-l border-slate-300 font-mono">{m.powerKw || '-'}</td>
                    <td className="px-3 py-1.5 border-l border-slate-300 font-mono">{m.speedRpm || '-'}</td>
                    <td className="px-3 py-1.5 font-mono">{m.powerFactor || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="text-xs text-slate-500 italic">موتوری ثبت نشده است.</p>
          )}
        </div>

        {/* Parts Info */}
        <div className="mb-6">
          <h2 className="text-base font-bold text-slate-800 mb-3 bg-slate-100 p-2 rounded">۳. قطعات اصلی دستگاه ({machine.parts?.length || 0})</h2>
          {(machine.parts && machine.parts.length > 0) ? (
            <table className="min-w-full divide-y divide-slate-300 border border-slate-300 text-xs text-right">
              <thead className="bg-slate-50 font-bold">
                <tr>
                  <th className="px-3 py-1.5 border-l border-slate-300 w-14 text-center">ردیف</th>
                  <th className="px-3 py-1.5 border-l border-slate-300">نام قطعه</th>
                  <th className="px-3 py-1.5 border-l border-slate-300">مشخصات کلی</th>
                  <th className="px-3 py-1.5 w-24 text-center">تعداد</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {machine.parts.map((p, idx) => (
                  <tr key={idx}>
                    <td className="px-3 py-1.5 border-l border-slate-300 text-center font-mono">{idx + 1}</td>
                    <td className="px-3 py-1.5 border-l border-slate-300 font-medium">{p.name}</td>
                    <td className="px-3 py-1.5 border-l border-slate-300">{p.generalSpecs || '-'}</td>
                    <td className="px-3 py-1.5 text-center font-bold font-mono">{p.quantity}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="text-xs text-slate-500 italic">قطعه‌ای ثبت نشده است.</p>
          )}
        </div>

        {/* Consumables Info */}
        <div className="mb-6">
          <h2 className="text-base font-bold text-slate-800 mb-3 bg-slate-100 p-2 rounded">۴. مواد مصرفی و روانکارها ({machine.consumables?.length || 0})</h2>
          {(machine.consumables && machine.consumables.length > 0) ? (
            <table className="min-w-full divide-y divide-slate-300 border border-slate-300 text-xs text-right">
              <thead className="bg-slate-50 font-bold">
                <tr>
                  <th className="px-3 py-1.5 border-l border-slate-300">نوع ماده مصرفی</th>
                  <th className="px-3 py-1.5 border-l border-slate-300">میزان مصرف</th>
                  <th className="px-3 py-1.5 border-l border-slate-300">معادل مصرف</th>
                  <th className="px-3 py-1.5 border-l border-slate-300">دوره تعویض مصرف</th>
                  <th className="px-3 py-1.5">توضیحات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {machine.consumables.map((c, idx) => (
                  <tr key={idx}>
                    <td className="px-3 py-1.5 border-l border-slate-300 font-medium">{c.materialType}</td>
                    <td className="px-3 py-1.5 border-l border-slate-300">{c.consumptionRate || '-'}</td>
                    <td className="px-3 py-1.5 border-l border-slate-300">{c.equivalentConsumption || '-'}</td>
                    <td className="px-3 py-1.5 border-l border-slate-300">{c.replacementPeriod || '-'}</td>
                    <td className="px-3 py-1.5">{c.description || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="text-xs text-slate-500 italic">ماده مصرفی ثبت نشده است.</p>
          )}
        </div>

        {/* Attachments Info */}
        <div className="mb-6">
          <h2 className="text-base font-bold text-slate-800 mb-3 bg-slate-100 p-2 rounded">۵. الحاقیات دستگاه ({machine.attachments?.length || 0})</h2>
          {(machine.attachments && machine.attachments.length > 0) ? (
            <ul className="list-disc list-inside text-xs space-y-1 text-slate-700 border border-slate-200 p-3 rounded-lg">
              {machine.attachments.map((att, idx) => (
                <li key={idx}><span className="font-semibold">الحاقیه #{idx + 1}:</span> {att}</li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-slate-500 italic">الحاقیه‌ای ثبت نشده است.</p>
          )}
        </div>

        {/* Upcoming Tasks */}
        <div className="mb-8">
          <h2 className="text-xl font-bold text-slate-800 mb-4 bg-slate-100 p-2 rounded">۲. سرویس‌های پیش‌رو (قطعات و مواد مصرفی)</h2>
          {upcomingTasks.length > 0 ? (
            <table className="min-w-full divide-y divide-slate-300 border border-slate-300 text-sm">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-4 py-2 text-right font-semibold text-slate-900 border-l border-slate-300">نوع ماده/قطعه</th>
                  <th className="px-4 py-2 text-right font-semibold text-slate-900 border-l border-slate-300">مشخصات</th>
                  <th className="px-4 py-2 text-right font-semibold text-slate-900 border-l border-slate-300">تاریخ تعویض بعدی</th>
                  <th className="px-4 py-2 text-right font-semibold text-slate-900">وضعیت</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {upcomingTasks.map((task, idx) => {
                  const daysRemaining = differenceInDays(parseISO(task.nextReplacementDate!), today);
                  return (
                    <tr key={idx}>
                      <td className="px-4 py-2 border-l border-slate-300">{task.materialType}</td>
                      <td className="px-4 py-2 border-l border-slate-300">{task.description || '-'}</td>
                      <td className="px-4 py-2 border-l border-slate-300">{task.nextReplacementDate}</td>
                      <td className="px-4 py-2 font-medium">
                        {daysRemaining < 0 
                          ? `گذشته (${Math.abs(daysRemaining)} روز)` 
                          : daysRemaining === 0 
                            ? 'امروز' 
                            : `${daysRemaining} روز مانده`}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : (
            <p className="text-sm text-slate-500 italic">هیچ برنامه سرویسی ثبت نشده است.</p>
          )}
        </div>

        {/* Maintenance History */}
        <div className="mb-8">
          <h2 className="text-xl font-bold text-slate-800 mb-4 bg-slate-100 p-2 rounded">۳. سوابق تعمیرات و نگهداری</h2>
          {maintenanceHistory.length > 0 ? (
            <table className="min-w-full divide-y divide-slate-300 border border-slate-300 text-sm">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-4 py-2 text-right font-semibold text-slate-900 border-l border-slate-300">تاریخ</th>
                  <th className="px-4 py-2 text-right font-semibold text-slate-900 border-l border-slate-300">تکنسین</th>
                  <th className="px-4 py-2 text-right font-semibold text-slate-900 border-l border-slate-300">شرح عملیات</th>
                  <th className="px-4 py-2 text-right font-semibold text-slate-900 border-l border-slate-300">وضعیت</th>
                  <th className="px-4 py-2 text-right font-semibold text-slate-900">امضای تکنسین</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {maintenanceHistory.map((record) => (
                  <tr key={record.id}>
                    <td className="px-4 py-2 border-l border-slate-300 whitespace-nowrap">{record.date}</td>
                    <td className="px-4 py-2 border-l border-slate-300">{record.technician}</td>
                    <td className="px-4 py-2 border-l border-slate-300">{record.description}</td>
                    <td className="px-4 py-2 border-l border-slate-300">
                      {record.status === 'completed' ? 'انجام شده' : record.status === 'in-progress' ? 'در حال انجام' : 'در انتظار'}
                    </td>
                    <td className="px-4 py-2 text-center">
                      {record.signature ? (
                        <img src={record.signature} alt="امضا" className="h-7 max-w-[80px] object-contain mx-auto border-b border-slate-300" />
                      ) : (
                        <span className="text-xs text-slate-400">تایید شده</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="text-sm text-slate-500 italic">هیچ سابقه تعمیراتی ثبت نشده است.</p>
          )}
        </div>

        {/* Daily Inspections Section */}
        <div className="mb-8">
          <h2 className="text-xl font-bold text-slate-800 mb-4 bg-slate-100 p-2 rounded">۴. سوابق بازرسی روزانه اپراتورها</h2>
          {(machine.dailyChecklists || []).length > 0 ? (
            <table className="min-w-full divide-y divide-slate-300 border border-slate-300 text-sm">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-4 py-2 text-right font-semibold text-slate-900 border-l border-slate-300">تاریخ و شیفت</th>
                  <th className="px-4 py-2 text-right font-semibold text-slate-900 border-l border-slate-300">اپراتور</th>
                  <th className="px-4 py-2 text-right font-semibold text-slate-900 border-l border-slate-300">وضعیت کلی</th>
                  <th className="px-4 py-2 text-right font-semibold text-slate-900">توضیحات / عیوب مشاهده شده</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {(machine.dailyChecklists || []).slice(0, 5).map((chk) => (
                  <tr key={chk.id}>
                    <td className="px-4 py-2 border-l border-slate-300 whitespace-nowrap">
                      {chk.date} ({chk.shift === 'morning' ? 'صبح' : chk.shift === 'evening' ? 'عصر' : 'شب'})
                    </td>
                    <td className="px-4 py-2 border-l border-slate-300">{chk.operatorName}</td>
                    <td className="px-4 py-2 border-l border-slate-300 font-bold">
                      {chk.overallStatus === 'normal' ? 'عادی و آماده به کار' : chk.overallStatus === 'needs_attention' ? 'نیازمند بررسی نت' : 'توقف اضطراری'}
                    </td>
                    <td className="px-4 py-2">{chk.notes || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="text-sm text-slate-500 italic">هیچ رکورد بازرسی روزانه‌ای ثبت نشده است.</p>
          )}
        </div>
      </div>
    );
  }
);
