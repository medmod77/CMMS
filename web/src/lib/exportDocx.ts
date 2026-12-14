import { FileText, Download } from "lucide-react";
import { downloadNativeWordDocument } from "./docxGenerator";

export function generateDocxHtml(): string {
  return `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:w="urn:schemas-microsoft-com:office:word"
      xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <meta charset="utf-8">
  <title>راهنمای جامع سامانه یکپارچه مدیریت نت کارخانه (CMMS)</title>
  <!--[if gte mso 9]>
  <xml>
    <w:WordDocument>
      <w:View>Print</w:View>
      <w:Zoom>100</w:Zoom>
      <w:DoNotOptimizeForBrowser/>
    </w:WordDocument>
  </xml>
  <![endif]-->
  <style>
    @page {
      size: A4;
      margin: 20mm 20mm 20mm 20mm;
      mso-page-orientation: portrait;
    }
    body {
      font-family: 'B Nazanin', 'Vazirmatn', 'IRANSans', 'Tahoma', Arial, sans-serif;
      direction: rtl;
      text-align: justify;
      color: #1e293b;
      line-height: 1.8;
      font-size: 13pt;
      margin: 0;
      padding: 0;
    }
    h1, h2, h3, h4 {
      font-family: 'B Titr', 'Vazirmatn', 'IRANSans', 'Tahoma', Arial, sans-serif;
      color: #0f172a;
      page-break-after: avoid;
    }
    h1 {
      font-size: 22pt;
      text-align: center;
      color: #1e1b4b;
      border-bottom: 3pt solid #4338ca;
      padding-bottom: 12pt;
      margin-bottom: 24pt;
    }
    .subtitle {
      text-align: center;
      font-size: 13pt;
      color: #475569;
      margin-top: -16pt;
      margin-bottom: 28pt;
      font-weight: bold;
    }
    h2 {
      font-size: 16pt;
      color: #1e1b4b;
      background-color: #f1f5f9;
      border-right: 6pt solid #4338ca;
      padding: 8pt 12pt;
      margin-top: 24pt;
      margin-bottom: 12pt;
    }
    h3 {
      font-size: 14pt;
      color: #312e81;
      margin-top: 16pt;
      margin-bottom: 8pt;
    }
    p, li {
      font-size: 12.5pt;
      margin-bottom: 6pt;
    }
    ul, ol {
      margin-right: 20pt;
      margin-bottom: 12pt;
    }
    .code-box {
      direction: ltr;
      text-align: left;
      background-color: #f8fafc;
      border: 1pt solid #cbd5e1;
      border-radius: 4pt;
      padding: 8pt 12pt;
      font-family: 'Consolas', 'Courier New', monospace;
      font-size: 11pt;
      color: #0f172a;
      margin: 8pt 0;
    }
    .note-box {
      background-color: #eef2ff;
      border: 1pt solid #c7d2fe;
      border-right: 5pt solid #4f46e5;
      padding: 10pt 14pt;
      margin: 12pt 0;
      border-radius: 4pt;
    }
    .warning-box {
      background-color: #fff1f2;
      border: 1pt solid #fecdd3;
      border-right: 5pt solid #e11d48;
      padding: 10pt 14pt;
      margin: 12pt 0;
      border-radius: 4pt;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin: 14pt 0;
      direction: rtl;
    }
    th, td {
      border: 1pt solid #94a3b8;
      padding: 8pt 10pt;
      text-align: right;
      font-size: 11.5pt;
    }
    th {
      background-color: #e2e8f0;
      color: #0f172a;
      font-weight: bold;
    }
    tr:nth-child(even) {
      background-color: #f8fafc;
    }
    .badge {
      display: inline-block;
      padding: 2pt 6pt;
      border-radius: 3pt;
      font-size: 10.5pt;
      font-weight: bold;
    }
    .badge-blue { background-color: #dbeafe; color: #1e40af; }
    .badge-green { background-color: #dcfce7; color: #166534; }
    .badge-amber { background-color: #fef3c7; color: #92400e; }
    .footer-doc {
      margin-top: 30pt;
      border-top: 1pt solid #cbd5e1;
      padding-top: 8pt;
      text-align: center;
      font-size: 10.5pt;
      color: #64748b;
    }
  </style>
</head>
<body>

  <h1>راهنمای جامع کاربری و نصب سامانه یکپارچه مدیریت نت کارخانه (CMMS)</h1>
  <div class="subtitle">سیستم پایش هوشمند ۹۸ دستگاه، انبار قطعات یدکی، کارتابل دستور کارها، شاخص‌های OEE و ریشه‌یابی ۵-چرا</div>

  <div class="note-box">
    <strong>هدف از این سند:</strong> این راهنما جهت استفاده مستقیم کارشناسان فنی، تکنسین‌های تعمیرات، سرپرستان خطوط تولید و مسئولین IT کارخانه تنظیم گردیده است تا بتوانند سامانه را راه‌اندازی نموده و شناسنامه تجهیزات، انبار قطعات، گردش کار دستور کارها، کنتور ساعات کارکرد و تحلیل ۵-چرا را مدیریت نمایند.
  </div>

  <h2>بخش اول: راهنمای نصب و راه‌اندازی در رایانه کارخانه (مخصوص IT و سرپرستان)</h2>
  
  <h3>۱. پیش‌نیازهای نرم‌افزاری</h3>
  <p>برای اجرای برنامه روی رایانه واحد فنی یا سرور داخلی، فقط به موارد زیر نیاز دارید:</p>
  <ul>
    <li><strong>نرم‌افزار Node.js:</strong> نسخه ۱۸ یا بالاتر (دانلود رایگان از سایت رسمی nodejs.org).</li>
    <li><strong>مرورگر وب:</strong> ترجیحاً Google Chrome یا Microsoft Edge به روز شده.</li>
  </ul>

  <h3>۲. مراحل گام به گام اجرای سامانه</h3>
  <ol>
    <li><strong>استخراج فایل فشرده (Unzip):</strong> فایل ZIP دریافتی را در مسیر دلخواه روی کامپیوتر راست‌کلیک کرده و گزینه Extract All را انتخاب کنید.</li>
    <li><strong>باز کردن پنجره دستورات (CMD):</strong> وارد پوشه استخراج شده شوید، در نوار آدرس بالای پنجره پوشه کلمه <code>cmd</code> را تایپ کرده و کلید <strong>Enter</strong> را بزنید.</li>
    <li><strong>نصب وابستگی‌ها (فقط برای اولین بار):</strong> در پنجره باز شده دستور زیر را وارد نمایید:
      <div class="code-box">npm install</div>
    </li>
    <li><strong>اجرای سامانه:</strong> دستور زیر را اجرا کنید:
      <div class="code-box">npm run dev</div>
    </li>
    <li><strong>ورود به محیط سامانه:</strong> مرورگر خود را باز نموده و به نشانی زیر بروید:
      <div class="code-box">http://localhost:3000</div>
    </li>
  </ol>

  <div class="note-box">
    <strong>استفاده همزمان در شبکه داخلی و Wi-Fi کارخانه:</strong><br>
    کافی است در مرورگر سایر کامپیوترها، تبلت‌ها یا گوشی‌های همراه کارگاه، IP کامپیوتر اصلی وارد شود (مثلاً: <code>http://192.168.1.50:3000</code>). نیازی به اینترنت نبوده و اطلاعات با نهایت سرعت و امنیت در شبکه محلی مبادله می‌شود.
  </div>

  <h2>بخش دوم: راهنمای امکانات و استفاده روزمره از ماژول‌های سامانه</h2>

  <h3>۱. داشبورد و مانیتورینگ وضعیت (Dashboard)</h3>
  <p>صفحه اصلی نرم‌افزار نمای جامعی از وضعیت سلامت تجهیزات کارخانه را نشان می‌دهد:</p>
  <ul>
    <li><strong>هشدارهای بحرانی تعویض قطعه (کادر قرمز):</strong> اقلامی که زمان تعویض یا سرویس آن‌ها فرا رسیده یا به تعویق افتاده است.</li>
    <li><strong>هشدارهای بازرسی اپراتورها (کادر زرد):</strong> ثبت عیب، نشتی یا لرزش غیرعادی توسط اپراتور شیفت به صورت زنده.</li>
    <li><strong>مرکز کنترل CMMS:</strong> دسترسی آنی به ماژول‌های انبار قطعات، دستور کارهای نت، کنتور ساعات کارکرد و تحلیل ریشه‌ای ۵-چرا.</li>
  </ul>

  <h3>۲. ثبت و مدیریت ماشین‌آلات (Machines)</h3>
  <p>دسترسی به شناسنامه کامل ۹۸ دستگاه کارخانه با قابلیت جستجو، فیلتر بر اساس سالن‌های تولید، افزودن دستگاه جدید و کپی مشخصات (Clone).</p>

  <h3>۳. چاپ برچسب بارکد هوشمند QR (مخصوص بدنه دستگاه)</h3>
  <p>تولید بارکد دوبعدی QR اختصاصی برای چاپ و نصب روی تابلوی برق دستگاه جهت اسکن آنی با موبایل در سالن تولید.</p>

  <h3>۴. چک‌لیست بازرسی روزانه اپراتوری (Autonomous Maintenance)</h3>
  <p>کنترل روزانه ۵ فاکتور حیاتی: ۱. سطح روغن و روانکاری، ۲. صدا و لرزش، ۳. نشتی، ۴. شستی قطع اضطراری، ۵. نظافت و تهویه فن موتور.</p>

  <h3>۵. انبار قطعات یدکی و کنترل نقطه سفارش (ROP)</h3>
  <p>پایش لحظه‌ای موجودی انبار، هشدار خودکار رسیدن به حداقل موجودی، ارزش‌گذاری ریالی انبار و صدور حواله خروج قطعه با تعیین دستگاه و شماره دستور کار.</p>

  <h3>۶. کارتابل دستور کارها و امضای دیجیتال</h3>
  <p>ثبت درخواست تعمیر اضطراری از خط، ارجاع به تکنسین با تعیین مهلت، کسر خودکار قطعه از انبار و اخذ امضای الکترونیک تکنسین روی صفحه نمایش.</p>

  <h3>۷. شاخص‌های OEE و قابلیت اطمینان (MTBF / MTTR)</h3>
  <p>محاسبه شاخص‌های استاندارد قابلیت اطمینان و پایش اثربخشی کلی تجهیزات با ماشین‌حساب تحلیل شیفت تولید.</p>

  <h3>۸. پایش ساعات کارکرد با کنتور (Hour-Meter PM)</h3>
  <p>تنظیم سرویس‌های ۱۰۰۰ یا ۲۵۰۰ ساعته بر مبنای کارکرد واقعی کنتور دستگاه به جای تقویم خشک و پیشگیری از اتلاف روانکارهای سالم.</p>

  <h3>۹. عیب‌یابی ریشه‌ای ۵-چرا (5-Why RCA) و پایگاه دانش فنی</h3>
  <p>متدولوژی سیستماتیک ۵-چرا برای ریشه‌یابی توقفات سنگین، ثبت اقدام اصلاحی پایدار و آرشیو راهنماهای سریع عیب‌یابی هیدرولیک و برق.</p>

  <h3>۱۰. خروجی‌های رسمی و اکسل با پشتیبانی کامل از زبان فارسی</h3>
  <p>دانلود خروجی‌های اکسل بدون بهم‌ریختگی حروف فارسی و چاپ شناسنامه رسمی فنی با سربرگ استاندارد کارخانه.</p>

  <div class="footer-doc">
    سامانه یکپارچه مدیریت نت کارخانه (CMMS) &bull; مستندات جامع کاربری و نصب &bull; نسخه ۱.۰
  </div>

</body>
</html>`;
}

export function downloadWordDocument() {
  downloadNativeWordDocument();
}
