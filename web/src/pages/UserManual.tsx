import React from "react";
import {
  BookOpen,
  FileDown,
  Printer,
  Terminal,
  Wifi,
  QrCode,
  ShieldCheck,
  Wrench,
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  Layers,
  Search,
  ExternalLink,
  Boxes,
  ClipboardList,
  Gauge,
  Clock,
  HelpCircle,
  PenTool,
  TrendingUp,
  Activity
} from "lucide-react";
import { downloadWordDocument } from "../lib/exportDocx";

export default function UserManual() {
  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-16 print:p-0 print:max-w-none text-slate-800" dir="rtl">
      {/* Top Banner / Actions */}
      <div className="bg-gradient-to-l from-indigo-900 via-indigo-800 to-slate-900 rounded-2xl p-8 text-white shadow-xl flex flex-col md:flex-row items-center justify-between gap-6 print:hidden">
        <div className="space-y-2 text-center md:text-right">
          <div className="inline-flex items-center gap-2 bg-indigo-500/30 text-indigo-200 px-3 py-1 rounded-full text-xs font-semibold backdrop-blur-sm border border-indigo-400/30">
            <BookOpen className="w-3.5 h-3.5" />
            مستندات رسمی و راهنمای جامع کاربری
          </div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight">
            راهنمای جامع کاربری و نصب سامانه یکپارچه نت (CMMS)
          </h1>
          <p className="text-indigo-200 text-sm max-w-2xl leading-relaxed">
            راهنمای گام‌به‌گام نصب، راه‌اندازی شبکه داخلی کارخانه، انبار قطعات یدکی، گردش کار دستور کارها، شاخص‌های OEE، پایش کنتور و تحلیل ریشه‌ای ۵-چرا.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={downloadWordDocument}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-white text-indigo-900 hover:bg-indigo-50 text-sm font-bold rounded-xl shadow-lg transition-all duration-150 transform hover:-translate-y-0.5 active:translate-y-0 cursor-pointer"
            title="دانلود فایل Microsoft Word راست‌چین"
          >
            <FileDown className="w-4 h-4 text-indigo-700" />
            دانلود فایل ورد (DOCX)
          </button>
          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-indigo-700/60 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl border border-indigo-500/40 backdrop-blur-sm transition-colors cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            چاپ / ذخیره PDF
          </button>
        </div>
      </div>

      {/* Main Content Sections */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-8 space-y-12 print:border-none print:shadow-none print:p-0">
        
        {/* Section 1: Quick Install Guide */}
        <section className="space-y-4">
          <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
            <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
              <Terminal className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-800">
                بخش اول: راهنمای نصب و راه‌اندازی از فایل ZIP (مخصوص IT و همکاران نت)
              </h2>
              <p className="text-xs text-slate-500">نحوه استخراج و اجرای نرم‌افزار بر روی رایانه واحد فنی کارخانه</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
              <div className="w-7 h-7 rounded-full bg-indigo-600 text-white text-xs font-bold flex items-center justify-center">۱</div>
              <h3 className="font-bold text-sm text-slate-800">پیش‌نیاز ساده</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                تنها پیش‌نیاز، نصب بودن <strong>Node.js</strong> (نسخه ۱۸ یا بالاتر) بر روی سیستم است که به رایگان از سایت رسمی <code className="text-indigo-600 font-mono">nodejs.org</code> دانلود و با چند کلیک نصب می‌شود.
              </p>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
              <div className="w-7 h-7 rounded-full bg-indigo-600 text-white text-xs font-bold flex items-center justify-center">۲</div>
              <h3 className="font-bold text-sm text-slate-800">استخراج و باز کردن ترمینال</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                فایل ZIP را استخراج (Extract All) کنید. داخل پوشه باز شده، در نوار آدرس بالای پنجره کلمه <code className="bg-slate-200 px-1 py-0.5 rounded font-mono text-slate-800">cmd</code> را تایپ کرده و <strong>Enter</strong> را بزنید.
              </p>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
              <div className="w-7 h-7 rounded-full bg-indigo-600 text-white text-xs font-bold flex items-center justify-center">۳</div>
              <h3 className="font-bold text-sm text-slate-800">نصب وابستگی و اجرا</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                در پنجره CMD دو دستور زیر را اجرا کنید:
              </p>
              <div className="bg-slate-900 text-emerald-400 p-2 rounded text-[11px] font-mono leading-tight ltr text-left">
                npm install<br />
                npm run dev
              </div>
            </div>
          </div>

          {/* Network access callout */}
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex items-start gap-3">
            <Wifi className="w-5 h-5 text-emerald-600 mt-0.5 flex-shrink-0" />
            <div className="space-y-1">
              <h4 className="text-sm font-bold text-emerald-900">استفاده مشترک در شبکه محلی و Wi-Fi کارخانه:</h4>
              <p className="text-xs text-emerald-800 leading-relaxed">
                نیازی به نصب برنامه روی همه سیستم‌ها نیست! رایانه اصلی که نرم‌افزار روی آن اجرا شده می‌تواند سرور کارگاه باشد. سایر تکنسین‌ها با تبلت، موبایل یا کامپیوترهای کارگاه با وارد کردن IP همان سیستم (مانند <code className="bg-emerald-100 px-1 py-0.5 rounded font-mono font-bold">http://192.168.1.50:3000</code>) می‌توانند همزمان از سامانه استفاده کنند.
              </p>
            </div>
          </div>
        </section>

        {/* Section 2: 98 Catalog Machines */}
        <section className="space-y-4">
          <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
            <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-800">
                بخش دوم: شناسنامه کامل ۹۸ دستگاه کارخانه
              </h2>
              <p className="text-xs text-slate-500">پایگاه داده جامع ماشین‌آلات و خطوط تولید مستخرج از اسناد فنی</p>
            </div>
          </div>

          <div className="space-y-3 text-sm text-slate-700 leading-relaxed">
            <p>
              تمامی <strong>۹۸ برگ پرونده فنی تجهیزات کارخانه</strong> به عنوان دیتابیس پیش‌فرض در نرم‌افزار وارد شده‌اند. این فهرست شامل دسته‌بندی‌های زیر است:
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                <span className="font-bold text-slate-800 block mb-1">خطوط شکل‌دهی و پرس‌ها:</span>
                انواع پرس‌های هیدرولیک ۸۰۰ تن تا ۱۶۰۰ تن، پرس‌های ضربه‌ای و فرم‌دهی زانوئی تا ۲۶ اینچ و ۳۶ اینچ (کارلووس و راینزلی).
              </div>
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                <span className="font-bold text-slate-800 block mb-1">اره‌ها و تجهیزات برش:</span>
                اره نواری‌های نیمه اتوماتیک، اره‌های ستونی، ماشین‌های برش پلاسما و برش لوله و اتصالات استنلس استیل.
              </div>
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                <span className="font-bold text-slate-800 block mb-1">کوره‌ها و عملیات حرارتی:</span>
                کوره‌های گرمکن القایی، کوره‌های گازی، کوره‌های نرمالیزاسیون و عملیات حرارتی لوله‌ها.
              </div>
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                <span className="font-bold text-slate-800 block mb-1">آزمایشگاه کنترل کیفیت و تاسیسات:</span>
                کوانتومتر Foundry-Master، تست کشش ۱۰۰ تن، تست ضربه شارپی، متالوگرافی Dewinter، سختی‌سنج HT2A، کمپرسورهای باد اسکرو و ژنراتورها.
              </div>
            </div>
          </div>
        </section>

        {/* Section 3: Smart QR Codes */}
        <section className="space-y-4">
          <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
            <div className="p-2 bg-purple-50 text-purple-600 rounded-lg">
              <QrCode className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-800">
                بخش سوم: پلاک هوشمند QR Code و بازرسی میدانی با موبایل
              </h2>
              <p className="text-xs text-slate-500">نحوه چاپ پلاک بارکد و اسکن سریع توسط تکنسین در سالن تولید</p>
            </div>
          </div>

          <div className="space-y-3 text-sm text-slate-700 leading-relaxed">
            <ul className="list-disc list-inside space-y-2 text-xs md:text-sm">
              <li>
                <strong>تولید خودکار برای هر دستگاه:</strong> در صفحه جزئیات هر دستگاه، دکمه <span className="font-bold text-indigo-700">«بارکد QR دستگاه»</span> قرار دارد که پنجره چاپ برچسب را باز می‌کند.
              </li>
              <li>
                <strong>چاپ برچسب پلاک:</strong> می‌توانید بارکدها را در اندازه استاندارد پرینت گرفته و روی تابلوی برق یا بدنه دستگاه نصب نمایید.
              </li>
              <li>
                <strong>اسکن با موبایل در سالن:</strong> تکنسین یا اپراتور با دوربین تلفن همراه یا تبلت بارکد را اسکن می‌کند و مستقیماً به شناسنامه همان دستگاه هدایت می‌شود تا چک‌لیست بازرسی یا گزارش خرابی را همان لحظه ثبت کند.
              </li>
            </ul>
          </div>
        </section>

        {/* Section 4: Daily Autonomous Maintenance Checklist */}
        <section className="space-y-4">
          <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
            <div className="p-2 bg-amber-50 text-amber-600 rounded-lg">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-800">
                بخش چهارم: چک‌لیست بازرسی روزانه اپراتور (Autonomous Maintenance)
              </h2>
              <p className="text-xs text-slate-500">کنترل روزانه ۵ فاکتور حیاتی برای پیشگیری از استهلاک و خرابی ناگهانی</p>
            </div>
          </div>

          <div className="space-y-3 text-sm text-slate-700 leading-relaxed">
            <p className="text-xs md:text-sm">
              در ابتدای هر شیفت کاری، اپراتور با اسکن بارکد یا انتخاب دستگاه از لیست، بخش <span className="font-semibold text-slate-900">«چک‌لیست‌های بازرسی روزانه»</span> را باز کرده و موارد زیر را تایید می‌کند:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 text-xs">
              <div className="p-3 bg-amber-50/50 rounded-lg border border-amber-100">
                <strong>۱. روغن و روانکاری:</strong> بررسی گیج سطح روغن هیدرولیک و مخزن گریس
              </div>
              <div className="p-3 bg-amber-50/50 rounded-lg border border-amber-100">
                <strong>۲. صدا و لرزش:</strong> گوش دادن به صدای یاتاقان‌ها و بلبرینگ‌ها
              </div>
              <div className="p-3 bg-amber-50/50 rounded-lg border border-amber-100">
                <strong>۳. نشتی اتصالات:</strong> کنترل شیلنگ‌های هیدرولیک، پنوماتیک و آب
              </div>
              <div className="p-3 bg-amber-50/50 rounded-lg border border-amber-100">
                <strong>۴. ایمنی و امرجنسی:</strong> تست شستی‌های قطع اضطراری و کلیدهای حفاظتی
              </div>
              <div className="p-3 bg-amber-50/50 rounded-lg border border-amber-100">
                <strong>۵. نظافت و فن تهویه:</strong> تمیزی پره‌های فن خنک‌کننده الکتروموتور
              </div>
            </div>
            <p className="text-xs text-slate-500">
              در صورت وجود نقص، انتخاب وضعیت «نیازمند بررسی نت» بلافاصله دستگاه را در کادر هشدار زرد داشبورد برای مسئول تعمیرات نمایان می‌سازد.
            </p>
          </div>
        </section>

        {/* Section 5: PM & Maintenance Logs */}
        <section className="space-y-4">
          <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
            <div className="p-2 bg-rose-50 text-rose-600 rounded-lg">
              <Wrench className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-800">
                بخش پنجم: ثبت سوابق تعمیرات و تقویم قطعات مصرفی (PM)
              </h2>
              <p className="text-xs text-slate-500">بایگانی تعمیرات گذشته و برنامه‌ریزی تعویض اقلام دوره‌ای</p>
            </div>
          </div>

          <div className="space-y-3 text-sm text-slate-700 leading-relaxed text-xs md:text-sm">
            <p>
              <strong>ثبت سابقه تعمیرات:</strong> پس از هر عملیات نگهداری یا تعویض قطعه، با کلیک بر روی <em>«ثبت سابقه جدید»</em>، شرح اقدام انجام شده، نام تکنسین یا پیمانکار و هزینه صرف شده ثبت می‌گردد تا تاریخچه کامل استهلاک و هزینه‌کرد هر دستگاه نگهداری شود.
            </p>
            <p>
              <strong>پایش قطعات مصرفی:</strong> فیلترها، روغن‌های هیدرولیک، کاسه‌نمدها و تسمه‌ها با تاریخ موعد تعویض پایش می‌شوند. سیستم قطعات گذشته از موعد را در هشدار قرمز و اقلام زیر ۳۰ روز را در هشدار زرد داشبورد نشان می‌دهد.
            </p>
          </div>
        </section>

        {/* NEW Section 6: Spare Parts Inventory */}
        <section className="space-y-4">
          <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
            <div className="p-2 bg-amber-50 text-amber-600 rounded-lg">
              <Boxes className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-800">
                بخش ششم: ماژول انبار قطعات یدکی و کنترل نقطه سفارش (ROP)
              </h2>
              <p className="text-xs text-slate-500">مدیریت موجودی انبار فنی، صدور حواله مصرف، ارزش‌گذاری ریالی و پیشگیری از خواب خط</p>
            </div>
          </div>

          <div className="space-y-3 text-sm text-slate-700 leading-relaxed text-xs md:text-sm">
            <p>
              ماژول انبارداری در منوی اصلی با عنوان <strong>«انبار قطعات یدکی»</strong> در دسترس است و امکانات زیر را فراهم می‌کند:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 space-y-1">
                <span className="font-bold text-slate-900 block">کنترل نقطه سفارش مجدد (ROP):</span>
                برای هر قطعه حداقل موجودی (Min) و حداکثر موجودی (Max) تعریف می‌شود. هرگاه موجودی به زیر حداقل برسد، نشانگر قرمز چشمک‌زن روی منوی سایدبار و در کادر بالای انبار ظاهر شده تا مسئول خرید سریعاً اقدام کند.
              </div>
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 space-y-1">
                <span className="font-bold text-slate-900 block">ارزش‌گذاری ریالی انبار:</span>
                سامانه ارزش کل سرمایه جاری خوابیده در انبار قطعات را به تفکیک دسته‌های هیدرولیک، الکتریکال، مکانیکال، روغن، فیلتر و ابزار محاسبه و گزارش می‌کند.
              </div>
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 space-y-1">
                <span className="font-bold text-slate-900 block">ثبت مکانیزه حواله ورود و خروج:</span>
                با فشردن دکمه «ثبت ورود / خروج قطعه»، می‌توان با تعیین دستگاه مقصد، نام تکنسین تحویل‌گیرنده و شماره دستور کار، قطعه را کسر یا شارژ نمود.
              </div>
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 space-y-1">
                <span className="font-bold text-slate-900 block">لاگ کامل تراکنش‌ها و خروجی اکسل:</span>
                کلیه مصارف با تاریخ، قیمت و شرح مصرف آرشیو شده و با دکمه «خروجی اکسل انبار» با پشتیبانی کامل از زبان فارسی دانلود می‌شود.
              </div>
            </div>
          </div>
        </section>

        {/* NEW Section 7: Work Orders Workflow */}
        <section className="space-y-4">
          <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
            <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
              <ClipboardList className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-800">
                بخش هفتم: سیستم دستور کارهای نت و امضای دیجیتال تکنسین
              </h2>
              <p className="text-xs text-slate-500">گردش کار تمام‌دیجیتال از ثبت درخواست اضطراری اپراتور تا تایید و امضای فنی</p>
            </div>
          </div>

          <div className="space-y-3 text-sm text-slate-700 leading-relaxed text-xs md:text-sm">
            <p>
              گردش کار دستور کارهای تعمیراتی در صفحه <strong>«دستور کارهای نت»</strong> به شرح زیر مدیریت می‌شود:
            </p>
            <ol className="list-decimal list-inside space-y-2 text-xs md:text-sm">
              <li>
                <strong>ثبت درخواست توقف اضطراری (اپراتور کارگاه):</strong> با کلیک روی «درخواست تعمیر اضطراری»، اپراتور خط یا سرپرست شیفت دستگاه متوقف را انتخاب کرده، نوع فوریت را تعیین و شرح نقص را می‌نویسد.
              </li>
              <li>
                <strong>تخصیص و ارجاع کار (سرپرست نت):</strong> سرپرست فنی با بررسی درخواست، تکنسین مربوطه (مکانیک، برق یا هیدرولیک) را تعیین کرده و مهلت انجام کار (Due Date) را مشخص می‌کند.
              </li>
              <li>
                <strong>اجرای عملیات و کسر قطعه از انبار:</strong> تکنسین در حین کار، قطعات مصرفی را انتخاب می‌کند که به صورت هوشمند از موجودی انبار قطعات یدکی کسر می‌گردد.
              </li>
              <li>
                <strong>ثبت گزارش، زمان توقف و امضای دیجیتال:</strong> تکنسین زمان توقف خط و ساعت کارکرد خود را ثبت کرده و مستقیماً روی کادر لمسی نمایشگر (با موس یا قلم تبلت) امضا می‌کند تا پرونده با وضعیت «تکمیل شده» بسته شود.
              </li>
            </ol>
          </div>
        </section>

        {/* NEW Section 8: OEE & Reliability KPIs */}
        <section className="space-y-4">
          <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
              <Gauge className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-800">
                بخش هشتم: داشبورد شاخص‌های کلیدی OEE و قابلیت اطمینان (MTBF / MTTR)
              </h2>
              <p className="text-xs text-slate-500">سنجش علمی راندمان کارخانه و پایش سرعت رفع خرابی‌های خطوط تولید</p>
            </div>
          </div>

          <div className="space-y-3 text-sm text-slate-700 leading-relaxed text-xs md:text-sm">
            <p>
              در صفحه <strong>«شاخص‌های OEE و نت»</strong>، شاخص‌های استاندارد بین‌المللی ارزیابی عملکرد نگهداری محاسبه می‌شوند:
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                <span className="font-bold text-indigo-700 block mb-1">MTBF (میانگین فاصله بین خرابی‌ها):</span>
                نشان‌دهنده پایداری و کیفیت نگهداری پیشگیرانه تجهیزات است. هر چه مقدار این شاخص بالاتر باشد، خط تولید پایدارتر است.
              </div>
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                <span className="font-bold text-rose-700 block mb-1">MTTR (میانگین زمان تعمیر):</span>
                میانگین ساعاتی که طول می‌کشد تا تکنسین‌ها عیب را رفع و خط را راه بیندازند. هدف کاهش این شاخص به کمتر از ۳ ساعت است.
              </div>
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                <span className="font-bold text-emerald-700 block mb-1">OEE (اثربخشی کلی تجهیزات):</span>
                حاصل‌ضرب سه مؤلفه «نرخ دسترسی»، «نرخ عملکرد» و «نرخ کیفیت» که استاندارد جهانی آن بالای ۸۵ درصد (World Class) می‌باشد.
              </div>
            </div>
            <p className="text-xs text-slate-600">
              همچنین یک <strong>ماشین‌حساب تعاملی شبیه‌سازی OEE</strong> در صفحه تعبیه شده است تا سرپرستان شیفت بتوانند با وارد کردن زمان توقف و ضایعات، راندمان شیفت خود را بسنجند.
            </p>
          </div>
        </section>

        {/* NEW Section 9: Operating Hours Meter */}
        <section className="space-y-4">
          <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
            <div className="p-2 bg-teal-50 text-teal-600 rounded-lg">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-800">
                بخش نهم: پایش ساعات کارکرد واقعی با کنتور (Hour-Meter PM)
              </h2>
              <p className="text-xs text-slate-500">گذارد از نگهداری تقویمی به سرویس بر مبنای کارکرد واقعی دستگاه‌ها</p>
            </div>
          </div>

          <div className="space-y-3 text-sm text-slate-700 leading-relaxed text-xs md:text-sm">
            <p>
              در صفحه <strong>«ساعات کارکرد (کنتور)»</strong>، دستگاه‌هایی که ساعت کارکرد آنها به موعد سرویس رسیده مدیریت می‌شوند:
            </p>
            <ul className="list-disc list-inside space-y-2 text-xs md:text-sm">
              <li>
                <strong>ثبت قرائت کنتور:</strong> در پایان هر شیفت یا هفته، اپراتور با زدن دکمه «ثبت قرائت کنتور»، رقم کنتور دستگاه را ثبت می‌کند.
              </li>
              <li>
                <strong>محاسبه خودکار ساعات باقیمانده:</strong> سامانه فاصله کارکرد تا سرویس ۱۰۰۰ یا ۲۵۰۰ ساعته بعدی را محاسبه کرده و در صورت باقی ماندن کمتر از ۱۰۰ ساعت، هشدار زرد و در صورت عبور، هشدار قرمز اعلام می‌کند.
              </li>
              <li>
                <strong>جلوگیری از اسراف روغن سالم:</strong> دستگاه‌هایی که کارکرد کمی داشته‌اند بی‌دلیل تعویض روغن نمی‌شوند و دستگاه‌های با کارکرد سه شیفت، به موقع سرویس می‌گردند.
              </li>
            </ul>
          </div>
        </section>

        {/* NEW Section 10: 5-Why RCA & Knowledge Base */}
        <section className="space-y-4">
          <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
            <div className="p-2 bg-purple-50 text-purple-600 rounded-lg">
              <HelpCircle className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-800">
                بخش دهم: عیب‌یابی ریشه‌ای ۵-چرا (5-Why RCA) و پایگاه تجارب فنی
              </h2>
              <p className="text-xs text-slate-500">متدولوژی حل مسئله، جلوگیری از تکرار حوادث و بانک راهنماهای فنی هیدرولیک و برق</p>
            </div>
          </div>

          <div className="space-y-3 text-sm text-slate-700 leading-relaxed text-xs md:text-sm">
            <p>
              در صفحه <strong>«عیب‌یابی ریشه‌ای و تجارب»</strong> دو بخش اصلی پیاده‌سازی شده است:
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 space-y-1">
                <span className="font-bold text-slate-900 block">۱. ثبت تحلیل علل ریشه‌ای ۵-چرا:</span>
                هنگام وقوع حوادث سنگین خط، کارشناسان ۵ مرتبه متوالی علت رخ دادن حادثه را زنجیره‌وار بررسی می‌کنند تا به ریشه اصلی (مانند نقص در فیلتراسیون، فرسایش پمپ یا عدم آموزش اپراتور) برسند و اقدامات اصلاحی پایدار را ثبت نمایند.
              </div>
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 space-y-1">
                <span className="font-bold text-slate-900 block">۲. بانک راهنماهای عیب‌یابی سریع و اسناد:</span>
                دستورالعمل‌های حل عیب برای لرزش هیدرولیک، کج بریدن اره‌ها، خاموش شدن مشعل کوره‌ها و پروتکل‌های ایمنی خطرات فشار و برق در اختیار تکنسین‌های شیفت قرار دارد.
              </div>
            </div>
          </div>
        </section>

        {/* Section 11: Print & Excel Export */}
        <section className="space-y-4">
          <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-800">
                بخش یازدهم: خروجی‌های رسمی، اکسل، ورد و شناسنامه چاپی
              </h2>
              <p className="text-xs text-slate-500">گزارش‌گیری سازمانی، تبادل داده با نرم‌افزارهای مالی و مستندسازی ISO</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
              <strong className="text-slate-900 block">شناسنامه چاپی فنی (PDF)</strong>
              <p className="text-slate-600 leading-relaxed">
                با کلیک روی آیکون پرینت در صفحه هر دستگاه، فرم رسمی شناسنامه استاندارد با جدول مشخصات، لیست موتورها، قطعات یدکی و بارکد QR جهت بایگانی در زونکن فنی چاپ می‌شود.
              </p>
            </div>
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
              <strong className="text-slate-900 block">خروجی کامل اکسل با فارسی UTF-8</strong>
              <p className="text-slate-600 leading-relaxed">
                در تمامی صفحات (ماشین‌آلات، انبار قطعات، دستور کارها، شاخص‌های OEE و RCA)، دکمه دانلود اکسل قرار دارد که داده‌ها را بدون بهم‌ریختگی حروف فارسی در نرم‌افزار Excel خروجی می‌دهد.
              </p>
            </div>
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
              <strong className="text-slate-900 block">فایل‌های مستندات Word (Docx)</strong>
              <p className="text-slate-600 leading-relaxed">
                راهنمای جامع کاربری و همچنین فایل پروپوزال مدیران در قالب فایل رسمی Microsoft Word راست‌چین به صورت مستقل قابل دانلود است.
              </p>
            </div>
          </div>
        </section>

      </div>
    </div>
  );
}
