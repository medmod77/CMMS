import React, { useState, useRef } from 'react';
import { X, Upload, FileSpreadsheet, Download, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import * as XLSX from 'xlsx';
import { Machine } from '../types';
import { useMachines } from '../context/MachineContext';

interface MachineImportModalProps {
  onClose: () => void;
}

interface ParsedMachineRow {
  code: string;
  name: string;
  model: string;
  location: string;
  manufacturer: string;
  yearBuilt: string;
  length: string;
  width: string;
  height: string;
  usefulAreaM2: string;
  voltageV: string;
  frequencyHz: string;
  currentA: string;
  powerKw: string;
  serialNumber: string;
  motorApp?: string;
  motorManufacturer?: string;
  motorSerial?: string;
  motorType?: string;
  motorCurrent?: string;
  motorPower?: string;
  motorRpm?: string;
  motorCosPhi?: string;
  partName?: string;
  partSpecs?: string;
  partQty?: string;
  consumableType?: string;
  consumableRate?: string;
  consumableEquiv?: string;
  consumablePeriod?: string;
  consumableDesc?: string;
  attachments?: string;
  isValid: boolean;
  error?: string;
}

export const MachineImportModal: React.FC<MachineImportModalProps> = ({ onClose }) => {
  const { machines, addMachine } = useMachines();
  const [parsedRows, setParsedRows] = useState<ParsedMachineRow[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [importSuccessCount, setImportSuccessCount] = useState<number | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Download Comprehensive Sample Template
  const handleDownloadTemplate = () => {
    const sampleData = [
      {
        'کد دستگاه': 'EX-101',
        'نام دستگاه': 'دستگاه اکسترودر دو مارپیچ خط ۱',
        'طول دستگاه (mm)': '4800',
        'عرض دستگاه (mm)': '1500',
        'ارتفاع دستگاه (mm)': '2100',
        'مساحت مفید (m2)': '7.2',
        'ولتاژ کاری (V)': '380V',
        'فرکانس (Hz)': '50',
        'جریان نامی (A)': '125',
        'توان کل (kW)': '55',
        'مدل دستگاه': 'EXT-90-PRO',
        'سال ساخت': '1401',
        'محل استقرار': 'سالن تولید ۱',
        'سازنده': 'کاویسا ماشین',
        'شماره سریال': 'SN-88401',
        'کاربرد موتور': 'درایو اصلی چرخش ماردون',
        'سازنده موتور': 'ABB',
        'سریال موتور': 'MOT-9912',
        'نوع موتور': 'سه فاز القایی',
        'جریان موتور (A)': '105',
        'توان موتور (kW)': '45',
        'دور موتور (RPM)': '1480',
        'ضریب قدرت موتور': '0.86',
        'نام قطعه اصلی': 'ماردون دوقلو نیتراسیون',
        'مشخصات قطعه': 'قطر 90mm طول 40D فولاد آلیاژی',
        'تعداد قطعه': '۱ جفت',
        'نوع ماده مصرفی': 'روغن گیربکس صنعتی',
        'میزان مصرف': '۱۸ لیتر',
        'معادل مصرف': 'بهران بردبار ۲۲۰ یا Shell Omala 220',
        'دوره تعویض مصرف': 'هر ۱۵۰۰ ساعت کارکرد',
        'توضیحات مصرفی': 'تخلیه کامل و شستشوی کارتر در زمان سرویس PM',
        'الحاقیات دستگاه': 'چیلر آب خنک ۵ تن; قیف فیدر مگنت‌دار; پدال قطع اضطراری'
      },
      {
        'کد دستگاه': 'PR-202',
        'نام دستگاه': 'پرس هیدرولیک ۱۰۰ تن',
        'طول دستگاه (mm)': '2200',
        'عرض دستگاه (mm)': '1400',
        'ارتفاع دستگاه (mm)': '3200',
        'مساحت مفید (m2)': '3.5',
        'ولتاژ کاری (V)': '380V',
        'فرکانس (Hz)': '50',
        'جریان نامی (A)': '65',
        'توان کل (kW)': '22',
        'مدل دستگاه': 'HP-100-D',
        'سال ساخت': '1399',
        'محل استقرار': 'سالن پرس و قالب',
        'سازنده': 'تکنو هیدرولیک',
        'شماره سریال': 'PR-99321',
        'کاربرد موتور': 'یونیت پمپ هیدرولیک پیستونی',
        'سازنده موتور': 'موتوژن',
        'سریال موتور': 'MOT-8831',
        'نوع موتور': 'سه فاز القایی ترمزدار',
        'جریان موتور (A)': '42',
        'توان موتور (kW)': '22',
        'دور موتور (RPM)': '1450',
        'ضریب قدرت موتور': '0.84',
        'نام قطعه اصلی': 'سیلندر اصلی جک هیدرولیک',
        'مشخصات قطعه': 'قطر پیستون 250mm کورس 600mm',
        'تعداد قطعه': '۱ عدد',
        'نوع ماده مصرفی': 'روغن هیدرولیک صنعتی',
        'میزان مصرف': '۱۲۰ لیتر',
        'معادل مصرف': 'بهران رانا ۶۸ یا شل تلوس ۴۶',
        'دوره تعویض مصرف': 'هر ۲۰۰۰ ساعت کارکرد',
        'توضیحات مصرفی': 'تعویض همزمان فیلتر خط برگشت ۵ میکرون',
        'الحاقیات دستگاه': 'کولر روغنی خنک‌کننده فن‌دار; گیج‌های اندازه‌گیری فشار دیجیتال'
      }
    ];

    const ws = XLSX.utils.json_to_sheet(sampleData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'قالب_کامل_اطلاعات_دستگاه‌ها');
    XLSX.writeFile(wb, 'قالب_اکسل_جامع_ثبت_ماشین_آلات_کارخانه.xlsx');
  };

  const processFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];
        const rawJson = XLSX.utils.sheet_to_json<any>(sheet);

        const existingCodes = new Set(machines.map(m => m.code.trim().toLowerCase()));

        const formatted: ParsedMachineRow[] = rawJson.map((row) => {
          const code = String(row['کد دستگاه'] || row['کد'] || row['code'] || row['Code'] || '').trim();
          const name = String(row['نام دستگاه'] || row['نام'] || row['name'] || row['Name'] || '').trim();
          const model = String(row['مدل دستگاه'] || row['مدل'] || row['model'] || row['Model'] || '').trim();
          const location = String(row['محل استقرار'] || row['محل'] || row['سالن'] || row['location'] || '').trim();
          const manufacturer = String(row['سازنده'] || row['سازنده دستگاه'] || row['manufacturer'] || '').trim();
          const yearBuilt = String(row['سال ساخت'] || row['سال'] || row['yearBuilt'] || '').trim();
          
          // Mechanical & Electrical Specs
          const length = String(row['طول دستگاه (mm)'] || row['طول دستگاه'] || row['طول'] || row['length'] || '').trim();
          const width = String(row['عرض دستگاه (mm)'] || row['عرض دستگاه'] || row['عرض'] || row['width'] || '').trim();
          const height = String(row['ارتفاع دستگاه (mm)'] || row['ارتفاع دستگاه'] || row['ارتفاع'] || row['height'] || '').trim();
          const usefulAreaM2 = String(row['مساحت مفید (m2)'] || row['مساحت مفید'] || row['مساحت'] || '').trim();
          const voltageV = String(row['ولتاژ کاری (V)'] || row['ولتاژ'] || row['voltageV'] || '380V').trim();
          const frequencyHz = String(row['فرکانس (Hz)'] || row['فرکانس'] || '50').trim();
          const currentA = String(row['جریان نامی (A)'] || row['جریان'] || '').trim();
          const powerKw = String(row['توان کل (kW)'] || row['توان کیلووات'] || row['توان'] || row['powerKw'] || '').trim();
          const serialNumber = String(row['شماره سریال'] || row['سریال'] || row['serialNumber'] || '').trim();

          // Motors
          const motorApp = String(row['کاربرد موتور'] || '').trim();
          const motorManufacturer = String(row['سازنده موتور'] || '').trim();
          const motorSerial = String(row['سریال موتور'] || '').trim();
          const motorType = String(row['نوع موتور'] || '').trim();
          const motorCurrent = String(row['جریان موتور (A)'] || '').trim();
          const motorPower = String(row['توان موتور (kW)'] || '').trim();
          const motorRpm = String(row['دور موتور (RPM)'] || '').trim();
          const motorCosPhi = String(row['ضریب قدرت موتور'] || '').trim();

          // Parts
          const partName = String(row['نام قطعه اصلی'] || row['نام قطعه'] || '').trim();
          const partSpecs = String(row['مشخصات قطعه'] || row['مشخصات کلی قطعه'] || '').trim();
          const partQty = String(row['تعداد قطعه'] || '1').trim();

          // Consumables
          const consumableType = String(row['نوع ماده مصرفی'] || '').trim();
          const consumableRate = String(row['میزان مصرف'] || '').trim();
          const consumableEquiv = String(row['معادل مصرف'] || '').trim();
          const consumablePeriod = String(row['دوره تعویض مصرف'] || '').trim();
          const consumableDesc = String(row['توضیحات مصرفی'] || '').trim();

          // Attachments
          const attachments = String(row['الحاقیات دستگاه'] || row['الحاقیات'] || '').trim();

          let isValid = true;
          let error = '';

          if (!name) {
            isValid = false;
            error = 'نام دستگاه خالی است';
          } else if (!code) {
            isValid = false;
            error = 'کد دستگاه خالی است';
          } else if (existingCodes.has(code.toLowerCase())) {
            isValid = false;
            error = 'کد تکراری در سیستم موجود است';
          }

          return {
            code,
            name,
            model,
            location,
            manufacturer,
            yearBuilt,
            length,
            width,
            height,
            usefulAreaM2,
            voltageV,
            frequencyHz,
            currentA,
            powerKw,
            serialNumber,
            motorApp,
            motorManufacturer,
            motorSerial,
            motorType,
            motorCurrent,
            motorPower,
            motorRpm,
            motorCosPhi,
            partName,
            partSpecs,
            partQty,
            consumableType,
            consumableRate,
            consumableEquiv,
            consumablePeriod,
            consumableDesc,
            attachments,
            isValid,
            error
          };
        });

        setParsedRows(formatted);
      } catch (err) {
        alert('خطا در خواندن فایل. لطفاً فایل اکسل معتبر انتخاب کنید.');
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleImport = async () => {
    const validRows = parsedRows.filter(r => r.isValid);
    if (validRows.length === 0) return;

    setIsProcessing(true);
    try {
      let count = 0;
      for (const row of validRows) {
        const motors = (row.motorApp || row.motorPower || row.motorManufacturer) ? [{
          id: crypto.randomUUID(),
          application: row.motorApp || 'موتور اصلی',
          manufacturer: row.motorManufacturer || '',
          serialNumber: row.motorSerial || '',
          type: row.motorType || 'سه فاز القایی',
          currentA: row.motorCurrent || '',
          powerKw: row.motorPower || '',
          speedRpm: row.motorRpm || '',
          powerFactor: row.motorCosPhi || ''
        }] : [];

        const parts = row.partName ? [{
          id: crypto.randomUUID(),
          name: row.partName,
          generalSpecs: row.partSpecs || '',
          quantity: row.partQty || '1'
        }] : [];

        const consumables = row.consumableType ? [{
          id: crypto.randomUUID(),
          materialType: row.consumableType,
          consumptionRate: row.consumableRate || '',
          equivalentConsumption: row.consumableEquiv || '',
          replacementPeriod: row.consumablePeriod || 'هر ۵۰۰ ساعت',
          description: row.consumableDesc || '',
          lastReplaced: '',
          nextReplacementDate: ''
        }] : [];

        const attachments = row.attachments
          ? row.attachments.split(/[;؛\n]/).map(s => s.trim()).filter(Boolean)
          : [];

        const newMachine: Machine = {
          id: crypto.randomUUID(),
          code: row.code,
          name: row.name,
          generalSpecs: {
            yearBuilt: row.yearBuilt,
            model: row.model,
            powerKw: row.powerKw,
            currentA: row.currentA || '',
            frequencyHz: row.frequencyHz || '50',
            voltageV: row.voltageV || '380V',
            weightKg: '',
            usefulAreaM2: row.usefulAreaM2 || '',
            dimensionsMm: {
              length: row.length || '',
              width: row.width || '',
              height: row.height || ''
            },
            location: row.location,
            addressPhone: '',
            manufacturer: row.manufacturer,
            serialNumber: row.serialNumber,
            maintenanceManualNumber: '',
            operationManualNumber: ''
          },
          motors,
          parts,
          consumables,
          attachments,
          maintenanceHistory: [],
          dailyChecklists: []
        };
        await addMachine(newMachine);
        count++;
      }
      setImportSuccessCount(count);
    } catch (error) {
      alert('خطا در ثبت اطلاعات در دیتابیس.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full overflow-hidden border border-slate-100 animate-in fade-in zoom-in duration-200">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-indigo-600" />
            <h3 className="text-base font-bold text-slate-800">
              ورود دسته‌جمعی ماشین‌آلات از اکسل / CSV
            </h3>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-200 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-5">
          {importSuccessCount !== null ? (
            <div className="text-center py-8 space-y-4">
              <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
                <CheckCircle className="w-10 h-10" />
              </div>
              <h4 className="text-lg font-bold text-slate-800">عملیات با موفقیت انجام شد!</h4>
              <p className="text-sm text-slate-600">
                تعداد <strong>{importSuccessCount}</strong> دستگاه با مشخصات فنی کامل به سیستم اضافه شد.
              </p>
              <button
                onClick={onClose}
                className="mt-4 px-6 py-2 bg-indigo-600 text-white rounded-lg text-sm font-semibold hover:bg-indigo-700 shadow transition-colors"
              >
                مشاهده در فهرست ماشین‌آلات
              </button>
            </div>
          ) : parsedRows.length === 0 ? (
            <div className="space-y-4">
              {/* Template download notice */}
              <div className="flex items-center justify-between bg-indigo-50/60 border border-indigo-100 p-3.5 rounded-xl">
                <div className="text-xs text-indigo-900">
                  <span className="font-bold block mb-0.5">آیا فایل آماده ندارید؟</span>
                  می‌توانید قالب استاندارد اکسل را دریافت کرده و پس از تکمیل، در این بخش آپلود کنید.
                </div>
                <button
                  type="button"
                  onClick={handleDownloadTemplate}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-indigo-200 text-indigo-700 text-xs font-semibold rounded-lg hover:bg-indigo-50 transition-colors shadow-sm whitespace-nowrap"
                >
                  <Download className="w-4 h-4 text-indigo-600" />
                  دانلود قالب نمونه
                </button>
              </div>

              {/* Upload Dropzone */}
              <div
                onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
                onDragLeave={() => setDragActive(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all ${
                  dragActive ? 'border-indigo-500 bg-indigo-50/50 scale-[0.99]' : 'border-slate-300 hover:border-slate-400 bg-slate-50/50'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx, .xls, .csv"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-sm mx-auto mb-3 text-slate-500 border border-slate-200">
                  <Upload className="w-6 h-6 text-indigo-600" />
                </div>
                <p className="text-sm font-bold text-slate-800">
                  برای آپلود فایل اکسل (.xlsx, .xls) یا CSV کلیک کنید
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  یا فایل را کشیده و در این کادر رها نمایید
                </p>
              </div>
            </div>
          ) : (
            /* Table Preview of Parsed Rows */
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-600">
                  مجموع ردیف‌های فایل: <strong>{parsedRows.length}</strong> (معتبر: <span className="text-emerald-600 font-bold">{parsedRows.filter(r => r.isValid).length}</span>)
                </span>
                <button
                  onClick={() => setParsedRows([])}
                  className="text-indigo-600 hover:text-indigo-800 font-medium"
                >
                  انتخاب فایل دیگر
                </button>
              </div>

              <div className="max-h-64 overflow-y-auto border border-slate-200 rounded-lg">
                <table className="min-w-full divide-y divide-slate-200 text-xs text-right">
                  <thead className="bg-slate-50 sticky top-0">
                    <tr>
                      <th className="px-3 py-2 font-medium text-slate-600">وضعیت</th>
                      <th className="px-3 py-2 font-medium text-slate-600">کد دستگاه</th>
                      <th className="px-3 py-2 font-medium text-slate-600">نام دستگاه</th>
                      <th className="px-3 py-2 font-medium text-slate-600">مدل</th>
                      <th className="px-3 py-2 font-medium text-slate-600">محل</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {parsedRows.map((r, i) => (
                      <tr key={i} className={!r.isValid ? 'bg-rose-50/50' : 'hover:bg-slate-50'}>
                        <td className="px-3 py-2">
                          {r.isValid ? (
                            <CheckCircle className="w-4 h-4 text-emerald-500" />
                          ) : (
                            <span className="inline-flex items-center gap-1 text-rose-600 font-medium" title={r.error}>
                              <AlertCircle className="w-4 h-4" />
                              {r.error}
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-2 font-mono font-bold text-slate-800">{r.code || '-'}</td>
                        <td className="px-3 py-2 font-medium text-slate-800">{r.name || '-'}</td>
                        <td className="px-3 py-2 text-slate-500">{r.model || '-'}</td>
                        <td className="px-3 py-2 text-slate-500">{r.location || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                >
                  انصراف
                </button>
                <button
                  type="button"
                  onClick={handleImport}
                  disabled={isProcessing || parsedRows.filter(r => r.isValid).length === 0}
                  className="flex items-center gap-1.5 px-5 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-lg text-xs font-semibold shadow transition-colors"
                >
                  {isProcessing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      در حال افزودن به دیتابیس...
                    </>
                  ) : (
                    `افزودن ${parsedRows.filter(r => r.isValid).length} دستگاه به سیستم`
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
