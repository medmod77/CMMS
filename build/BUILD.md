# CMMS Plant Server — بازسازی از سورس

## سورس
`D:\Claude\CMMS-Source\` (استخراج از `CMMS-Internal-PLANT.zip`).
- `server/` — Express، TS نبودن، داده در JSON
- `web/` — React + Vite (خروجی build در `web/dist`)

## تغییرات لازم برای ساخت (done)
- `server/store.js` — داده در `CMMS_DATA_DIR` / `%ProgramData%\...` وقتی در Program Files
- `server/index.js` — `HERE` fallback برای SEA (باندل CJS `import.meta.url` ندارد)؛ `WEB_DIR` از `web/dist` کنار exe یا `../web/dist`

## ساخت exe (SEA)
1. `cd D:\Claude\CMMS-Source\web && npm install && npx vite build`
2. باندل سرور: `esbuild server/index.js --bundle --platform=node --format=cjs`
3. `node --experimental-sea-config sea-config.json`
4. `postject CMMS-Plant-Server.exe NODE_SEA_BLOB sea-prep.blob`
5. web/dist کنار exe در پوشه web/dist

## ساخت installer
`makensis installer.nsi` → `Setup-CMMS-Plant.exe`
نصب: `C:\Program Files\CMMS Plant Server` + تسک استارت‌آپ (schtasks via .bat) + فایروال 8080
