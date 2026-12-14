import * as XLSX from 'xlsx';
import { Machine } from '../types';

export const exportToExcel = (machines: Machine[]) => {
  // 1. Prepare main machines data
  const mainData = machines.map(m => ({
    "کد دستگاه": m.code,
    "نام دستگاه": m.name,
    "سال ساخت": m.generalSpecs.yearBuilt,
    "مدل": m.generalSpecs.model,
    "توان (Kw)": m.generalSpecs.powerKw,
    "جریان (A)": m.generalSpecs.currentA,
    "ولتاژ": m.generalSpecs.voltageV,
    "محل استقرار": m.generalSpecs.location,
    "سازنده": m.generalSpecs.manufacturer,
    "شماره سریال": m.generalSpecs.serialNumber,
  }));

  // 2. Prepare consumables data (to help with maintenance)
  const consumablesData = machines.flatMap(m => 
    m.consumables.map(c => ({
      "دستگاه": m.name,
      "کد دستگاه": m.code,
      "نوع ماده مصرفی": c.materialType,
      "میزان مصرف": c.consumptionRate,
      "دوره تعویض": c.replacementPeriod,
      "آخرین تعویض": c.lastReplaced || '-',
      "تعویض بعدی": c.nextReplacementDate || '-',
    }))
  );

  const wb = XLSX.utils.book_new();
  
  // Add sheets
  const wsMain = XLSX.utils.json_to_sheet(mainData);
  XLSX.utils.book_append_sheet(wb, wsMain, "لیست ماشین‌آلات");

  const wsConsumables = XLSX.utils.json_to_sheet(consumablesData);
  XLSX.utils.book_append_sheet(wb, wsConsumables, "مواد مصرفی و سرویس");

  // Save file
  XLSX.writeFile(wb, "Factory_CMMS_Export.xlsx");
};
