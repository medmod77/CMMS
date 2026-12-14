// Every stored record carries who last changed it and when, so shared plant
// data always has an audit trail.
export interface Audited {
  updatedAt?: string;
  updatedBy?: string;
}

export interface MotorSpecifications {
  application: string;
  manufacturer: string;
  serialNumber: string;
  motorType: string;
  current: string;
  power: string;
  rpm: string;
  powerFactor: string;
}

export interface Machine extends Audited {
  id: string;
  code: string;
  name: string;
  generalSpecs: {
    yearBuilt: string;
    model: string;
    powerKw: string;
    currentA: string;
    frequencyHz: string;
    voltageV: string;
    weightKg: string;
    usefulAreaM2: string;
    dimensionsMm: {
      length: string;
      width: string;
      height: string;
    };
    location: string;
    addressPhone: string;
    manufacturer: string;
    serialNumber: string;
    maintenanceManualNumber: string;
    operationManualNumber: string;
  };
  motorSpecifications?: MotorSpecifications;
  motors: Motor[];
  parts: Part[];
  consumables: Consumable[];
  attachments: string[];
  maintenanceHistory?: MaintenanceRecord[];
  dailyChecklists?: DailyChecklistRecord[];
  createdAt?: any;
  updatedAt?: any;
}

export interface DailyChecklistRecord {
  id: string;
  date: string; // YYYY-MM-DD
  shift: 'morning' | 'evening' | 'night'; // صبح | عصر | شب
  operatorName: string;
  runningHours?: number; // ساعت کارکرد کنتور
  lubricationOk: boolean; // سطح روغن و روانکاری
  noiseVibrationOk: boolean; // لرزش و صدای غیرعادی
  leakageOk: boolean; // نشتی روغن، باد یا هیدرولیک
  electricalSafetyOk: boolean; // سنسورها و کلیدهای حفاظتی برق
  cleanlinessOk: boolean; // نظافت و تهویه
  overallStatus: 'normal' | 'needs_attention' | 'critical'; // عادی | نیازمند بررسی | توقف اضطراری
  notes?: string;
  createdAt?: string;
}

export interface MaintenanceRecord {
  id: string;
  date: string;
  technician: string;
  description: string;
  status: 'completed' | 'in-progress' | 'pending';
  cost?: number;
  type?: 'breakdown' | 'preventive' | 'overhaul' | 'inspection'; // نوع تعمیر: خرابی اضطراری، پیشگیرانه، اورهال، بازرسی
  signature?: string; // امضای دیجیتال رسم شده تکنسین به صورت تصویر Base64
}

export interface Motor {
  id: string;
  application: string;
  manufacturer: string;
  serialNumber: string;
  type: string;
  currentA: string;
  powerKw: string;
  speedRpm: string;
  powerFactor: string;
}

export interface Part {
  id: string;
  name: string;
  generalSpecs: string;
  quantity: string;
}

export interface Consumable {
  id: string;
  materialType: string;
  consumptionRate: string;
  equivalentConsumption: string;
  replacementPeriod: string;
  description: string;
  lastReplaced?: string; // ISO Date string
  nextReplacementDate?: string; // ISO Date string
  estimatedCost?: number;
}

// -------------------------------------------------------------
// انبار قطعات یدکی و مواد مصرفی (Spare Parts Inventory)
// -------------------------------------------------------------
export interface SparePart extends Audited {
  id: string;
  code: string; // کد انبارداری
  name: string; // نام قطعه / متریال
  category: 'hydraulic' | 'electrical' | 'mechanical' | 'lubricant' | 'filter' | 'seals' | 'tools' | 'consumable';
  currentStock: number; // موجودی فعلی
  minStock: number; // حداقل موجودی بحرانی (آلارم قرمز)
  maxStock: number; // سقف موجودی انبار
  reorderPoint: number; // نقطه سفارش مجدد (آلارم زرد)
  unit: string; // عدد، لیتر، متر، دست، رول
  unitCost: number; // بهای واحد (تومان)
  locationBin: string; // قفسه / ردیف در انبار کارخانه (مثلاً A3-Rack-2)
  supplier: string; // تامین‌کننده اصلی
  applicableMachineTypes?: string[]; // ماشین‌آلات سازگار
  lastRestockDate?: string;
  notes?: string;
}

