import React, { useState } from 'react';
import { useCMMS } from '../context/CMMSContext';
import { useMachines } from '../context/MachineContext';
import { RCARecord, KnowledgeArticle } from '../types';
import { 
  BookOpen, HelpCircle, FileText, Search, Plus, 
  CheckCircle2, AlertTriangle, ShieldCheck, ChevronDown, 
  ChevronUp, Wrench, FileSpreadsheet, Eye, X, Download, HardDrive
} from 'lucide-react';
import { downloadCSV } from '../lib/exportExcel';

export default function KnowledgeBase() {
  const { rcaRecords, addRCARecord, knowledgeArticles } = useCMMS();
  const { machines } = useMachines();

  const [activeTab, setActiveTab] = useState<'rca' | 'articles' | 'schematics'>('rca');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  // Modals
  const [showNewRCAModal, setShowNewRCAModal] = useState(false);
  const [viewingRCA, setViewingRCA] = useState<RCARecord | null>(null);

  // Expanded article cards
  const [expandedArticles, setExpandedArticles] = useState<Record<string, boolean>>({
    'kb-01': true // default expand first
  });

  // New RCA Form state
  const [newRCA, setNewRCA] = useState({
    machineId: '',
    failureTitle: '',
    problemStatement: '',
    why1: '',
    why2: '',
    why3: '',
    why4: '',
    why5: '',
    rootCause: '',
    correctiveAction: '',
    preventiveAction: '',
    teamLeader: '',
    status: 'open' as RCARecord['status']
  });

  // Filtered Articles
  const filteredArticles = knowledgeArticles.filter((a) => {
    const matchesSearch = 
      a.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      a.machineType.toLowerCase().includes(searchQuery.toLowerCase()) ||
      a.symptoms.some(s => s.toLowerCase().includes(searchQuery.toLowerCase())) ||
      a.possibleCauses.some(c => c.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesCategory = selectedCategory === 'all' || a.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  // Filtered RCA
  const filteredRCA = rcaRecords.filter((r) => {
    return (
      r.failureTitle.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.machineName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.rootCause.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.teamLeader.toLowerCase().includes(searchQuery.toLowerCase())
    );
  });

  // Pre-loaded factory technical diagrams and schematics
  const technicalSchematics = [
    {
      id: 'doc-01',
      title: 'نقشه کامل هیدرولیک و بلوک‌های منیفولد پرس ۱۶۰۰ تن',
      category: 'هیدرولیک',
      machine: 'پرس هیدرولیک ۱۶۰۰ تن کشش عمیق',
      code: '81301',
      format: 'PDF / CAD',
      size: '14.8 MB',
      updated: '1403/05/10'
    },
    {
      id: 'doc-02',
      title: 'دیاگرام اتصالات برق قدرت و PLC زیمنس کوره پیش‌گرم',
      category: 'برق و اتوماسیون',
      machine: 'کوره پیش گرم فورج ۲۴ اینچ',
      code: '81501',
      format: 'PDF',
      size: '8.4 MB',
      updated: '1403/04/18'
    },
    {
      id: 'doc-03',
      title: 'دفترچه قطعات یدکی و کاتالوگ اره نواری اتومات کارلووس',
      category: 'مکانیک',
      machine: 'اره نواری کارلووس ایتالیا',
      code: '81101',
      format: 'PDF',
      size: '22.1 MB',
      updated: '1402/11/05'
    },
    {
      id: 'doc-04',
      title: 'دستورالعمل سرویس کمپرسور اسکرو و دیاگرام درایر تبریدی',
      category: 'تاسیسات',
      machine: 'کمپرسور اسکرو کارخانه هوای فشرده',
      code: '83501c',
      format: 'PDF',
      size: '6.2 MB',
      updated: '1403/06/01'
    }
  ];

  const handleSaveRCA = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRCA.failureTitle || !newRCA.machineId) return;

    const machine = machines.find(m => m.id === newRCA.machineId);

    addRCARecord({
      machineId: newRCA.machineId,
      machineName: machine?.name || 'دستگاه نامشخص',
      date: new Date().toLocaleDateString('fa-IR'),
      failureTitle: newRCA.failureTitle,
      problemStatement: newRCA.problemStatement,
      why1: newRCA.why1,
      why2: newRCA.why2,
      why3: newRCA.why3,
      why4: newRCA.why4,
      why5: newRCA.why5,
      rootCause: newRCA.rootCause,
      correctiveAction: newRCA.correctiveAction,
      preventiveAction: newRCA.preventiveAction,
      teamLeader: newRCA.teamLeader || 'سرپرست نت',
      status: newRCA.status
    });

    setShowNewRCAModal(false);
    setNewRCA({
      machineId: '',
      failureTitle: '',
      problemStatement: '',
      why1: '',
      why2: '',
      why3: '',
      why4: '',
      why5: '',
      rootCause: '',
      correctiveAction: '',
      preventiveAction: '',
      teamLeader: '',
      status: 'open'
    });
  };

  const exportRCAToExcel = () => {
    const headers = [
      'دستگاه',
      'عنوان خرابی',
      'تاریخ وقوع',
      'بیان مسئله',
      'چرا ۱',
      'چرا ۲',
      'چرا ۳',
      'چرا ۴',
      'چرا ۵',
      'علت ریشه‌ای اصلی (Root Cause)',
      'اقدام اصلاحی فوری',
      'اقدام پیشگیرانه پایدار',
      'مسئول تیم تحلیل',
      'وضعیت اقدام'
    ];

    const rows = rcaRecords.map(r => [
      r.machineName,
      r.failureTitle,
      r.date,
      r.problemStatement,
      r.why1,
      r.why2,
      r.why3,
      r.why4,
      r.why5,
      r.rootCause,
      r.correctiveAction,
      r.preventiveAction,
      r.teamLeader,
      r.status === 'verified' ? 'تایید و تثبیت شده' : r.status === 'implemented' ? 'اجرا شده' : 'در دست اقدام'
    ]);

    downloadCSV(`گزارش_تحلیل_علل_ریشه_ای_خرابی_RCA_${new Date().toISOString().split('T')[0]}`, [headers, ...rows]);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-indigo-50 text-indigo-700 rounded-lg">
            <BookOpen className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              عیب‌یابی ریشه‌ای (RCA / 5-Why) و پایگاه دانش فنی کارخانه
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              تحلیل ریشه‌ای توقفات خط تولید با متدولوژی ۵-چرا، راهنمای رفع خطاهای فنی و آرشیو نقشه‌های هیدرولیک و برق
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={exportRCAToExcel}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 text-xs font-semibold rounded-lg shadow-xs transition-colors cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            خروجی اکسل RCA
          </button>
          <button
            onClick={() => setShowNewRCAModal(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg shadow-xs transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            ثبت تحلیل ۵-چرا (RCA جدید)
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center border-b border-slate-200 bg-white px-4 rounded-xl shadow-xs">
        <button
          onClick={() => setActiveTab('rca')}
          className={`py-3.5 px-4 text-xs font-bold border-b-2 transition-colors cursor-pointer flex items-center gap-2 ${
            activeTab === 'rca'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <AlertTriangle className="w-4 h-4" />
          پرونده‌های تحلیل علل ریشه‌ای ۵-چرا ({rcaRecords.length})
        </button>
        <button
          onClick={() => setActiveTab('articles')}
          className={`py-3.5 px-4 text-xs font-bold border-b-2 transition-colors cursor-pointer flex items-center gap-2 ${
            activeTab === 'articles'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <HelpCircle className="w-4 h-4" />
          راهنماهای عیب‌یابی سریع خط تولید ({knowledgeArticles.length})
        </button>
        <button
          onClick={() => setActiveTab('schematics')}
          className={`py-3.5 px-4 text-xs font-bold border-b-2 transition-colors cursor-pointer flex items-center gap-2 ${
            activeTab === 'schematics'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <HardDrive className="w-4 h-4" />
          آرشیو نقشه‌ها و نقشه‌خوانی فنی ({technicalSchematics.length})
        </button>
      </div>

      {/* TAB 1: RCA 5-Why Records */}
      {activeTab === 'rca' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredRCA.map((rca) => (
              <div 
                key={rca.id} 
                className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs hover:border-indigo-300 transition-all space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-mono text-indigo-600 font-bold bg-indigo-50 px-2 py-0.5 rounded">
                    {rca.machineName}
                  </span>
                  <span className="text-[11px] font-mono text-slate-400">{rca.date}</span>
                </div>

                <h3 className="font-bold text-sm text-slate-900">{rca.failureTitle}</h3>

                <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                  {rca.problemStatement}
                </p>

                <div className="bg-rose-50/60 border border-rose-100 rounded-lg p-2.5 text-xs text-rose-900">
                  <span className="font-bold block mb-0.5 text-[11px]">علت ریشه‌ای اصلی (Root Cause):</span>
                  <span>{rca.rootCause}</span>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                  <span className="text-slate-500">مسئول تحلیل: <strong>{rca.teamLeader}</strong></span>
                  <button
                    onClick={() => setViewingRCA(rca)}
                    className="inline-flex items-center gap-1 text-indigo-600 hover:text-indigo-800 font-semibold cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    مشاهده زنجیره ۵-چرا
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: Troubleshooting Guides */}
      {activeTab === 'articles' && (
        <div className="space-y-4">
          <div className="space-y-3">
            {filteredArticles.map((article) => {
              const isExpanded = expandedArticles[article.id];

              return (
                <div key={article.id} className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
                  <div
                    onClick={() => setExpandedArticles(prev => ({ ...prev, [article.id]: !prev[article.id] }))}
                    className="p-4 flex items-center justify-between cursor-pointer hover:bg-slate-50 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-amber-50 text-amber-700 rounded-lg">
                        <Wrench className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-slate-900">{article.title}</h3>
                        <span className="text-xs text-slate-500 mt-0.5 block font-mono">
                          دستگاه‌های مرتبط: {article.machineType}
                        </span>
                      </div>
                    </div>
                    {isExpanded ? <ChevronUp className="w-5 h-5 text-slate-400" /> : <ChevronDown className="w-5 h-5 text-slate-400" />}
                  </div>

                  {isExpanded && (
                    <div className="p-5 pt-0 border-t border-slate-100 bg-slate-50/40 space-y-4 text-xs">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3">
                        {/* Symptoms */}
                        <div className="bg-white p-3.5 rounded-lg border border-slate-200">
                          <span className="font-bold text-slate-800 block mb-2 flex items-center gap-1.5 text-rose-700">
                            <AlertTriangle className="w-4 h-4" />
                            علائم و نشانه‌های خرابی:
                          </span>
                          <ul className="list-disc list-inside space-y-1 text-slate-600 pr-1 leading-relaxed">
                            {article.symptoms.map((s, idx) => (
                              <li key={idx}>{s}</li>
                            ))}
                          </ul>
                        </div>

                        {/* Possible Causes */}
                        <div className="bg-white p-3.5 rounded-lg border border-slate-200">
                          <span className="font-bold text-slate-800 block mb-2 flex items-center gap-1.5 text-amber-700">
                            <HelpCircle className="w-4 h-4" />
                            علل محتمل فنی:
                          </span>
                          <ul className="list-disc list-inside space-y-1 text-slate-600 pr-1 leading-relaxed">
                            {article.possibleCauses.map((c, idx) => (
                              <li key={idx}>{c}</li>
                            ))}
                          </ul>
                        </div>
                      </div>

                      {/* Solution Steps */}
                      <div className="bg-white p-3.5 rounded-lg border border-slate-200">
                        <span className="font-bold text-slate-800 block mb-2 flex items-center gap-1.5 text-emerald-700">
                          <CheckCircle2 className="w-4 h-4" />
                          مراحل گام به گام رفع عیب و بازرسی:
                        </span>
                        <div className="space-y-2 text-slate-700 pr-1 leading-relaxed">
                          {article.solutionSteps.map((step, idx) => (
                            <div key={idx} className="flex items-start gap-2">
                              <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 font-mono font-bold flex items-center justify-center shrink-0 text-[10px]">
                                {idx + 1}
                              </span>
                              <span>{step}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Safety Precautions */}
                      <div className="bg-rose-50/70 border border-rose-200 p-3 rounded-lg text-rose-900">
                        <span className="font-bold block mb-1 text-[11px] flex items-center gap-1">
                          <ShieldCheck className="w-4 h-4 text-rose-600" />
                          نکات ایمنی حیاتی حین مداخله فنی (Safety / LOTO):
                        </span>
                        <ul className="list-disc list-inside space-y-0.5 text-[11px] text-rose-800 pr-1">
                          {article.safetyPrecautions.map((safe, idx) => (
                            <li key={idx}>{safe}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: Schematics Vault */}
      {activeTab === 'schematics' && (
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-bold text-slate-800">
                مخزن مرکزی اسناد فنی، دیاگرام‌های هیدرولیک و نقشه‌های الکتریکال کارخانه
              </h3>
              <span className="text-xs text-indigo-600 font-medium">۴ سند بارگذاری شده</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {technicalSchematics.map((doc) => (
                <div key={doc.id} className="border border-slate-200 rounded-xl p-4 hover:border-indigo-400 transition-colors flex items-start justify-between">
                  <div className="space-y-1">
                    <span className="text-[10px] bg-slate-100 text-slate-600 font-mono px-2 py-0.5 rounded font-bold">
                      {doc.category}
                    </span>
                    <h4 className="font-bold text-sm text-slate-900 mt-1">{doc.title}</h4>
                    <span className="text-xs text-slate-500 block font-mono">مربوط به: {doc.machine}</span>
                    <div className="text-[11px] text-slate-400 font-mono pt-1">
                      فرمت: {doc.format} · حجم: {doc.size} · به‌روزرسانی: {doc.updated}
                    </div>
                  </div>
                  <button
                    onClick={() => alert(`در حال آماده‌سازی و دانلود فایل: ${doc.title}`)}
                    className="p-2 text-indigo-600 hover:text-indigo-800 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-colors cursor-pointer"
                    title="دانلود سند فنی"
                  >
                    <Download className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 5-Why Detailed Modal */}
      {viewingRCA && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full overflow-hidden border border-slate-200 max-h-[90vh] flex flex-col">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-amber-400" />
                <h3 className="font-bold text-sm">شناسنامه تحلیل علل ریشه‌ای ۵-چرا (Root Cause Analysis)</h3>
              </div>
              <button
                onClick={() => setViewingRCA(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 overflow-y-auto flex-1 text-xs">
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm text-slate-900">{viewingRCA.failureTitle}</span>
                  <span className="font-mono text-slate-500">{viewingRCA.date}</span>
                </div>
                <div className="text-slate-600 font-mono text-[11px]">
                  دستگاه: <strong>{viewingRCA.machineName}</strong> | سرپرست تیم: <strong>{viewingRCA.teamLeader}</strong>
                </div>
              </div>

              <div>
                <span className="font-bold text-slate-800 block mb-1">بیان دقیق مسئله خرابی:</span>
                <p className="text-slate-700 bg-slate-50 p-3 rounded-lg border border-slate-100 leading-relaxed">
                  {viewingRCA.problemStatement}
                </p>
              </div>

              {/* 5-Why Chain */}
              <div className="space-y-2">
                <span className="font-bold text-slate-800 block">زنجیره پرسش‌های ۵-چرا (Why Tree):</span>
                
                <div className="space-y-2 bg-indigo-50/40 p-3 rounded-xl border border-indigo-100">
                  <div className="p-2 bg-white rounded border border-indigo-100">
                    <strong className="text-indigo-700 block text-[11px] mb-0.5">چرا ۱:</strong>
                    <span className="text-slate-700">{viewingRCA.why1}</span>
                  </div>
                  <div className="p-2 bg-white rounded border border-indigo-100">
                    <strong className="text-indigo-700 block text-[11px] mb-0.5">چرا ۲:</strong>
                    <span className="text-slate-700">{viewingRCA.why2}</span>
                  </div>
                  <div className="p-2 bg-white rounded border border-indigo-100">
                    <strong className="text-indigo-700 block text-[11px] mb-0.5">چرا ۳:</strong>
                    <span className="text-slate-700">{viewingRCA.why3}</span>
                  </div>
                  <div className="p-2 bg-white rounded border border-indigo-100">
                    <strong className="text-indigo-700 block text-[11px] mb-0.5">چرا ۴:</strong>
                    <span className="text-slate-700">{viewingRCA.why4}</span>
                  </div>
                  <div className="p-2 bg-white rounded border border-indigo-100">
                    <strong className="text-indigo-700 block text-[11px] mb-0.5">چرا ۵:</strong>
                    <span className="text-slate-700">{viewingRCA.why5}</span>
                  </div>
                </div>
              </div>

              {/* Root Cause & Actions */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <div className="bg-rose-50 p-3 rounded-xl border border-rose-200">
                  <span className="font-bold text-rose-900 block mb-1">اقدام اصلاحی فوری (Corrective):</span>
                  <p className="text-rose-800 text-[11px] leading-relaxed">{viewingRCA.correctiveAction}</p>
                </div>
                <div className="bg-emerald-50 p-3 rounded-xl border border-emerald-200">
                  <span className="font-bold text-emerald-900 block mb-1">اقدام پیشگیرانه ریشه‌ای (Preventive):</span>
                  <p className="text-emerald-800 text-[11px] leading-relaxed">{viewingRCA.preventiveAction}</p>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 flex justify-end">
                <button
                  onClick={() => setViewingRCA(null)}
                  className="px-5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg font-semibold transition-colors"
                >
                  بستن پنجره
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* New 5-Why RCA Modal */}
      {showNewRCAModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl max-w-xl w-full overflow-hidden border border-slate-200 max-h-[90vh] flex flex-col">
            <div className="px-6 py-4 bg-indigo-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Plus className="w-5 h-5 text-indigo-300" />
                <h3 className="font-bold text-sm">ثبت پرونده جدید تحلیل ۵-چرا (5-Why Analysis)</h3>
              </div>
              <button
                onClick={() => setShowNewRCAModal(false)}
                className="p-1 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveRCA} className="p-6 space-y-4 overflow-y-auto flex-1 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">دستگاه مورد تحلیل *</label>
                  <select
                    value={newRCA.machineId}
                    onChange={(e) => setNewRCA({ ...newRCA, machineId: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    required
                  >
                    <option value="">انتخاب دستگاه...</option>
                    {machines.map((m) => (
                      <option key={m.id} value={m.id}>{m.code} - {m.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">سرپرست تیم تحلیل</label>
                  <input
                    type="text"
                    value={newRCA.teamLeader}
                    onChange={(e) => setNewRCA({ ...newRCA, teamLeader: e.target.value })}
                    placeholder="مثال: مهندس علیزاده"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">عنوان حادثه یا خرابی *</label>
                <input
                  type="text"
                  value={newRCA.failureTitle}
                  onChange={(e) => setNewRCA({ ...newRCA, failureTitle: e.target.value })}
                  placeholder="مثال: شکستن مکرر شفت یا سوختن الکتروموتور اصلی"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  required
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">شرح دقیق و بیان صورت مسئله (Problem Statement)</label>
                <textarea
                  rows={2}
                  value={newRCA.problemStatement}
                  onChange={(e) => setNewRCA({ ...newRCA, problemStatement: e.target.value })}
                  placeholder="خرابی دقیقا چطور، در چه شیفتی و با چه علائمی رخ داد؟"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  required
                />
              </div>

              <div className="space-y-2 bg-slate-50 p-3 rounded-xl border border-slate-200">
                <span className="font-bold text-indigo-900 block mb-1">۵ مرتبه پرسش «چرا؟» تا کشف ریشه:</span>
                <div>
                  <input
                    type="text"
                    value={newRCA.why1}
                    onChange={(e) => setNewRCA({ ...newRCA, why1: e.target.value })}
                    placeholder="۱. چرا این اتفاق افتاد؟"
                    className="w-full px-3 py-1.5 border border-slate-300 rounded bg-white"
                  />
                </div>
                <div>
                  <input
                    type="text"
                    value={newRCA.why2}
                    onChange={(e) => setNewRCA({ ...newRCA, why2: e.target.value })}
                    placeholder="۲. چرا؟"
                    className="w-full px-3 py-1.5 border border-slate-300 rounded bg-white"
                  />
                </div>
                <div>
                  <input
                    type="text"
                    value={newRCA.why3}
                    onChange={(e) => setNewRCA({ ...newRCA, why3: e.target.value })}
                    placeholder="۳. چرا؟"
                    className="w-full px-3 py-1.5 border border-slate-300 rounded bg-white"
                  />
                </div>
                <div>
                  <input
                    type="text"
                    value={newRCA.why4}
                    onChange={(e) => setNewRCA({ ...newRCA, why4: e.target.value })}
                    placeholder="۴. چرا؟"
                    className="w-full px-3 py-1.5 border border-slate-300 rounded bg-white"
                  />
                </div>
                <div>
                  <input
                    type="text"
                    value={newRCA.why5}
                    onChange={(e) => setNewRCA({ ...newRCA, why5: e.target.value })}
                    placeholder="۵. چرا؟ (علت ریشه‌ای نهایی)"
                    className="w-full px-3 py-1.5 border border-slate-300 rounded bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">نتیجه‌گیری علت ریشه‌ای (Root Cause) *</label>
                <input
                  type="text"
                  value={newRCA.rootCause}
                  onChange={(e) => setNewRCA({ ...newRCA, rootCause: e.target.value })}
                  placeholder="علت اصلی غیرقابل انکار کشف شده"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 font-bold text-rose-700"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">اقدام اصلاحی فوری</label>
                  <textarea
                    rows={2}
                    value={newRCA.correctiveAction}
                    onChange={(e) => setNewRCA({ ...newRCA, correctiveAction: e.target.value })}
                    placeholder="اقدام فوری برای بازگشت خط به کار"
                    className="w-full px-3 py-1.5 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">اقدام پیشگیرانه دائمی</label>
                  <textarea
                    rows={2}
                    value={newRCA.preventiveAction}
                    onChange={(e) => setNewRCA({ ...newRCA, preventiveAction: e.target.value })}
                    placeholder="اقدامی که تضمین کند این خرابی هرگز تکرار نمی‌شود"
                    className="w-full px-3 py-1.5 border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowNewRCAModal(false)}
                  className="px-4 py-2 border border-slate-300 rounded-lg text-slate-700 bg-white hover:bg-slate-50 transition-colors font-semibold"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-lg shadow-xs transition-colors"
                >
                  ثبت در پایگاه تجارب کارخانه
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
