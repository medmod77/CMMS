# سامانه نت کارخانه (CMMS) — توس پیوند

کد کامل و قابل ویرایش پروژه. نسخه نصب‌شدنی برای Windows Server 2025 هم از همین کد ساخته می‌شود.

## ساختار

```
server/        سرور Express (ESM) — index.js، auth.js، store.js
web/           فرانت‌اند React + Vite + TypeScript (کد منبع در web/src)
web/dist/      خروجی ساخته‌شده فرانت‌اند (سرور همین را سرو می‌کند)
build/         installer.nsi و build-server-exe.ps1 برای ساخت exe و نصب‌کننده
docs/          راهنمای نصب و راهنمای کاربری
tools/         اسکریپت پشتیبان‌گیری و بررسی پیش‌نیاز
release/       فایل نصبی آماده (در گیت نیست)
```

## اجرا در حالت توسعه

```bash
cd server && npm install
cd ../web && npm install
cd ../web && npm run build      # ساخت web/dist
cd ../server && npm start       # پورت 8080
```

ورود اولیه: `admin` / `admin123`

## متغیرهای محیطی

- `CMMS_DATA_DIR` — پوشه داده (پیش‌فرض: `data` کنار سرور؛ در Program Files به `C:\ProgramData\CMMS Plant Server\data`)
- `PORT` — پیش‌فرض 8080
- `HOST` — پیش‌فرض 0.0.0.0

## داده

فایل‌های JSON در پوشه داده: `users.json`، `sessions.json`، `server-secret.json` و مجموعه‌های
`machines`، `workOrders`، `spareParts`، `stockTransactions`، `operatingHours`، `rcaRecords`،
`knowledgeArticles`، `dailyChecklists`.

رمزها با `scrypt` هش می‌شوند.

## ساخت نصب‌کننده

جزئیات در `build/BUILD.md`:

1. `web` را بسازید (`npm run build`).
2. سرور را با esbuild باندل کنید و با Node SEA یک exe بسازید (`build-server-exe.ps1`).
3. `makensis build/installer.nsi` → `Setup-CMMS-Plant.exe`.

نصب‌کننده پورت 8080 را در فایروال باز می‌کند، یک Scheduled Task برای اجرای خودکار با ویندوز می‌سازد و داده را در
`C:\ProgramData\CMMS Plant Server\data` نگه می‌دارد.
