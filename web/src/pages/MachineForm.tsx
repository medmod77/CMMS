import React, { useState, useEffect } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { useMachines } from "../context/MachineContext";
import { Machine, Motor, MotorSpecifications, Part, Consumable } from "../types";
import { 
  Save, Plus, Trash2, ArrowRight, Download, 
  Zap, Cpu, Droplets, Paperclip, Sliders, CheckCircle2,
  AlertTriangle, Sparkles, Building2, ShieldAlert
} from "lucide-react";
import * as XLSX from "xlsx";

export default function MachineForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { machines, addMachine, updateMachine } = useMachines();

  const [activeTab, setActiveTab] = useState<'specs' | 'motors' | 'parts' | 'consumables' | 'attachments'>('specs');
  const [newAttachmentInput, setNewAttachmentInput] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});
  const [isSaving, setIsSaving] = useState(false);

  const [machine, setMachine] = useState<Machine>({
    id: crypto.randomUUID(),
    code: "",
    name: "",
    generalSpecs: {
      yearBuilt: "",
      model: "",
      powerKw: "",
      currentA: "",
      frequencyHz: "50",
      voltageV: "380V",
      weightKg: "",
      usefulAreaM2: "",
      dimensionsMm: {
        length: "",
        width: "",
        height: ""
      },
      location: "",
      addressPhone: "",
      manufacturer: "",
      serialNumber: "",
      maintenanceManualNumber: "",
      operationManualNumber: ""
    },
    motorSpecifications: {
      application: "",
      manufacturer: "",
      serialNumber: "",
      motorType: "سه فاز القایی",
      current: "",
      power: "",
      rpm: "",
      powerFactor: "0.85"
    },
    motors: [],
    parts: [],
    consumables: [],
    attachments: []
  });

  useEffect(() => {
    if (id) {
      const existing = machines.find(m => m.id === id);
      if (existing) {
        const existingMotorSpecs: MotorSpecifications = existing.motorSpecifications || (
          existing.motors && existing.motors.length > 0 ? {
            application: existing.motors[0].application || '',
            manufacturer: existing.motors[0].manufacturer || '',
            serialNumber: existing.motors[0].serialNumber || '',
            motorType: existing.motors[0].type || 'سه فاز القایی',
            current: existing.motors[0].currentA || '',
            power: existing.motors[0].powerKw || '',
            rpm: existing.motors[0].speedRpm || '',
            powerFactor: existing.motors[0].powerFactor || ''
          } : {
            application: '',
            manufacturer: '',
            serialNumber: '',
            motorType: 'سه فاز القایی',
            current: '',
            power: '',
            rpm: '',
            powerFactor: ''
          }
        );

        setMachine({
          ...existing,
          generalSpecs: {
            ...existing.generalSpecs,
            dimensionsMm: existing.generalSpecs?.dimensionsMm || { length: "", width: "", height: "" }
          },
          motorSpecifications: existingMotorSpecs,
          motors: existing.motors || [],
          parts: existing.parts || [],
          consumables: existing.consumables || [],
          attachments: existing.attachments || []
        });
      }
    }
  }, [id, machines]);

  // Validation and save
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errors: Record<string, string> = {};

    // Mandatory Machine Identity
    if (!machine.name.trim()) errors.name = "نام دستگاه الزامی است";
    if (!machine.code.trim()) errors.code = "کد دستگاه الزامی است";

    // Mandatory Model & Build Year
    if (!machine.generalSpecs.model?.trim()) errors.model = "مدل دستگاه الزامی است";
    if (!machine.generalSpecs.yearBuilt?.trim()) errors.yearBuilt = "سال ساخت دستگاه الزامی است";

    // Mandatory Physical Dimensions (Length, Width, Height, Surface Area)
    if (!machine.generalSpecs.dimensionsMm?.length?.trim()) errors.length = "طول دستگاه (ابعاد فیزیکی) الزامی است";
    if (!machine.generalSpecs.dimensionsMm?.width?.trim()) errors.width = "عرض دستگاه (ابعاد فیزیکی) الزامی است";
    if (!machine.generalSpecs.dimensionsMm?.height?.trim()) errors.height = "ارتفاع دستگاه (ابعاد فیزیکی) الزامی است";
    if (!machine.generalSpecs.usefulAreaM2?.trim()) errors.usefulAreaM2 = "مساحت مفید (سطح اشغال) الزامی است";

    // Mandatory Electrical Specs (Voltage, Frequency, Current, Power)
    if (!machine.generalSpecs.voltageV?.trim()) errors.voltageV = "ولتاژ کاری الزامی است";
    if (!machine.generalSpecs.frequencyHz?.trim()) errors.frequencyHz = "فرکانس کاری الزامی است";
    if (!machine.generalSpecs.currentA?.trim()) errors.currentA = "جریان نامی الزامی است";
    if (!machine.generalSpecs.powerKw?.trim()) errors.powerKw = "توان نامی الزامی است";

    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      setActiveTab('specs');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    setValidationErrors({});
    setIsSaving(true);

    const motorSpecs: MotorSpecifications = {
      application: machine.motorSpecifications?.application?.trim() || '',
      manufacturer: machine.motorSpecifications?.manufacturer?.trim() || '',
      serialNumber: machine.motorSpecifications?.serialNumber?.trim() || '',
      motorType: machine.motorSpecifications?.motorType?.trim() || 'سه فاز القایی',
      current: machine.motorSpecifications?.current?.trim() || '',
      power: machine.motorSpecifications?.power?.trim() || '',
      rpm: machine.motorSpecifications?.rpm?.trim() || '',
      powerFactor: machine.motorSpecifications?.powerFactor?.trim() || ''
    };

    // Keep primary motor in sync with motorSpecifications array
    let synchronizedMotors = [...(machine.motors || [])];
    if (synchronizedMotors.length === 0) {
      if (motorSpecs.application || motorSpecs.power || motorSpecs.manufacturer) {
        synchronizedMotors = [{
          id: crypto.randomUUID(),
          application: motorSpecs.application || 'موتور اصلی',
          manufacturer: motorSpecs.manufacturer,
          serialNumber: motorSpecs.serialNumber,
          type: motorSpecs.motorType,
          currentA: motorSpecs.current,
          powerKw: motorSpecs.power,
          speedRpm: motorSpecs.rpm,
          powerFactor: motorSpecs.powerFactor
        }];
      }
    } else {
      synchronizedMotors[0] = {
        ...synchronizedMotors[0],
        application: motorSpecs.application || synchronizedMotors[0].application,
        manufacturer: motorSpecs.manufacturer,
        serialNumber: motorSpecs.serialNumber,
        type: motorSpecs.motorType,
        currentA: motorSpecs.current,
        powerKw: motorSpecs.power,
        speedRpm: motorSpecs.rpm,
        powerFactor: motorSpecs.powerFactor
      };
    }

    const machineToSave: Machine = {
      ...machine,
      name: machine.name.trim(),
      code: machine.code.trim(),
      generalSpecs: {
        ...machine.generalSpecs,
        model: machine.generalSpecs.model.trim(),
        yearBuilt: machine.generalSpecs.yearBuilt.trim(),
        usefulAreaM2: machine.generalSpecs.usefulAreaM2.trim(),
        voltageV: machine.generalSpecs.voltageV.trim(),
        frequencyHz: machine.generalSpecs.frequencyHz.trim(),
        currentA: machine.generalSpecs.currentA.trim(),
        powerKw: machine.generalSpecs.powerKw.trim(),
        dimensionsMm: {
          length: machine.generalSpecs.dimensionsMm?.length?.trim() || '',
          width: machine.generalSpecs.dimensionsMm?.width?.trim() || '',
          height: machine.generalSpecs.dimensionsMm?.height?.trim() || ''
        }
      },
      motorSpecifications: motorSpecs,
      motors: synchronizedMotors
    };

    try {
      if (id) {
        await updateMachine(id, machineToSave);
        setSuccessMessage("مشخصات دستگاه و ساختار موتور با موفقیت بروزرسانی شد.");
      } else {
        await addMachine(machineToSave);
        setSuccessMessage("شناسنامه دستگاه و مشخصات فنی موتور با موفقیت ثبت گردید.");
      }
      setTimeout(() => {
        navigate(`/machines/${machineToSave.id}`);
      }, 850);
    } catch (err) {
      console.error("Save error:", err);
      alert("خطا در ذخیره‌سازی شناسنامه دستگاه.");
    } finally {
      setIsSaving(false);
    }
  };

  const updateSpec = (field: string, value: string) => {
    setMachine(prev => ({
      ...prev,
      generalSpecs: {
        ...prev.generalSpecs,
        [field]: value
      }
    }));
    if (validationErrors[field]) {
      setValidationErrors(prev => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const updateDim = (field: 'length' | 'width' | 'height', value: string) => {
    setMachine(prev => ({
      ...prev,
      generalSpecs: {
        ...prev.generalSpecs,
        dimensionsMm: {
          ...prev.generalSpecs.dimensionsMm,
          [field]: value
        }
      }
    }));
    if (validationErrors[field]) {
      setValidationErrors(prev => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  // Structured Motor Specifications Handler
  const updateMotorSpec = (field: keyof MotorSpecifications, value: string) => {
    setMachine(prev => {
      const updatedSpecs: MotorSpecifications = {
        ...(prev.motorSpecifications || {
          application: '',
          manufacturer: '',
          serialNumber: '',
          motorType: 'سه فاز القایی',
          current: '',
          power: '',
          rpm: '',
          powerFactor: ''
        }),
        [field]: value
      };

      // Synchronize with first motor in motors list
      let updatedMotors = [...prev.motors];
      if (updatedMotors.length === 0) {
        updatedMotors = [{
          id: crypto.randomUUID(),
          application: updatedSpecs.application || 'موتور اصلی',
          manufacturer: updatedSpecs.manufacturer,
          serialNumber: updatedSpecs.serialNumber,
          type: updatedSpecs.motorType,
          currentA: updatedSpecs.current,
          powerKw: updatedSpecs.power,
          speedRpm: updatedSpecs.rpm,
          powerFactor: updatedSpecs.powerFactor
        }];
      } else {
        updatedMotors[0] = {
          ...updatedMotors[0],
          application: updatedSpecs.application || updatedMotors[0].application,
          manufacturer: updatedSpecs.manufacturer,
          serialNumber: updatedSpecs.serialNumber,
          type: updatedSpecs.motorType,
          currentA: updatedSpecs.current,
          powerKw: updatedSpecs.power,
          speedRpm: updatedSpecs.rpm,
          powerFactor: updatedSpecs.powerFactor
        };
      }

      return {
        ...prev,
        motorSpecifications: updatedSpecs,
        motors: updatedMotors
      };
    });
  };

  // Auxiliary Motors handlers
  const addAuxiliaryMotor = () => {
    const newMotor: Motor = {
      id: crypto.randomUUID(),
      application: "موتور کمکی / فن / پمپ",
      manufacturer: "",
      serialNumber: "",
      type: "الکتروموتور سه فاز القایی",
      currentA: "",
      powerKw: "",
      speedRpm: "1450",
      powerFactor: "0.85"
    };
    setMachine(prev => ({ ...prev, motors: [...prev.motors, newMotor] }));
  };

  const removeMotor = (mId: string) => {
    setMachine(prev => ({ ...prev, motors: prev.motors.filter(m => m.id !== mId) }));
  };

  const updateAuxMotor = (mId: string, field: keyof Motor, value: string) => {
    setMachine(prev => ({
      ...prev,
      motors: prev.motors.map(m => m.id === mId ? { ...m, [field]: value } : m)
    }));
  };

  // Parts handlers
  const addPart = () => {
    const newPart: Part = {
      id: crypto.randomUUID(),
      name: "",
      generalSpecs: "",
      quantity: "1"
    };
    setMachine(prev => ({ ...prev, parts: [...prev.parts, newPart] }));
  };

  const removePart = (pId: string) => {
    setMachine(prev => ({ ...prev, parts: prev.parts.filter(p => p.id !== pId) }));
  };

  const updatePart = (pId: string, field: keyof Part, value: string) => {
    setMachine(prev => ({
      ...prev,
      parts: prev.parts.map(p => p.id === pId ? { ...p, [field]: value } : p)
    }));
  };

  // Consumables handlers
  const addConsumable = () => {
    const newConsumable: Consumable = {
      id: crypto.randomUUID(),
      materialType: "",
      consumptionRate: "",
      equivalentConsumption: "",
      replacementPeriod: "هر ۵۰۰ ساعت کارکرد",
      description: "",
      lastReplaced: "",
      nextReplacementDate: ""
    };
    setMachine(prev => ({ ...prev, consumables: [...prev.consumables, newConsumable] }));
  };

  const removeConsumable = (cId: string) => {
    setMachine(prev => ({ ...prev, consumables: prev.consumables.filter(c => c.id !== cId) }));
  };

  const updateConsumable = (cId: string, field: keyof Consumable, value: any) => {
    setMachine(prev => ({
      ...prev,
      consumables: prev.consumables.map(c => c.id === cId ? { ...c, [field]: value } : c)
    }));
  };

  // Attachments handlers
  const handleAddAttachment = () => {
    if (!newAttachmentInput.trim()) return;
    setMachine(prev => ({
      ...prev,
      attachments: [...(prev.attachments || []), newAttachmentInput.trim()]
    }));
    setNewAttachmentInput('');
  };

  const handleRemoveAttachment = (index: number) => {
    setMachine(prev => ({
      ...prev,
      attachments: (prev.attachments || []).filter((_, i) => i !== index)
    }));
  };

  // Download Blank Excel Template
  const handleDownloadExcelTemplate = () => {
    const wb = XLSX.utils.book_new();

    const generalData = [
      {
        "کد دستگاه": "MC-101",
        "نام دستگاه": "اکسترودر دو ماردون خط ۱",
        "مدل دستگاه": "TSE-75D",
        "سال ساخت": "1401",
        "طول دستگاه (mm)": "4800",
        "عرض دستگاه (mm)": "1450",
        "ارتفاع دستگاه (mm)": "2100",
        "مساحت مفید (m2)": "7.0",
        "ولتاژ کاری (V)": "380V",
        "فرکانس (Hz)": "50",
        "جریان نامی (A)": "120",
        "توان کل (kW)": "55",
        "محل استقرار / سالن": "سالن تولید اصلی - خط ۱",
        "سازنده دستگاه": "Coperion",
        "شماره سریال شاسی": "CP-99402",
        "کاربرد موتور": "موتور درایو اصلی ماردون",
        "سازنده موتور": "ABB",
        "شماره سریال موتور": "SN-ABB-9921",
        "نوع موتور": "سه فاز القایی اینورتری",
        "جریان موتور (A)": "105",
        "توان موتور (kW)": "45",
        "دور موتور (RPM)": "1480",
        "ضریب قدرت موتور": "0.86"
      }
    ];
    const wsGeneral = XLSX.utils.json_to_sheet(generalData);
    XLSX.utils.book_append_sheet(wb, wsGeneral, "مشخصات_کامل_تجهیزات");
    XLSX.writeFile(wb, "قالب_استاندارد_شناسنامه_تجهیزات_کارخانه.xlsx");
  };

  // Auto-fill Demo Data Helper
  const handleAutoFillDemo = () => {
    setValidationErrors({});
    setMachine({
      id: machine.id || crypto.randomUUID(),
      code: "EXT-01",
      name: "دستگاه اکسترودر دو مارپیچ خط ۱",
      generalSpecs: {
        yearBuilt: "1401",
        model: "EXT-80-TWIN",
        powerKw: "75",
        currentA: "145",
        frequencyHz: "50",
        voltageV: "380V",
        weightKg: "4200",
        usefulAreaM2: "8.5",
        dimensionsMm: {
          length: "5200",
          width: "1600",
          height: "2200"
        },
        location: "سالن کامپاندینگ و بازیافت - خط الف",
        addressPhone: "داخلی فنی: ۱۰۴",
        manufacturer: "کاویسا ماشین صنایع",
        serialNumber: "KM-2022-881",
        maintenanceManualNumber: "MAN-EXT-01",
        operationManualNumber: "SOP-EXT-01"
      },
      motorSpecifications: {
        application: "درایو اصلی اکسترودر و چرخش ماردون‌ها",
        manufacturer: "ABB هلند",
        serialNumber: "ABB-109482",
        motorType: "سه فاز القایی اینورتری IE3",
        current: "135",
        power: "75",
        rpm: "1480",
        powerFactor: "0.87"
      },
      motors: [
        {
          id: crypto.randomUUID(),
          application: "درایو اصلی اکسترودر و چرخش ماردون‌ها",
          manufacturer: "ABB هلند",
          serialNumber: "ABB-109482",
          type: "سه فاز القایی اینورتری IE3",
          currentA: "135",
          powerKw: "75",
          speedRpm: "1480",
          powerFactor: "0.87"
        },
        {
          id: crypto.randomUUID(),
          application: "پمپ وکیوم گازگیر محفظه مذاب",
          manufacturer: "روتورکمپ آلمان",
          serialNumber: "RC-7721",
          type: "روغنی وکیوم پمپ",
          currentA: "11",
          powerKw: "5.5",
          speedRpm: "2900",
          powerFactor: "0.83"
        }
      ],
      parts: [
        {
          id: crypto.randomUUID(),
          name: "ماردون دوقلو نیتراسیون سخت‌کاری شده",
          generalSpecs: "قطر 80mm - نسبت L/D 42 - آلیاژ فولاد SACM645",
          quantity: "۱ جفت"
        },
        {
          id: crypto.randomUUID(),
          name: "المنت سرامیکی حرارتی اکسترودر",
          generalSpecs: "توان ۲۵۰۰ وات - ولتاژ ۲۲۰ ولت - قطر ۱۱۰ میلی‌متر",
          quantity: "۸ عدد"
        }
      ],
      consumables: [
        {
          id: crypto.randomUUID(),
          materialType: "روغن دنده گیربکس صنعتی سنگین",
          consumptionRate: "۲۰ لیتر",
          equivalentConsumption: "بهران بردبار ۲۲۰ یا Shell Omala S2 G 220",
          replacementPeriod: "هر ۱۰۰۰ ساعت کارکرد",
          description: "تخلیه کامل روغن، شستشوی کارتر و بررسی ذرات براده با مگنت",
          lastReplaced: "1403/01/15",
          nextReplacementDate: "1403/07/15",
          estimatedCost: 3500000
        }
      ],
      attachments: [
        "چیلر صنعتی آب خنک با ظرفیت برودتی ۱۰ تن تبرید",
        "یونیت وکیوم خلاء و مخزن ته‌نشینی بخارات پلیمری"
      ]
    });
  };

  const hasErrors = Object.keys(validationErrors).length > 0;

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-6xl mx-auto pb-16">
      {/* Top Header Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
        <div className="flex items-center gap-3">
          <Link
            to="/machines"
            className="inline-flex items-center text-sm font-medium text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-lg transition-colors"
          >
            <ArrowRight className="ml-1.5 h-4 w-4" />
            فهرست دستگاه‌ها
          </Link>
          <div className="h-4 w-px bg-slate-300 hidden sm:block" />
          <h1 className="text-lg font-bold text-slate-900">
            {id ? `ویرایش شناسنامه: ${machine.name || machine.code}` : "ثبت شناسنامه اولیه دستگاه جدید"}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Download Sample Excel Template */}
          <button
            type="button"
            onClick={handleDownloadExcelTemplate}
            className="inline-flex items-center px-3 py-1.5 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-300 rounded-lg text-xs font-semibold shadow-2xs transition-colors"
            title="دانلود فایل نمونه اکسل جهت تکمیل و ورود دسته‌ای اطلاعات"
          >
            <Download className="ml-1.5 h-4 w-4 text-emerald-600" />
            دانلود فایل خام اکسل ورودی
          </button>

          {/* Auto fill demo */}
          {!id && (
            <button
              type="button"
              onClick={handleAutoFillDemo}
              className="inline-flex items-center px-3 py-1.5 bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-300 rounded-lg text-xs font-semibold shadow-2xs transition-colors"
              title="پر کردن فرم با یک نمونه کامل استاندارد مهندسی"
            >
              <Sparkles className="ml-1.5 h-4 w-4 text-amber-600" />
              پر کردن نمونه تستی
            </button>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={isSaving}
            className={`inline-flex items-center px-5 py-2 bg-indigo-600 text-white text-sm font-bold rounded-lg hover:bg-indigo-700 shadow-sm transition-colors cursor-pointer ${
              isSaving ? 'opacity-60 cursor-not-allowed' : ''
            }`}
          >
            <Save className="ml-1.5 h-4 w-4" />
            {isSaving ? "در حال ذخیره..." : "ذخیره شناسنامه"}
          </button>
        </div>
      </div>

      {/* Validation Error Banner */}
      {hasErrors && (
        <div className="bg-rose-50 border border-rose-300 text-rose-900 p-4 rounded-xl flex items-start gap-3 shadow-xs">
          <ShieldAlert className="w-5 h-5 text-rose-600 flex-shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h4 className="text-sm font-bold text-rose-800">تکمیل فیلدهای اجباری زیر الزامی است:</h4>
            <div className="flex flex-wrap gap-2 pt-1">
              {Object.values(validationErrors).map((msg, i) => (
                <span key={i} className="text-xs font-semibold bg-rose-100/80 text-rose-800 px-2 py-0.5 rounded border border-rose-200">
                  {msg}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Success Notification */}
      {successMessage && (
        <div className="bg-emerald-50 border border-emerald-300 text-emerald-800 p-4 rounded-xl flex items-center gap-3">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
          <span className="text-sm font-bold">{successMessage}</span>
        </div>
      )}

      {/* Navigation Tabs for Form Sections */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-1.5 flex flex-wrap gap-1">
        <button
          type="button"
          onClick={() => setActiveTab('specs')}
          className={`flex-1 min-w-[150px] py-2.5 px-3 rounded-lg text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all ${
            activeTab === 'specs'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Sliders className="w-4 h-4" />
          ۱. مشخصات اصلی و ابعاد
          {hasErrors && <span className="w-2 h-2 rounded-full bg-rose-400 animate-ping" />}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('motors')}
          className={`flex-1 min-w-[150px] py-2.5 px-3 rounded-lg text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all ${
            activeTab === 'motors'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Zap className="w-4 h-4" />
          ۲. مشخصات موتورها
          <span className="bg-white/20 px-1.5 py-0.5 rounded-full text-[11px] font-mono">
            {machine.motors.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('parts')}
          className={`flex-1 min-w-[150px] py-2.5 px-3 rounded-lg text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all ${
            activeTab === 'parts'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Cpu className="w-4 h-4" />
          ۳. قطعات اصلی دستگاه
          <span className="bg-white/20 px-1.5 py-0.5 rounded-full text-[11px] font-mono">
            {machine.parts.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('consumables')}
          className={`flex-1 min-w-[150px] py-2.5 px-3 rounded-lg text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all ${
            activeTab === 'consumables'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Droplets className="w-4 h-4" />
          ۴. مواد مصرفی و روانکارها
          <span className="bg-white/20 px-1.5 py-0.5 rounded-full text-[11px] font-mono">
            {machine.consumables.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('attachments')}
          className={`flex-1 min-w-[150px] py-2.5 px-3 rounded-lg text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all ${
            activeTab === 'attachments'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Paperclip className="w-4 h-4" />
          ۵. الحاقیات دستگاه
          <span className="bg-white/20 px-1.5 py-0.5 rounded-full text-[11px] font-mono">
            {machine.attachments?.length || 0}
          </span>
        </button>
      </div>

      {/* ========================================================================= */}
      {/* SECTION 1: MANDATORY MAIN SPECIFICATIONS & PHYSICAL DIMENSIONS & ELECTRICAL */}
      {/* ========================================================================= */}
      {activeTab === 'specs' && (
        <div className="space-y-6">
          {/* Base ID Card - Model & Build Year (Mandatory) */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-6 space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
                <Building2 className="w-5 h-5 text-indigo-600" />
                اطلاعات هویتی، مدل و سال ساخت دستگاه (الزامی)
              </h2>
              <span className="text-xs text-rose-500 font-bold">* فیلدهای ستاره‌دار الزامی هستند</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  نام دستگاه <span className="text-rose-500 font-bold">* الزامی</span>
                </label>
                <input
                  required
                  type="text"
                  placeholder="مثال: دستگاه اکسترودر دو مارپیچ خط ۱"
                  value={machine.name}
                  onChange={e => {
                    setMachine(p => ({ ...p, name: e.target.value }));
                    if (validationErrors.name) setValidationErrors(p => ({ ...p, name: '' }));
                  }}
                  className={`w-full text-sm rounded-lg border p-2.5 font-medium focus:ring-2 focus:ring-indigo-500 ${
                    validationErrors.name ? 'border-rose-500 bg-rose-50/30' : 'border-slate-300'
                  }`}
                />
                {validationErrors.name && (
                  <span className="text-[11px] text-rose-600 mt-1 block">{validationErrors.name}</span>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  کد دستگاه (کد انحصاری تگ) <span className="text-rose-500 font-bold">* الزامی</span>
                </label>
                <input
                  required
                  type="text"
                  placeholder="مثال: EXT-01 یا MC-104"
                  value={machine.code}
                  onChange={e => {
                    setMachine(p => ({ ...p, code: e.target.value }));
                    if (validationErrors.code) setValidationErrors(p => ({ ...p, code: '' }));
                  }}
                  className={`w-full text-sm rounded-lg border p-2.5 font-mono font-bold focus:ring-2 focus:ring-indigo-500 ${
                    validationErrors.code ? 'border-rose-500 bg-rose-50/30' : 'border-slate-300'
                  }`}
                />
                {validationErrors.code && (
                  <span className="text-[11px] text-rose-600 mt-1 block">{validationErrors.code}</span>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  مدل دستگاه <span className="text-rose-500 font-bold">* الزامی</span>
                </label>
                <input
                  required
                  type="text"
                  placeholder="مثال: EXT-90-PRO"
                  value={machine.generalSpecs.model || ''}
                  onChange={e => updateSpec('model', e.target.value)}
                  className={`w-full text-sm rounded-lg border p-2.5 font-medium focus:ring-2 focus:ring-indigo-500 ${
                    validationErrors.model ? 'border-rose-500 bg-rose-50/30' : 'border-slate-300'
                  }`}
                />
                {validationErrors.model && (
                  <span className="text-[11px] text-rose-600 mt-1 block">{validationErrors.model}</span>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  سال ساخت <span className="text-rose-500 font-bold">* الزامی</span>
                </label>
                <input
                  required
                  type="text"
                  placeholder="مثال: 1401 یا 2022"
                  value={machine.generalSpecs.yearBuilt || ''}
                  onChange={e => updateSpec('yearBuilt', e.target.value)}
                  className={`w-full text-sm rounded-lg border p-2.5 font-medium focus:ring-2 focus:ring-indigo-500 ${
                    validationErrors.yearBuilt ? 'border-rose-500 bg-rose-50/30' : 'border-slate-300'
                  }`}
                />
                {validationErrors.yearBuilt && (
                  <span className="text-[11px] text-rose-600 mt-1 block">{validationErrors.yearBuilt}</span>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  محل استقرار / سالن تولید
                </label>
                <input
                  type="text"
                  placeholder="مثال: سالن تولید ۱ - خط بسته‌بندی"
                  value={machine.generalSpecs.location || ''}
                  onChange={e => updateSpec('location', e.target.value)}
                  className="w-full text-sm border-slate-300 rounded-lg border p-2.5 focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  شرکت سازنده / برند
                </label>
                <input
                  type="text"
                  placeholder="مثال: کاویسا ماشین، Coperion، هاس"
                  value={machine.generalSpecs.manufacturer || ''}
                  onChange={e => updateSpec('manufacturer', e.target.value)}
                  className="w-full text-sm border-slate-300 rounded-lg border p-2.5 focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>
          </div>

          {/* Physical Dimensions (Mandatory: Length, Width, Height, Surface Area) */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-6 space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
                <Sliders className="w-5 h-5 text-indigo-600" />
                ابعاد فیزیکی و مساحت مفید دستگاه (الزامی)
              </h2>
              <span className="text-xs text-indigo-600 font-semibold">ذخیره در ابعاد فیزیکی دستگاه</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div className={`p-4 rounded-xl border ${validationErrors.length ? 'bg-rose-50/50 border-rose-400' : 'bg-slate-50 border-slate-200'}`}>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  طول دستگاه (mm) <span className="text-rose-500 font-bold">* الزامی</span>
                </label>
                <input
                  required
                  type="text"
                  placeholder="مثال: 4500"
                  value={machine.generalSpecs.dimensionsMm?.length || ''}
                  onChange={e => updateDim('length', e.target.value)}
                  className="w-full text-sm bg-white border-slate-300 rounded-lg border p-2 font-mono font-bold focus:ring-2 focus:ring-indigo-500"
                />
                <span className="text-[10px] text-slate-500 mt-1 block">طول بر حسب میلی‌متر</span>
              </div>

              <div className={`p-4 rounded-xl border ${validationErrors.width ? 'bg-rose-50/50 border-rose-400' : 'bg-slate-50 border-slate-200'}`}>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  عرض دستگاه (mm) <span className="text-rose-500 font-bold">* الزامی</span>
                </label>
                <input
                  required
                  type="text"
                  placeholder="مثال: 1600"
                  value={machine.generalSpecs.dimensionsMm?.width || ''}
                  onChange={e => updateDim('width', e.target.value)}
                  className="w-full text-sm bg-white border-slate-300 rounded-lg border p-2 font-mono font-bold focus:ring-2 focus:ring-indigo-500"
                />
                <span className="text-[10px] text-slate-500 mt-1 block">عرض بر حسب میلی‌متر</span>
              </div>

              <div className={`p-4 rounded-xl border ${validationErrors.height ? 'bg-rose-50/50 border-rose-400' : 'bg-slate-50 border-slate-200'}`}>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  ارتفاع دستگاه (mm) <span className="text-rose-500 font-bold">* الزامی</span>
                </label>
                <input
                  required
                  type="text"
                  placeholder="مثال: 2100"
                  value={machine.generalSpecs.dimensionsMm?.height || ''}
                  onChange={e => updateDim('height', e.target.value)}
                  className="w-full text-sm bg-white border-slate-300 rounded-lg border p-2 font-mono font-bold focus:ring-2 focus:ring-indigo-500"
                />
                <span className="text-[10px] text-slate-500 mt-1 block">ارتفاع بر حسب میلی‌متر</span>
              </div>

              <div className={`p-4 rounded-xl border ${validationErrors.usefulAreaM2 ? 'bg-rose-50/50 border-rose-400' : 'bg-indigo-50/70 border-indigo-200'}`}>
                <label className="block text-xs font-bold text-indigo-900 mb-1">
                  مساحت مفید (m²) <span className="text-rose-500 font-bold">* الزامی</span>
                </label>
                <input
                  required
                  type="text"
                  placeholder="مثال: 7.2"
                  value={machine.generalSpecs.usefulAreaM2 || ''}
                  onChange={e => updateSpec('usefulAreaM2', e.target.value)}
                  className="w-full text-sm bg-white border-indigo-300 rounded-lg border p-2 font-mono font-bold text-indigo-900 focus:ring-2 focus:ring-indigo-500"
                />
                <span className="text-[10px] text-indigo-600 mt-1 block">سطح اشغال مفید در کف سالن</span>
              </div>
            </div>
          </div>

          {/* Electrical Specs (Mandatory: Voltage, Frequency, Current, Power) */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-6 space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
                <Zap className="w-5 h-5 text-amber-500" />
                مشخصات الکتریکی و تغذیه دستگاه (الزامی)
              </h2>
              <span className="text-xs text-amber-700 font-semibold">ثبت ولتاژ، فرکانس، جریان و توان نامی در دیتابیس</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div className={`p-4 rounded-xl border ${validationErrors.voltageV ? 'bg-rose-50/50 border-rose-400' : 'bg-amber-50/60 border-amber-200'}`}>
                <label className="block text-xs font-bold text-amber-900 mb-1">
                  ولتاژ کاری (V) <span className="text-rose-500 font-bold">* الزامی</span>
                </label>
                <input
                  required
                  type="text"
                  placeholder="مثال: 380V سه فاز"
                  value={machine.generalSpecs.voltageV || ''}
                  onChange={e => updateSpec('voltageV', e.target.value)}
                  className="w-full text-sm bg-white border-amber-300 rounded-lg border p-2 font-mono font-bold focus:ring-2 focus:ring-amber-500"
                />
                <span className="text-[10px] text-amber-700 mt-1 block">ولتاژ تغذیه تابلوی دستگاه</span>
              </div>

              <div className={`p-4 rounded-xl border ${validationErrors.frequencyHz ? 'bg-rose-50/50 border-rose-400' : 'bg-amber-50/60 border-amber-200'}`}>
                <label className="block text-xs font-bold text-amber-900 mb-1">
                  فرکانس کاری (Hz) <span className="text-rose-500 font-bold">* الزامی</span>
                </label>
                <input
                  required
                  type="text"
                  placeholder="مثال: 50"
                  value={machine.generalSpecs.frequencyHz || '50'}
                  onChange={e => updateSpec('frequencyHz', e.target.value)}
                  className="w-full text-sm bg-white border-amber-300 rounded-lg border p-2 font-mono font-bold focus:ring-2 focus:ring-amber-500"
                />
                <span className="text-[10px] text-amber-700 mt-1 block">فرکانس استاندارد برق (50Hz)</span>
              </div>

              <div className={`p-4 rounded-xl border ${validationErrors.currentA ? 'bg-rose-50/50 border-rose-400' : 'bg-amber-50/60 border-amber-200'}`}>
                <label className="block text-xs font-bold text-amber-900 mb-1">
                  جریان نامی کل (A) <span className="text-rose-500 font-bold">* الزامی</span>
                </label>
                <input
                  required
                  type="text"
                  placeholder="مثال: 125"
                  value={machine.generalSpecs.currentA || ''}
                  onChange={e => updateSpec('currentA', e.target.value)}
                  className="w-full text-sm bg-white border-amber-300 rounded-lg border p-2 font-mono font-bold focus:ring-2 focus:ring-amber-500"
                />
                <span className="text-[10px] text-amber-700 mt-1 block">حداکثر آمپراژ زیر بار کامل</span>
              </div>

              <div className={`p-4 rounded-xl border ${validationErrors.powerKw ? 'bg-rose-50/50 border-rose-400' : 'bg-amber-50/60 border-amber-200'}`}>
                <label className="block text-xs font-bold text-amber-900 mb-1">
                  توان نامی کل (kW) <span className="text-rose-500 font-bold">* الزامی</span>
                </label>
                <input
                  required
                  type="text"
                  placeholder="مثال: 55"
                  value={machine.generalSpecs.powerKw || ''}
                  onChange={e => updateSpec('powerKw', e.target.value)}
                  className="w-full text-sm bg-white border-amber-300 rounded-lg border p-2 font-mono font-bold focus:ring-2 focus:ring-amber-500"
                />
                <span className="text-[10px] text-amber-700 mt-1 block">مجموع توان الکترومکانیکی دستگاه</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SECTION 2: STRUCTURED MOTOR SPECIFICATIONS & AUXILIARY MOTORS */}
      {/* ========================================================================= */}
      {activeTab === 'motors' && (
        <div className="space-y-6">
          {/* Hero Structured Motor Specifications Card (nested object on the machine record) */}
          <div className="bg-gradient-to-br from-indigo-50/90 via-white to-violet-50/70 rounded-xl border-2 border-indigo-200 shadow-xs p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-indigo-100 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <div className="p-2 bg-indigo-600 text-white rounded-lg shadow-2xs">
                    <Zap className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-slate-900">
                      مشخصات ساختاریافته موتور (Motor Specifications)
                    </h2>
                    <p className="text-xs text-indigo-700 font-medium mt-0.5">
                      این اطلاعات به صورت آبجکت تودرتوی <code className="bg-indigo-100/70 px-1 py-0.5 rounded font-mono text-[11px]">motorSpecifications</code> در رکورد دستگاه ذخیره می‌شود.
                    </p>
                  </div>
                </div>
              </div>
              <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-indigo-100 text-indigo-800 border border-indigo-200">
                Nested Object
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
              {/* Application */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  کاربرد موتور (Application)
                </label>
                <input
                  type="text"
                  placeholder="مثال: موتور اصلی اکسترودر، درایو درام"
                  value={machine.motorSpecifications?.application || ''}
                  onChange={e => updateMotorSpec('application', e.target.value)}
                  className="w-full text-xs bg-white border-slate-300 rounded-lg border p-2.5 focus:ring-2 focus:ring-indigo-500 font-medium"
                />
              </div>

              {/* Manufacturer */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  سازنده موتور (Manufacturer)
                </label>
                <input
                  type="text"
                  placeholder="مثال: ABB، موتوژن، زیمنس، وم"
                  value={machine.motorSpecifications?.manufacturer || ''}
                  onChange={e => updateMotorSpec('manufacturer', e.target.value)}
                  className="w-full text-xs bg-white border-slate-300 rounded-lg border p-2.5 focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              {/* Serial Number */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  شماره سریال موتور (Serial Number)
                </label>
                <input
                  type="text"
                  placeholder="مثال: SN-ABB-88219"
                  value={machine.motorSpecifications?.serialNumber || ''}
                  onChange={e => updateMotorSpec('serialNumber', e.target.value)}
                  className="w-full text-xs bg-white border-slate-300 rounded-lg border p-2.5 font-mono focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              {/* Motor Type */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  نوع موتور (Motor Type)
                </label>
                <input
                  type="text"
                  placeholder="مثال: سه فاز القایی قفس سنجابی، سروو، DC"
                  value={machine.motorSpecifications?.motorType || ''}
                  onChange={e => updateMotorSpec('motorType', e.target.value)}
                  className="w-full text-xs bg-white border-slate-300 rounded-lg border p-2.5 focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              {/* Current */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  جریان موتور (Current - A)
                </label>
                <input
                  type="text"
                  placeholder="مثال: 85"
                  value={machine.motorSpecifications?.current || ''}
                  onChange={e => updateMotorSpec('current', e.target.value)}
                  className="w-full text-xs bg-white border-slate-300 rounded-lg border p-2.5 font-mono font-bold focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              {/* Power */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  توان موتور (Power - kW)
                </label>
                <input
                  type="text"
                  placeholder="مثال: 45"
                  value={machine.motorSpecifications?.power || ''}
                  onChange={e => updateMotorSpec('power', e.target.value)}
                  className="w-full text-xs bg-white border-slate-300 rounded-lg border p-2.5 font-mono font-bold focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              {/* RPM */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  دور موتور (RPM)
                </label>
                <input
                  type="text"
                  placeholder="مثال: 1480"
                  value={machine.motorSpecifications?.rpm || ''}
                  onChange={e => updateMotorSpec('rpm', e.target.value)}
                  className="w-full text-xs bg-white border-slate-300 rounded-lg border p-2.5 font-mono font-bold focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              {/* Power Factor */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  ضریب قدرت موتور (Power Factor - cos φ)
                </label>
                <input
                  type="text"
                  placeholder="مثال: 0.86"
                  value={machine.motorSpecifications?.powerFactor || ''}
                  onChange={e => updateMotorSpec('powerFactor', e.target.value)}
                  className="w-full text-xs bg-white border-slate-300 rounded-lg border p-2.5 font-mono focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>
          </div>

          {/* Auxiliary & Additional Motors List */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                  <Zap className="w-4 h-4 text-indigo-600" />
                  موتورهای کمکی و جانبی دستگاه ({Math.max(0, machine.motors.length - 1)} موتور کمکی)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  جهت ثبت موتورهای فن، پمپ هیدرولیک، روغن‌کاری، وکیوم و نوار نقاله‌های متصل به دستگاه
                </p>
              </div>
              <button
                type="button"
                onClick={addAuxiliaryMotor}
                className="inline-flex items-center px-3 py-1.5 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200 rounded-lg text-xs font-bold transition-colors cursor-pointer"
              >
                <Plus className="ml-1 h-3.5 w-3.5" />
                افزودن موتور کمکی
              </button>
            </div>

            {machine.motors.length <= 1 ? (
              <div className="text-center py-6 bg-slate-50 rounded-xl border border-dashed border-slate-300 text-xs text-slate-500">
                موتور کمکی دیگری ثبت نشده است. در صورت وجود پمپ وکیوم، فن یا گیربکس کمکی از دکمه فوق استفاده کنید.
              </div>
            ) : (
              <div className="space-y-4">
                {machine.motors.slice(1).map((m, index) => (
                  <div
                    key={m.id}
                    className="bg-slate-50 border border-slate-200 rounded-xl p-4 relative space-y-3"
                  >
                    <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                      <span className="text-xs font-bold text-slate-700 bg-white px-2 py-0.5 rounded border border-slate-200">
                        موتور کمکی #{index + 1}: {m.application || 'بدون نام'}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeMotor(m.id)}
                        className="text-rose-600 hover:text-rose-800 text-xs font-semibold flex items-center gap-1 bg-white hover:bg-rose-50 px-2 py-1 rounded border border-rose-200 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        حذف
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">کاربرد</label>
                        <input
                          type="text"
                          value={m.application}
                          onChange={e => updateAuxMotor(m.id, 'application', e.target.value)}
                          className="w-full text-xs bg-white border-slate-300 rounded border p-2"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">سازنده</label>
                        <input
                          type="text"
                          value={m.manufacturer}
                          onChange={e => updateAuxMotor(m.id, 'manufacturer', e.target.value)}
                          className="w-full text-xs bg-white border-slate-300 rounded border p-2"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">توان (kW)</label>
                        <input
                          type="text"
                          value={m.powerKw}
                          onChange={e => updateAuxMotor(m.id, 'powerKw', e.target.value)}
                          className="w-full text-xs bg-white border-slate-300 rounded border p-2 font-mono font-bold"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">جریان (A)</label>
                        <input
                          type="text"
                          value={m.currentA}
                          onChange={e => updateAuxMotor(m.id, 'currentA', e.target.value)}
                          className="w-full text-xs bg-white border-slate-300 rounded border p-2 font-mono font-bold"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SECTION 3: KEY PARTS (ردیف ، نام، مشخصات کلی، تعداد) */}
      {/* ========================================================================= */}
      {activeTab === 'parts' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
                <Cpu className="w-5 h-5 text-indigo-600" />
                قطعات اصلی دستگاه ({machine.parts.length} قطعه ثبت شده)
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                شامل ردیف، نام قطعه، مشخصات کلی و تعداد جهت مدیریت قطعات یدکی و پیشگیری از توقف
              </p>
            </div>
            <button
              type="button"
              onClick={addPart}
              className="inline-flex items-center px-3.5 py-2 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200 rounded-lg text-xs font-bold transition-colors cursor-pointer"
            >
              <Plus className="ml-1.5 h-4 w-4" />
              افزودن قطعه جدید
            </button>
          </div>

          {machine.parts.length === 0 ? (
            <div className="text-center py-12 bg-slate-50 rounded-xl border border-dashed border-slate-300">
              <Cpu className="w-10 h-10 text-slate-400 mx-auto mb-2" />
              <p className="text-sm font-bold text-slate-700">هیچ قطعه اصلی برای این دستگاه ثبت نشده است.</p>
              <button
                type="button"
                onClick={addPart}
                className="mt-4 inline-flex items-center px-4 py-2 bg-indigo-600 text-white rounded-lg text-xs font-bold hover:bg-indigo-700"
              >
                <Plus className="ml-1.5 h-4 w-4" />
                افزودن اولین قطعه
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="min-w-full divide-y divide-slate-200 text-right text-xs">
                <thead className="bg-slate-100/80">
                  <tr>
                    <th className="px-4 py-3 font-bold text-slate-700 w-16 text-center">ردیف</th>
                    <th className="px-4 py-3 font-bold text-slate-700 min-w-[200px]">نام قطعه</th>
                    <th className="px-4 py-3 font-bold text-slate-700 min-w-[300px]">مشخصات کلی (ابعاد، پارت نامبر، متریال)</th>
                    <th className="px-4 py-3 font-bold text-slate-700 w-28 text-center">تعداد</th>
                    <th className="px-4 py-3 font-bold text-slate-700 w-16 text-center">عملیات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white">
                  {machine.parts.map((part, index) => (
                    <tr key={part.id} className="hover:bg-slate-50/80">
                      <td className="px-4 py-3 text-center font-bold font-mono text-slate-500">
                        {index + 1}
                      </td>
                      <td className="px-4 py-3">
                        <input
                          type="text"
                          placeholder="مثال: بیرینگ هوزینگ ماردون"
                          value={part.name}
                          onChange={e => updatePart(part.id, 'name', e.target.value)}
                          className="w-full text-xs border-slate-300 rounded-md border p-2 focus:ring-1 focus:ring-indigo-500 font-medium"
                        />
                      </td>
                      <td className="px-4 py-3">
                        <input
                          type="text"
                          placeholder="مثال: SKF 6208 2RS - قطر داخلی 40mm"
                          value={part.generalSpecs}
                          onChange={e => updatePart(part.id, 'generalSpecs', e.target.value)}
                          className="w-full text-xs border-slate-300 rounded-md border p-2 focus:ring-1 focus:ring-indigo-500"
                        />
                      </td>
                      <td className="px-4 py-3 text-center">
                        <input
                          type="text"
                          placeholder="مثال: ۱ ست یا ۴ عدد"
                          value={part.quantity}
                          onChange={e => updatePart(part.id, 'quantity', e.target.value)}
                          className="w-full text-xs border-slate-300 rounded-md border p-2 text-center font-mono font-bold text-indigo-700 focus:ring-1 focus:ring-indigo-500"
                        />
                      </td>
                      <td className="px-4 py-3 text-center">
                        <button
                          type="button"
                          onClick={() => removePart(part.id)}
                          className="text-slate-400 hover:text-rose-600 transition-colors p-1"
                          title="حذف این قطعه"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* SECTION 4: CONSUMABLES & LUBRICANTS */}
      {/* ========================================================================= */}
      {activeTab === 'consumables' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
                <Droplets className="w-5 h-5 text-indigo-600" />
                مواد مصرفی و روانکارها ({machine.consumables.length} ردیف مصرفی)
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                نوع ماده، میزان مصرف، معادل مصرف، دوره تعویض مصرف و دستورالعمل نگهداری
              </p>
            </div>
            <button
              type="button"
              onClick={addConsumable}
              className="inline-flex items-center px-3.5 py-2 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200 rounded-lg text-xs font-bold transition-colors cursor-pointer"
            >
              <Plus className="ml-1.5 h-4 w-4" />
              افزودن ماده مصرفی
            </button>
          </div>

          {machine.consumables.length === 0 ? (
            <div className="text-center py-12 bg-slate-50 rounded-xl border border-dashed border-slate-300">
              <Droplets className="w-10 h-10 text-slate-400 mx-auto mb-2" />
              <p className="text-sm font-bold text-slate-700">هیچ ماده مصرفی برای این دستگاه ثبت نشده است.</p>
              <button
                type="button"
                onClick={addConsumable}
                className="mt-4 inline-flex items-center px-4 py-2 bg-indigo-600 text-white rounded-lg text-xs font-bold hover:bg-indigo-700"
              >
                <Plus className="ml-1.5 h-4 w-4" />
                افزودن اولین ماده مصرفی
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="min-w-full divide-y divide-slate-200 text-right text-xs">
                <thead className="bg-slate-100/80">
                  <tr>
                    <th className="px-4 py-3 font-bold text-slate-700 min-w-[180px]">نوع ماده مصرفی</th>
                    <th className="px-4 py-3 font-bold text-slate-700 w-32">میزان مصرف</th>
                    <th className="px-4 py-3 font-bold text-slate-700 min-w-[200px]">معادل مصرف (برند/گرید)</th>
                    <th className="px-4 py-3 font-bold text-slate-700 min-w-[170px]">دوره تعویض مصرف</th>
                    <th className="px-4 py-3 font-bold text-slate-700 min-w-[240px]">توضیحات و دستورالعمل</th>
                    <th className="px-4 py-3 font-bold text-slate-700 w-16 text-center">عملیات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white">
                  {machine.consumables.map(c => (
                    <tr key={c.id} className="hover:bg-slate-50/80">
                      <td className="px-4 py-3">
                        <input
                          type="text"
                          placeholder="مثال: روغن گیربکس ۲۲۰"
                          value={c.materialType}
                          onChange={e => updateConsumable(c.id, 'materialType', e.target.value)}
                          className="w-full text-xs border-slate-300 rounded-md border p-2 focus:ring-1 focus:ring-indigo-500 font-medium"
                        />
                      </td>
                      <td className="px-4 py-3">
                        <input
                          type="text"
                          placeholder="مثال: ۱۸ لیتر"
                          value={c.consumptionRate}
                          onChange={e => updateConsumable(c.id, 'consumptionRate', e.target.value)}
                          className="w-full text-xs border-slate-300 rounded-md border p-2 focus:ring-1 focus:ring-indigo-500 font-bold"
                        />
                      </td>
                      <td className="px-4 py-3">
                        <input
                          type="text"
                          placeholder="مثال: بهران بردبار ۲۲۰ یا Shell Omala"
                          value={c.equivalentConsumption}
                          onChange={e => updateConsumable(c.id, 'equivalentConsumption', e.target.value)}
                          className="w-full text-xs border-slate-300 rounded-md border p-2 focus:ring-1 focus:ring-indigo-500"
                        />
                      </td>
                      <td className="px-4 py-3">
                        <input
                          type="text"
                          placeholder="مثال: هر ۱۰۰۰ ساعت کارکرد"
                          value={c.replacementPeriod}
                          onChange={e => updateConsumable(c.id, 'replacementPeriod', e.target.value)}
                          className="w-full text-xs border-slate-300 rounded-md border p-2 focus:ring-1 focus:ring-indigo-500"
                        />
                      </td>
                      <td className="px-4 py-3">
                        <input
                          type="text"
                          placeholder="مثال: همراه با تعویض فیلتر خط مکش"
                          value={c.description}
                          onChange={e => updateConsumable(c.id, 'description', e.target.value)}
                          className="w-full text-xs border-slate-300 rounded-md border p-2 focus:ring-1 focus:ring-indigo-500"
                        />
                      </td>
                      <td className="px-4 py-3 text-center">
                        <button
                          type="button"
                          onClick={() => removeConsumable(c.id)}
                          className="text-slate-400 hover:text-rose-600 transition-colors p-1"
                          title="حذف"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* SECTION 5: ATTACHMENTS (الحاقیات دستگاه) */}
      {/* ========================================================================= */}
      {activeTab === 'attachments' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-6 space-y-6">
          <div className="border-b border-slate-100 pb-4">
            <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
              <Paperclip className="w-5 h-5 text-indigo-600" />
              الحاقیات و تجهیزات همراه دستگاه
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              متعلقات جانبی نظیر چیلر، قیف فیدر، یونیت وکیوم، کابل‌های رابط و سیستم‌های تغذیه
            </p>
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              placeholder="شرح الحاقیه جدید (مثال: چیلر صنعتی خنک‌کننده آب مدار بسته ۵ تن)"
              value={newAttachmentInput}
              onChange={e => setNewAttachmentInput(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddAttachment();
                }
              }}
              className="flex-1 text-sm border-slate-300 rounded-lg border p-2.5 focus:ring-2 focus:ring-indigo-500"
            />
            <button
              type="button"
              onClick={handleAddAttachment}
              className="inline-flex items-center px-4 py-2 bg-indigo-600 text-white text-xs font-bold rounded-lg hover:bg-indigo-700 shadow-xs"
            >
              <Plus className="ml-1 h-4 w-4" />
              افزودن
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
            {(machine.attachments || []).map((att, index) => (
              <div
                key={index}
                className="flex items-center justify-between p-3.5 bg-slate-50 border border-slate-200 rounded-xl"
              >
                <div className="flex items-center gap-2.5">
                  <span className="w-6 h-6 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-xs font-bold font-mono">
                    {index + 1}
                  </span>
                  <span className="text-xs font-semibold text-slate-800">{att}</span>
                </div>
                <button
                  type="button"
                  onClick={() => handleRemoveAttachment(index)}
                  className="text-slate-400 hover:text-rose-600 transition-colors p-1"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
            {(!machine.attachments || machine.attachments.length === 0) && (
              <div className="col-span-2 text-center py-8 text-xs text-slate-500 border border-dashed border-slate-200 rounded-xl">
                هیچ الحاقیه‌ای ثبت نشده است.
              </div>
            )}
          </div>
        </div>
      )}
    </form>
  );
}
