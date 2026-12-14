import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  Table,
  TableRow,
  TableCell,
  WidthType,
  AlignmentType,
  HeadingLevel,
  BorderStyle,
  convertInchesToTwip
} from "docx";
import { generateDocxHtml } from "./exportDocx";

export async function generateNativeDocx(): Promise<Blob> {
  const tableBorder = {
    top: { style: BorderStyle.SINGLE, size: 1, color: "94a3b8" },
    bottom: { style: BorderStyle.SINGLE, size: 1, color: "94a3b8" },
    left: { style: BorderStyle.SINGLE, size: 1, color: "94a3b8" },
    right: { style: BorderStyle.SINGLE, size: 1, color: "94a3b8" },
  };

  const cellMargins = {
    top: convertInchesToTwip(0.08),
    bottom: convertInchesToTwip(0.08),
    left: convertInchesToTwip(0.12),
    right: convertInchesToTwip(0.12),
  };

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: convertInchesToTwip(0.8),
              bottom: convertInchesToTwip(0.8),
              left: convertInchesToTwip(0.8),
              right: convertInchesToTwip(0.8),
            }
          }
        },
        children: [
          // Title
          new Paragraph({
            alignment: AlignmentType.CENTER,
            bidirectional: true,
            spacing: { after: 200 },
            children: [
              new TextRun({
                text: "راهنمای جامع کاربری و نصب سامانه یکپارچه نت کارخانه (CMMS)",
                bold: true,
                size: 36, // 18pt
                color: "1e1b4b",
                font: "B Nazanin"
              }),
            ],
          }),

          // Subtitle
          new Paragraph({
            alignment: AlignmentType.CENTER,
            bidirectional: true,
            spacing: { after: 400 },
            children: [
              new TextRun({
                text: "سیستم پایش هوشمند ماشین‌آلات، انبار قطعات یدکی، گردش کار دستور کارها، شاخص‌های OEE، پایش کنتور و تحلیل ریشه‌ای ۵-چرا",
                size: 24, // 12pt
                color: "475569",
                font: "B Nazanin"
              }),
            ],
          }),

          // Note Box
          new Paragraph({
            bidirectional: true,
            spacing: { after: 300 },
            children: [
              new TextRun({
                text: "هدف از این راهنما: ",
                bold: true,
                size: 24,
                color: "4338ca",
                font: "B Nazanin"
              }),
              new TextRun({
                text: "این سند جامع جهت استفاده مستقیم مهندسین و کارشناسان نت، تکنسین‌های فنی، سرپرستان خطوط تولید و مسئولین IT تنظیم گردیده است تا بتوانند سامانه را از روی فایل فشرده ZIP راه‌اندازی نموده و شناسنامه ۹۸ دستگاه کارخانه، انبار قطعات، دستور کارهای دیجیتال، شاخص‌های OEE و متدولوژی ۵-چرا را با موفقیت راهبری نمایند.",
                size: 24,
                color: "1e293b",
                font: "B Nazanin"
              }),
            ],
          }),

          // Section 1 Heading
          new Paragraph({
            heading: HeadingLevel.HEADING_1,
            bidirectional: true,
            spacing: { before: 400, after: 200 },
            children: [
              new TextRun({
                text: "بخش اول: راهنمای نصب و راه‌اندازی سریع در رایانه کارخانه",
                bold: true,
                size: 30, // 15pt
                color: "1e1b4b",
                font: "B Nazanin"
              }),
            ],
          }),

          // Step 1
          new Paragraph({
            bidirectional: true,
            spacing: { after: 120 },
            children: [
              new TextRun({
                text: "۱. پیش‌نیاز نرم‌افزاری: ",
                bold: true,
                size: 24,
                color: "0f172a",
                font: "B Nazanin"
              }),
              new TextRun({
                text: "تنها پیش‌نیاز این سامانه، نصب بودن نرم‌افزار رایگان Node.js (نسخه 18 یا بالاتر) بر روی رایانه است که از سایت رسمی nodejs.org قابل دریافت می‌باشد. همچنین یک مرورگر وب استاندارد (مانند گوگل کروم یا مایکروسافت اج) کافی است.",
                size: 24,
                color: "334155",
                font: "B Nazanin"
              }),
            ],
          }),

          // Step 2
          new Paragraph({
            bidirectional: true,
            spacing: { after: 120 },
            children: [
              new TextRun({
                text: "۲. استخراج فایل فشرده (Unzip): ",
                bold: true,
                size: 24,
                color: "0f172a",
                font: "B Nazanin"
              }),
              new TextRun({
                text: "فایل ZIP دریافتی را روی دسکتاپ یا یکی از درایوهای رایانه (مثلاً درایو D) راست‌کلیک کرده و گزینه Extract All را بزنید.",
                size: 24,
                color: "334155",
                font: "B Nazanin"
              }),
            ],
          }),

          // Step 3
          new Paragraph({
            bidirectional: true,
            spacing: { after: 120 },
            children: [
              new TextRun({
                text: "۳. باز کردن محیط خط فرمان (CMD): ",
                bold: true,
                size: 24,
                color: "0f172a",
                font: "B Nazanin"
              }),
              new TextRun({
                text: "وارد پوشه استخراج شده نرم‌افزار شوید. در نوار آدرس بالای پوشه کلمه cmd را تایپ کرده و کلید Enter را فشار دهید.",
                size: 24,
                color: "334155",
                font: "B Nazanin"
              }),
            ],
          }),

          // Step 4
          new Paragraph({
            bidirectional: true,
            spacing: { after: 120 },
            children: [
              new TextRun({
                text: "۴. نصب بسته‌ها (فقط برای اولین بار): ",
                bold: true,
                size: 24,
                color: "0f172a",
                font: "B Nazanin"
              }),
              new TextRun({
                text: "در پنجره مشکی خط فرمان، دستور npm install را تایپ کرده و کلید Enter را بزنید تا بسته‌ها به طور خودکار آماده شوند.",
                size: 24,
                color: "334155",
                font: "B Nazanin"
              }),
            ],
          }),

          // Step 5
          new Paragraph({
            bidirectional: true,
            spacing: { after: 120 },
            children: [
              new TextRun({
                text: "۵. اجرای نرم‌افزار: ",
                bold: true,
                size: 24,
                color: "0f172a",
                font: "B Nazanin"
              }),
              new TextRun({
                text: "دستور npm run dev را اجرا نموده و مرورگر خود را به آدرس http://localhost:3000 هدایت نمایید.",
                size: 24,
                color: "334155",
                font: "B Nazanin"
              }),
            ],
          }),

          // Network Note
          new Paragraph({
            bidirectional: true,
            spacing: { before: 150, after: 300 },
            children: [
              new TextRun({
                text: "نکته طلایی شبکه کارخانه: ",
                bold: true,
                size: 24,
                color: "166534",
                font: "B Nazanin"
              }),
              new TextRun({
                text: "این رایانه می‌تواند سرور محلی کارگاه باشد. سایر همکاران با تبلت، موبایل یا کامپیوترهای دیگر از طریق Wi-Fi یا کابل شبکه با وارد کردن آی‌پی این رایانه (مانند http://192.168.1.50:3000) بدون نیاز به اینترنت و با سرعت فوق‌العاده بالا به نرم‌افزار دسترسی خواهند داشت.",
                size: 24,
                color: "14532d",
                font: "B Nazanin"
              }),
            ],
          }),

          // Section 2 Heading
          new Paragraph({
            heading: HeadingLevel.HEADING_1,
            bidirectional: true,
            spacing: { before: 400, after: 200 },
            children: [
              new TextRun({
                text: "بخش دوم: راهنمای امکانات و استفاده روزمره از سامانه",
                bold: true,
                size: 30, // 15pt
                color: "1e1b4b",
                font: "B Nazanin"
              }),
            ],
          }),

          // Section 2.1 98 Machines
          new Paragraph({
            heading: HeadingLevel.HEADING_2,
            bidirectional: true,
            spacing: { before: 200, after: 120 },
            children: [
              new TextRun({
                text: "۱. شناسنامه فنی کامل ۹۸ دستگاه کارخانه",
                bold: true,
                size: 26,
                color: "312e81",
                font: "B Nazanin"
              }),
            ],
          }),
          new Paragraph({
            bidirectional: true,
            spacing: { after: 200 },
            children: [
              new TextRun({
                text: "تمامی ۹۸ ماشین‌آلات کارخانه شامل پرس‌های ۸۰۰ تا ۱۶۰۰ تن، دستگاه‌های فرم‌دهی تا ۳۶ اینچ (راینزلی و کارلووس)، اره‌های نواری، کوره‌ها، آزمایشگاه کوانتومتری و تاسیسات در سیستم بارگذاری شده‌اند. هر دستگاه شامل مشخصات عمومی، پلاک موتورها، قطعات یدکی استاندارد، مواد مصرفی و سوابق تعمیراتی است.",
                size: 24,
                color: "334155",
                font: "B Nazanin"
              }),
            ],
          }),

          // Section 2.2 QR Codes
          new Paragraph({
            heading: HeadingLevel.HEADING_2,
            bidirectional: true,
            spacing: { before: 200, after: 120 },
            children: [
              new TextRun({
                text: "۲. پلاک هوشمند بارکد QR دستگاه و بازرسی میدانی با موبایل",
                bold: true,
                size: 26,
                color: "312e81",
                font: "B Nazanin"
              }),
            ],
          }),
          new Paragraph({
            bidirectional: true,
            spacing: { after: 200 },
            children: [
              new TextRun({
                text: "برای هر یک از ۹۸ دستگاه، بارکد دوبعدی QR Code اختصاصی تولید می‌شود. با زدن دکمه «بارکد QR دستگاه»، می‌توانید برچسب استاندارد پلاک دستگاه را پرینت گرفته و روی تابلوی برق یا بدنه دستگاه بچسبانید. تکنسین‌های تعمیرات در سالن تولید تنها با اسکن بارکد توسط دوربین موبایل مستقیماً وارد صفحه همان دستگاه می‌شوند.",
                size: 24,
                color: "334155",
                font: "B Nazanin"
              }),
            ],
          }),

          // Section 2.3 Preventive Maintenance
          new Paragraph({
            heading: HeadingLevel.HEADING_2,
            bidirectional: true,
            spacing: { before: 200, after: 120 },
            children: [
              new TextRun({
                text: "۳. مدیریت نگهداری پیشگیرانه (PM) و تقویم تعویض قطعات",
                bold: true,
                size: 26,
                color: "312e81",
                font: "B Nazanin"
              }),
            ],
          }),
          new Paragraph({
            bidirectional: true,
            spacing: { after: 200 },
            children: [
              new TextRun({
                text: "در بخش مواد مصرفی و سرویس‌ها، دوره تعویض روغن، گریس‌کاری، فیلترها و قطعات حساس درج گردیده است. سیستم به صورت خودکار اقلام گذشته از موعد را در کادر هشدار قرمز داشبورد و اقلام زیر ۳۰ روز را در کادر هشدار زرد نمایش می‌دهد تا تعمیرات پیشگیرانه پیش از بروز توقف ناخواسته انجام گیرد.",
                size: 24,
                color: "334155",
                font: "B Nazanin"
              }),
            ],
          }),

          // Section 2.4 Daily Checklist
          new Paragraph({
            heading: HeadingLevel.HEADING_2,
            bidirectional: true,
            spacing: { before: 200, after: 120 },
            children: [
              new TextRun({
                text: "۴. چک‌لیست بازرسی روزانه اپراتوری (Autonomous Maintenance)",
                bold: true,
                size: 26,
                color: "312e81",
                font: "B Nazanin"
              }),
            ],
          }),
          new Paragraph({
            bidirectional: true,
            spacing: { after: 200 },
            children: [
              new TextRun({
                text: "اپراتور در هر شیفت می‌تواند وضعیت ۵ گانه دستگاه شامل: سطح روغن و روانکاری، صدا و لرزش غیرعادی، نشتی‌های هیدرولیک و باد، عملکرد کلید قطع اضطراری، و نظافت عمومی را ثبت نماید. در صورت اعلام عیب، اعلان اضطراری به داشبورد واحد نت ارسال می‌شود.",
                size: 24,
                color: "334155",
                font: "B Nazanin"
              }),
            ],
          }),

          // Section 2.5 Inventory
          new Paragraph({
            heading: HeadingLevel.HEADING_2,
            bidirectional: true,
            spacing: { before: 200, after: 120 },
            children: [
              new TextRun({
                text: "۵. انبار قطعات یدکی، کنترل نقطه سفارش (ROP) و حواله مصرف",
                bold: true,
                size: 26,
                color: "312e81",
                font: "B Nazanin"
              }),
            ],
          }),
          new Paragraph({
            bidirectional: true,
            spacing: { after: 200 },
            children: [
              new TextRun({
                text: "ماژول انبار قطعات یدکی با تعریف سقف و کف موجودی (Min/Max Stock) از توقف خط به دلیل نبود قطعه جلوگیری می‌کند. با ورود قطعه جدید یا صدور حواله خروج به تکنسین، موجودی به صورت برخط به‌روزرسانی شده، سرمایه ریالی انبار محاسبه گردیده و گزارش کامل خروجی اکسل در دسترس است.",
                size: 24,
                color: "334155",
                font: "B Nazanin"
              }),
            ],
          }),

          // Section 2.6 Work Orders
          new Paragraph({
            heading: HeadingLevel.HEADING_2,
            bidirectional: true,
            spacing: { before: 200, after: 120 },
            children: [
              new TextRun({
                text: "۶. گردش کار دیجیتال دستور کارها و اخذ امضای الکترونیک تکنسین",
                bold: true,
                size: 26,
                color: "312e81",
                font: "B Nazanin"
              }),
            ],
          }),
          new Paragraph({
            bidirectional: true,
            spacing: { after: 200 },
            children: [
              new TextRun({
                text: "اپراتور می‌تواند درخواست تعمیر اضطراری ثبت کند؛ سرپرست نت کار را به تکنسین مکانیک یا برق ارجاع دهد و تکنسین پس از انجام کار، زمان توقف، قطعات مصرفی و اقدامات خود را ثبت کرده و مستقیماً روی صفحه نمایش با قلم یا موس امضای دیجیتال می‌زند تا دستور کار خاتمه یابد.",
                size: 24,
                color: "334155",
                font: "B Nazanin"
              }),
            ],
          }),

          // Section 2.7 OEE
          new Paragraph({
            heading: HeadingLevel.HEADING_2,
            bidirectional: true,
            spacing: { before: 200, after: 120 },
            children: [
              new TextRun({
                text: "۷. داشبورد اثربخشی کلی تجهیزات (OEE) و شاخص‌های قابلیت اطمینان (MTBF / MTTR)",
                bold: true,
                size: 26,
                color: "312e81",
                font: "B Nazanin"
              }),
            ],
          }),
          new Paragraph({
            bidirectional: true,
            spacing: { after: 200 },
            children: [
              new TextRun({
                text: "این بخش با سنجش شاخص‌های استاندارد MTBF (میانگین زمان بین دو خرابی) و MTTR (میانگین زمان تعمیر) و درصد OEE (حاصل‌ضرب نرخ دسترسی، راندمان و کیفیت)، وضعیت خطوط کارخانه را با استاندارد کلاس جهانی (بالای ۸۵ درصد) مقایسه می‌نماید.",
                size: 24,
                color: "334155",
                font: "B Nazanin"
              }),
            ],
          }),

          // Section 2.8 Hour Meter
          new Paragraph({
            heading: HeadingLevel.HEADING_2,
            bidirectional: true,
            spacing: { before: 200, after: 120 },
            children: [
              new TextRun({
                text: "۸. پایش ساعات کارکرد واقعی با کنتور (Hour-Meter PM)",
                bold: true,
                size: 26,
                color: "312e81",
                font: "B Nazanin"
              }),
            ],
          }),
          new Paragraph({
            bidirectional: true,
            spacing: { after: 200 },
            children: [
              new TextRun({
                text: "با ثبت دوره‌ای ارقام کنتور دستگاه‌ها، تعویض روغن‌ها، فیلترها و سرویس‌های ۱۰۰۰ یا ۲۵۰۰ ساعته به صورت دقیق بر اساس میزان کارکرد واقعی محاسبه شده و از تعویض زودهنگام روغن سالم یا استهلاک ناشی از تأخیر جلوگیری به عمل می‌آید.",
                size: 24,
                color: "334155",
                font: "B Nazanin"
              }),
            ],
          }),

          // Section 2.9 RCA 5-Why
          new Paragraph({
            heading: HeadingLevel.HEADING_2,
            bidirectional: true,
            spacing: { before: 200, after: 120 },
            children: [
              new TextRun({
                text: "۹. عیب‌یابی ریشه‌ای ۵-چرا (5-Why RCA) و پایگاه دانش فنی",
                bold: true,
                size: 26,
                color: "312e81",
                font: "B Nazanin"
              }),
            ],
          }),
          new Paragraph({
            bidirectional: true,
            spacing: { after: 200 },
            children: [
              new TextRun({
                text: "هنگام بروز توقفات سنگین، فرآیند ۵-چرا برای ریشه‌یابی عیب به همراه ثبت اقدامات اصلاحی دائمی به کار گرفته می‌شود. همچنین بانک راهنماهای عیب‌یابی هیدرولیک، کوره‌ها، اره‌ها و نکات ایمنی فشار بالا به عنوان گنجینه تجارب برای پرسنل جدید در دسترس است.",
                size: 24,
                color: "334155",
                font: "B Nazanin"
              }),
            ],
          }),

          // Section 2.10 Excel Export
          new Paragraph({
            heading: HeadingLevel.HEADING_2,
            bidirectional: true,
            spacing: { before: 200, after: 120 },
            children: [
              new TextRun({
                text: "۱۰. چاپ شناسنامه فنی (PDF) و خروجی‌های جامع اکسل با فارسی UTF-8",
                bold: true,
                size: 26,
                color: "312e81",
                font: "B Nazanin"
              }),
            ],
          }),
          new Paragraph({
            bidirectional: true,
            spacing: { after: 300 },
            children: [
              new TextRun({
                text: "امکان دانلود فایل‌های اکسل استاندارد برای تمام بخش‌ها (ماشین‌آلات، انبار، دستور کارها، شاخص‌های OEE و RCA) بدون بهم‌ریختگی حروف فارسی و همچنین چاپ شناسنامه فنی همراه با بارکد QR جهت ممیزی‌های رسمی ISO در سامانه تعبیه شده است.",
                size: 24,
                color: "334155",
                font: "B Nazanin"
              }),
            ],
          }),

          // Table of Actions
          new Table({
            alignment: AlignmentType.CENTER,
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              new TableRow({
                tableHeader: true,
                children: [
                  new TableCell({
                    borders: tableBorder,
                    margins: cellMargins,
                    width: { size: 25, type: WidthType.PERCENTAGE },
                    shading: { fill: "f1f5f9" },
                    children: [
                      new Paragraph({
                        bidirectional: true,
                        children: [new TextRun({ text: "ماژول نرم‌افزار", bold: true, size: 22, font: "B Nazanin" })]
                      })
                    ]
                  }),
                  new TableCell({
                    borders: tableBorder,
                    margins: cellMargins,
                    width: { size: 45, type: WidthType.PERCENTAGE },
                    shading: { fill: "f1f5f9" },
                    children: [
                      new Paragraph({
                        bidirectional: true,
                        children: [new TextRun({ text: "عملکرد و کاربری اصلی", bold: true, size: 22, font: "B Nazanin" })]
                      })
                    ]
                  }),
                  new TableCell({
                    borders: tableBorder,
                    margins: cellMargins,
                    width: { size: 30, type: WidthType.PERCENTAGE },
                    shading: { fill: "f1f5f9" },
                    children: [
                      new Paragraph({
                        bidirectional: true,
                        children: [new TextRun({ text: "کاربران هدف در کارخانه", bold: true, size: 22, font: "B Nazanin" })]
                      })
                    ]
                  })
                ]
              }),
              new TableRow({
                children: [
                  new TableCell({
                    borders: tableBorder,
                    margins: cellMargins,
                    children: [new Paragraph({ bidirectional: true, children: [new TextRun({ text: "داشبورد مدیریت نت", bold: true, size: 20, font: "B Nazanin" })] })]
                  }),
                  new TableCell({
                    borders: tableBorder,
                    margins: cellMargins,
                    children: [new Paragraph({ bidirectional: true, children: [new TextRun({ text: "پایش هشدارهای اضطراری، اقلام گذشته از موعد و مرکز کنترل CMMS", size: 20, font: "B Nazanin" })] })]
                  }),
                  new TableCell({
                    borders: tableBorder,
                    margins: cellMargins,
                    children: [new Paragraph({ bidirectional: true, children: [new TextRun({ text: "مدیر کارخانه، سرپرست فنی", size: 20, font: "B Nazanin" })] })]
                  })
                ]
              }),
              new TableRow({
                children: [
                  new TableCell({
                    borders: tableBorder,
                    margins: cellMargins,
                    children: [new Paragraph({ bidirectional: true, children: [new TextRun({ text: "لیست ۹۸ دستگاه", bold: true, size: 20, font: "B Nazanin" })] })]
                  }),
                  new TableCell({
                    borders: tableBorder,
                    margins: cellMargins,
                    children: [new Paragraph({ bidirectional: true, children: [new TextRun({ text: "مشاهده شناسنامه، مشخصات موتورها، چاپ پلاک بارکد QR و فیلتر سالن‌ها", size: 20, font: "B Nazanin" })] })]
                  }),
                  new TableCell({
                    borders: tableBorder,
                    margins: cellMargins,
                    children: [new Paragraph({ bidirectional: true, children: [new TextRun({ text: "تکنسین نت، ممیزان ISO", size: 20, font: "B Nazanin" })] })]
                  })
                ]
              }),
              new TableRow({
                children: [
                  new TableCell({
                    borders: tableBorder,
                    margins: cellMargins,
                    children: [new Paragraph({ bidirectional: true, children: [new TextRun({ text: "انبار قطعات یدکی", bold: true, size: 20, font: "B Nazanin" })] })]
                  }),
                  new TableCell({
                    borders: tableBorder,
                    margins: cellMargins,
                    children: [new Paragraph({ bidirectional: true, children: [new TextRun({ text: "کنترل نقطه سفارش، ارزش‌گذاری ریالی، صدور حواله و لاگ مصرف", size: 20, font: "B Nazanin" })] })]
                  }),
                  new TableCell({
                    borders: tableBorder,
                    margins: cellMargins,
                    children: [new Paragraph({ bidirectional: true, children: [new TextRun({ text: "انباردار فنی، مدیر بازرگانی و خرید", size: 20, font: "B Nazanin" })] })]
                  })
                ]
              }),
              new TableRow({
                children: [
                  new TableCell({
                    borders: tableBorder,
                    margins: cellMargins,
                    children: [new Paragraph({ bidirectional: true, children: [new TextRun({ text: "دستور کارهای نت", bold: true, size: 20, font: "B Nazanin" })] })]
                  }),
                  new TableCell({
                    borders: tableBorder,
                    margins: cellMargins,
                    children: [new Paragraph({ bidirectional: true, children: [new TextRun({ text: "درخواست اضطراری، ارجاع، کسر قطعه از انبار و امضای دیجیتال", size: 20, font: "B Nazanin" })] })]
                  }),
                  new TableCell({
                    borders: tableBorder,
                    margins: cellMargins,
                    children: [new Paragraph({ bidirectional: true, children: [new TextRun({ text: "اپراتور خط، تکنسین و سرپرست نت", size: 20, font: "B Nazanin" })] })]
                  })
                ]
              }),
              new TableRow({
                children: [
                  new TableCell({
                    borders: tableBorder,
                    margins: cellMargins,
                    children: [new Paragraph({ bidirectional: true, children: [new TextRun({ text: "داشبورد OEE و قابلیت اطمینان", bold: true, size: 20, font: "B Nazanin" })] })]
                  }),
                  new TableCell({
                    borders: tableBorder,
                    margins: cellMargins,
                    children: [new Paragraph({ bidirectional: true, children: [new TextRun({ text: "تحلیل شاخص‌های MTBF/MTTR، راندمان OEE و ماشین‌حساب شیفت", size: 20, font: "B Nazanin" })] })]
                  }),
                  new TableCell({
                    borders: tableBorder,
                    margins: cellMargins,
                    children: [new Paragraph({ bidirectional: true, children: [new TextRun({ text: "مدیر تولید، مهندس صنایع و بهره‌وری", size: 20, font: "B Nazanin" })] })]
                  })
                ]
              }),
              new TableRow({
                children: [
                  new TableCell({
                    borders: tableBorder,
                    margins: cellMargins,
                    children: [new Paragraph({ bidirectional: true, children: [new TextRun({ text: "ساعات کارکرد (کنتور)", bold: true, size: 20, font: "B Nazanin" })] })]
                  }),
                  new TableCell({
                    borders: tableBorder,
                    margins: cellMargins,
                    children: [new Paragraph({ bidirectional: true, children: [new TextRun({ text: "سرویس‌های ۱۰۰۰ و ۲۵۰۰ ساعته بر مبنای کارکرد واقعی کنتور دستگاه", size: 20, font: "B Nazanin" })] })]
                  }),
                  new TableCell({
                    borders: tableBorder,
                    margins: cellMargins,
                    children: [new Paragraph({ bidirectional: true, children: [new TextRun({ text: "اپراتور شیفت، تکنسین روانکاری", size: 20, font: "B Nazanin" })] })]
                  })
                ]
              }),
              new TableRow({
                children: [
                  new TableCell({
                    borders: tableBorder,
                    margins: cellMargins,
                    children: [new Paragraph({ bidirectional: true, children: [new TextRun({ text: "عیب‌یابی ریشه‌ای (5-Why)", bold: true, size: 20, font: "B Nazanin" })] })]
                  }),
                  new TableCell({
                    borders: tableBorder,
                    margins: cellMargins,
                    children: [new Paragraph({ bidirectional: true, children: [new TextRun({ text: "تحلیل ریشه‌ای توقفات خط و دسترسی به بانک راهنماهای عیب‌یابی", size: 20, font: "B Nazanin" })] })]
                  }),
                  new TableCell({
                    borders: tableBorder,
                    margins: cellMargins,
                    children: [new Paragraph({ bidirectional: true, children: [new TextRun({ text: "تیم مهندسی و عیب‌یابی کارخانه", size: 20, font: "B Nazanin" })] })]
                  })
                ]
              }),
            ]
          }),

          // Footer
          new Paragraph({
            alignment: AlignmentType.CENTER,
            bidirectional: true,
            spacing: { before: 400 },
            children: [
              new TextRun({
                text: "سامانه یکپارچه نگهداری و تعمیرات پیشگیرانه (CMMS) • نسخه کارخانه‌ای جامع",
                size: 20,
                color: "64748b",
                font: "B Nazanin"
              }),
            ],
          })
        ]
      }
    ]
  });

  return await Packer.toBlob(doc);
}

export async function downloadNativeWordDocument() {
  try {
    const blob = await generateNativeDocx();
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "راهنمای_جامع_سامانه_نت_کارخانه.docx";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  } catch (err) {
    console.error("Native docx generation failed, falling back to HTML Word doc:", err);
    // Fallback to HTML-based Word export
    const htmlContent = generateDocxHtml();
    const blob = new Blob(["\ufeff" + htmlContent], {
      type: "application/msword;charset=utf-8"
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "راهنمای_جامع_سامانه_نت_کارخانه.doc";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }
}
