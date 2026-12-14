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

جزئیات در `build/BUILD.md`. دستورهای کامل (از پوشه `build`):

```bash
mkdir -p seatest payload
esbuild ../server/index.js --bundle --platform=node --format=cjs --outfile=seatest/server.cjs '--external:node:*'
node --experimental-sea-config sea-config.json
cp "$(which node)" seatest/CMMS-Plant-Server.exe
../server/node_modules/.bin/postject seatest/CMMS-Plant-Server.exe NODE_SEA_BLOB seatest/sea-prep.blob \
  --sentinel-fuse NODE_SEA_FUSE_fce680ab2cc467b6e072b8b5df1996b2

# payload: exe + web/dist + docs + tools
cp seatest/CMMS-Plant-Server.exe payload/
cp -r ../web/dist payload/web/dist
cp -r ../docs/. payload/docs/
cp -r ../tools/. payload/tools/

makensis installer.nsi        # → Setup-CMMS-Plant.exe
```

نصب‌کننده پورت 8080 را در فایروال باز می‌کند، یک Scheduled Task برای اجرای خودکار با ویندوز می‌سازد و داده را در
`C:\ProgramData\CMMS Plant Server\data` نگه می‌دارد.
