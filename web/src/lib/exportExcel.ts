/**
 * Helper to download CSV files with UTF-8 BOM support for Persian/Arabic in Excel
 */
export function downloadCSV(filename: string, rows: (string | number | undefined | null)[][]) {
  const processRow = (row: (string | number | undefined | null)[]) => {
    return row
      .map((val) => {
        if (val === null || val === undefined) return '""';
        const str = String(val).replace(/"/g, '""');
        return `"${str}"`;
      })
      .join(',');
  };

  // Add UTF-8 Byte Order Mark (BOM) \uFEFF so Excel correctly recognizes Persian characters
  const csvContent = '\uFEFF' + rows.map(processRow).join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

// -------------------------------------------------------------------
// Specialized Exporters for CMMS Modules
// -------------------------------------------------------------------

export function exportMachinesToExcel(machines: any[]) {
  const headers = [
    'کد دستگاه',
    'نام دستگاه',
    'محل استقرار / سالن',
    'سازنده',
    'مدل دستگاه',
    'سال ساخت',
    'طول دستگاه (mm)',
    'عرض دستگاه (mm)',
    'ارتفاع دستگاه (mm)',
    'مساحت مفید (m2)',
    'ولتاژ کاری (ولت)',
    'فرکانس (هرتز)',
    'جریان نامی (آمپر)',
    'توان نامی کل (کیلووات)',
    'تعداد الکتروموتورها',
    'تعداد قطعات اصلی',
    'تعداد مواد مصرفی',
    'تعداد الحاقیات',
    'تعداد سوابق تعمیراتی',
    'وضعیت کلی چک‌لیست'
  ];

  const rows = machines.map((m) => {
    const latestCheck = m.dailyChecklists && m.dailyChecklists.length > 0 ? m.dailyChecklists[0].overallStatus : 'فاقد چک‌لیست';
    return [
      m.code,
      m.name,
      m.generalSpecs?.location || '-',
      m.generalSpecs?.manufacturer || '-',
      m.generalSpecs?.model || '-',
      m.generalSpecs?.yearBuilt || '-',
      m.generalSpecs?.dimensionsMm?.length || '-',
      m.generalSpecs?.dimensionsMm?.width || '-',
      m.generalSpecs?.dimensionsMm?.height || '-',
      m.generalSpecs?.usefulAreaM2 || '-',
      m.generalSpecs?.voltageV || '-',
      m.generalSpecs?.frequencyHz || '50',
      m.generalSpecs?.currentA || '-',
      m.generalSpecs?.powerKw || '-',
      m.motors ? m.motors.length : 0,
      m.parts ? m.parts.length : 0,
      m.consumables ? m.consumables.length : 0,
      m.attachments ? m.attachments.length : 0,
      m.maintenanceHistory ? m.maintenanceHistory.length : 0,
      latestCheck === 'normal' ? 'عادی' : latestCheck === 'needs_attention' ? 'نیازمند بررسی' : latestCheck === 'critical' ? 'توقف اضطراری' : latestCheck
    ];
  });

  downloadCSV(`گزارش_جامع_ماشین_آلات_کارخانه_${new Date().toISOString().split('T')[0]}`, [headers, ...rows]);
}

export function exportSparePartsToExcel(spareParts: any[]) {
  const headers = [
    'کد انبار',
    'نام قطعه / متریال',
    'دسته‌بندی',
    'موجودی فعلی',
    'واحد',
    'حداقل موجودی (نقطه بحرانی)',
    'نقطه سفارش مجدد',
    'قیمت واحد (تومان)',
    'ارزش کل موجودی (تومان)',
    'موقعیت قفسه در انبار',
    'تامین‌کننده اصلی',
    'وضعیت هشدار موجودی'
  ];

  const rows = spareParts.map((p) => {
    const totalValue = p.currentStock * p.unitCost;
    const alertStatus =
      p.currentStock <= p.minStock ? 'بحرانی (کسری انبار)' :
      p.currentStock <= p.reorderPoint ? 'نیاز به سفارش' : 'موجودی کافی';

    const categoryNames: Record<string, string> = {
      hydraulic: 'هیدرولیک',
      electrical: 'برق و اتوماسیون',
      mechanical: 'مکانیکال',
      lubricant: 'روغن و گریس',
      filter: 'فیلتر و سپراتور',
      seals: 'آب‌بندی و پکینگ',
      tools: 'ابزار و تیغه',
      consumable: 'مصرفی عمومی'
    };

    return [
      p.code,
      p.name,
      categoryNames[p.category] || p.category,
      p.currentStock,
      p.unit,
      p.minStock,
      p.reorderPoint,
      p.unitCost ? p.unitCost.toLocaleString() : 0,
      totalValue ? totalValue.toLocaleString() : 0,
      p.locationBin,
      p.supplier,
      alertStatus
    ];
  });

  downloadCSV(`گزارش_انبار_قطعات_یدکی_کارخانه_${new Date().toISOString().split('T')[0]}`, [headers, ...rows]);
}

export function exportMaintenanceHistoryToExcel(machines: any[]) {
  const headers = [
    'کد دستگاه',
    'نام دستگاه',
    'محل نصب',
    'تاریخ تعمیر',
    'نوع اقدام',
    'تکنسین / مسئول',
    'هزینه (تومان)',
    'وضعیت انجام',
    'دارای امضای دیجیتال',
    'شرح کامل عملیات و علل خرابی'
  ];

  const rows: any[] = [];
  machines.forEach((m) => {
    (m.maintenanceHistory || []).forEach((hist: any) => {
      const typeLabel =
        hist.type === 'preventive' ? 'پیشگیرانه PM' :
        hist.type === 'overhaul' ? 'اورهال اساسی' :
        hist.type === 'inspection' ? 'بازرسی فنی' : 'خرابی اضطراری';

      rows.push([
        m.code,
        m.name,
        m.generalSpecs?.location || '-',
        hist.date,
        typeLabel,
        hist.technician,
        hist.cost ? hist.cost.toLocaleString() : 0,
        hist.status === 'completed' ? 'انجام شده' : hist.status === 'in-progress' ? 'در حال انجام' : 'در انتظار',
        hist.signature ? 'بله (امضا شده)' : 'خیر',
        hist.description
      ]);
    });
  });

  downloadCSV(`گزارش_سوابق_تعمیرات_و_هزینه‌ها_${new Date().toISOString().split('T')[0]}`, [headers, ...rows]);
}

export function exportWorkOrdersToExcel(workOrders: any[]) {
  const headers = [
    'شماره دستور کار',
    'عنوان عیب / دستور کار',
    'کد دستگاه',
    'نام دستگاه',
    'درخواست‌کننده',
    'تکنسین مجری',
    'اولویت',
    'وضعیت گردش کار',
    'تاریخ ثبت',
    'مهلت انجام',
    'تاریخ تکمیل',
    'مدت توقف خط (دقیقه)',
    'نفر-ساعت کارکرد',
    'هزینه قطعات و اجرت (تومان)',
    'شرح خرابی'
  ];

  const priorityLabels: Record<string, string> = {
    critical: 'بحرانی (توقف خط)',
    high: 'بالا',
    medium: 'متوسط',
    low: 'عادی'
  };

  const statusLabels: Record<string, string> = {
    pending: 'در انتظار بررسی',
    assigned: 'ارجاع شده',
    in_progress: 'در حال تعمیر',
    completed: 'تکمیل و رفع عیب',
    cancelled: 'لغو شده'
  };

  const rows = workOrders.map((wo) => [
    wo.code,
    wo.title,
    wo.machineCode,
    wo.machineName,
    wo.requestedBy,
    wo.assignedTo || 'تعیین نشده',
    priorityLabels[wo.priority] || wo.priority,
    statusLabels[wo.status] || wo.status,
    wo.requestDate,
    wo.dueDate || '-',
    wo.completionDate || '-',
    wo.downtimeMinutes || 0,
    wo.laborHours || 0,
    wo.totalCost ? wo.totalCost.toLocaleString() : 0,
    wo.failureDescription
  ]);

  downloadCSV(`گزارش_دستور_کارهای_نت_${new Date().toISOString().split('T')[0]}`, [headers, ...rows]);
}
