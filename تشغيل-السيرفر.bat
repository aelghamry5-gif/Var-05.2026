@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js غير مثبت على الجهاز.
  echo شغل نسخة الديسكتوب مباشرة من ملف تشغيل-البرنامج.bat أو FoodAgencyERP.hta
  pause
  exit /b 1
)
set OPEN_BROWSER=1
node server.js
pause