export interface StockTransaction extends Audited {
  id: string;
  partId: string;
  partName: string;
  type: 'in' | 'out'; // ورود به انبار (خرید) یا خروج (مصرف در خط)
  quantity: number;
  unitCost: number;
  totalCost: number;
  date: string;
  machineId?: string;
  machineName?: string;
  workOrderId?: string;
  technician?: string;
  notes?: string;
}

// -------------------------------------------------------------
// سیستم دستور کار و گردش کار دیجیتال (Work Order Management)
// -------------------------------------------------------------
export interface WorkOrder extends Audited {
  id: string;
  code: string; // شماره دستور کار (WO-1403-XXXX)
  title: string;
  machineId: string;
  machineName: string;
  machineCode: string;
  priority: 'critical' | 'high' | 'medium' | 'low'; // بحرانی (توقف خط)، بالا، متوسط، عادی
  status: 'pending' | 'assigned' | 'in_progress' | 'completed' | 'cancelled';
  requestedBy: string; // اپراتور یا سرپرست درخواست‌دهنده
  assignedTo?: string; // تکنسین مجری
  requestDate: string; // تاریخ و ساعت ثبت
  dueDate?: string; // مهلت انجام
  completionDate?: string; // تاریخ و ساعت تکمیل
  failureDescription: string; // شرح خرابی و شواهد
  actionTaken?: string; // شرح اقدامات و تعمیرات انجام شده
  downtimeMinutes?: number; // مدت توقف خط به دقیقه
  laborHours?: number; // نفر-ساعت کارکرد
  partsUsed?: Array<{
    partId: string;
    partName: string;
    quantity: number;
    unitCost: number;
  }>;
  totalCost?: number;
  signature?: string; // امضای دیجیتال تکنسین
}

// -------------------------------------------------------------
// پایش ساعات کارکرد و کنتور کارگاهی (Hour-Meter Tracking)
// -------------------------------------------------------------
export interface OperatingHourLog extends Audited {
  id: string;
  machineId: string;
  machineName: string;
  currentHours: number; // ساعت فعلی کنتور
  lastServiceHours: number; // ساعت کارکرد در آخرین سرویس
  serviceIntervalHours: number; // فاصله سرویس دوره‌ای (مثلاً ۲۵۰۰ ساعت)
  lastUpdated: string;
  updatedBy: string;
  monthlyAverageHours: number;
}

// -------------------------------------------------------------
// عیب‌یابی ریشه‌ای و تحلیل ۵-چرا (RCA / 5-Why Analysis)
// -------------------------------------------------------------
export interface RCARecord extends Audited {
  id: string;
  machineId: string;
  machineName: string;
  date: string;
  failureTitle: string;
  problemStatement: string;
  why1: string;
  why2: string;
  why3: string;
  why4: string;
  why5: string;
  rootCause: string;
  correctiveAction: string; // اقدام اصلاحی فوری
  preventiveAction: string; // اقدام پیشگیرانه جهت عدم تکرار
  teamLeader: string;
  status: 'open' | 'implemented' | 'verified';
}

// -------------------------------------------------------------
// پایگاه دانش فنی و راهنمای عیب‌یابی (Troubleshooting Knowledge Base)
// -------------------------------------------------------------
export interface KnowledgeArticle extends Audited {
  id: string;
  title: string;
  category: 'hydraulic' | 'pneumatic' | 'electrical' | 'mechanical' | 'furnace' | 'saw';
  machineType: string;
  symptoms: string[]; // علائم خرابی
  possibleCauses: string[]; // علل احتمالی
  solutionSteps: string[]; // مراحل رفع عیب
  safetyPrecautions: string[]; // نکات ایمنی حین تعمیر
}
