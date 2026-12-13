@echo off
setlocal
rem ==================================================================
rem  saytni-yangilash.bat
rem  GitHub'dagi yangi kodni oladi, paketlarni o'rnatadi, serverni
rem  qayta yig'adi va baza jadvallarini yangilaydi.
rem  Ishlatish: faylni ikki marta bosing.
rem
rem  "sinov" argumenti (CI uchun): git qadamlari, port tekshiruvi va
rem  baza qadami o'tkazib yuboriladi, pause qilinmaydi.
rem
rem  DATABASE_URL hech qachon ekranga chiqarilmaydi va so'ralmaydi.
rem ==================================================================

rem git pull shu faylning o'zini ham yangilashi mumkin. cmd esa .bat
rem faylni ishlash davomida qatorma-qator o'qiydi, shuning uchun fayl
rem nusxasi TEMP papkaga ko'chiriladi va o'sha nusxa ishlatiladi.
if /i "%~1"=="--ichki" goto ichki
set "NUSXA=%TEMP%\saytni-yangilash-nusxa.bat"
copy /y "%~f0" "%NUSXA%" >nul 2>nul
if errorlevel 1 goto shu_yerda
"%NUSXA%" --ichki "%~dp0." %1

:shu_yerda
set "LOYIHA=%~dp0."
set "REJIM=%~1"
goto boshlash

:ichki
set "LOYIHA=%~2"
set "REJIM=%~3"

:boshlash
cd /d "%LOYIHA%"
if errorlevel 1 goto xato_papka
title Saytni yangilash
set "SINOV="
if /i "%REJIM%"=="sinov" set "SINOV=1"

echo.
echo ==================================================
echo   Metrologiya sayti: yangilash
echo ==================================================
echo Papka: %CD%
if defined SINOV echo Rejim: sinov - git, port va baza qadamlari o'tkazib yuboriladi
echo.

if not exist "pnpm-workspace.yaml" goto xato_papka
where git >nul 2>nul
if errorlevel 1 goto xato_git_yoq
where pnpm >nul 2>nul
if errorlevel 1 goto xato_pnpm_yoq

if defined SINOV goto paketlar

rem ---------- Sayt ishlab turgan bo'lsa, to'xtatish kerak ----------
:port_tekshir
powershell -NoProfile -ExecutionPolicy Bypass -Command "try { if (Get-NetTCPConnection -State Listen -LocalPort 8080,5173 -ErrorAction Stop) { exit 3 } } catch { exit 0 }; exit 0"
if not errorlevel 3 goto git_tekshir
echo [!] Sayt hozir ishlab turibdi: 8080 yoki 5173-port band.
echo     "Server" va "Sahifalar" nomli qora oynalarni yoping.
echo     Oyna ichida Ctrl+C bosing yoki oynaning X tugmasini bosing.
echo     Keyin shu yerga qaytib istalgan tugmani bosing.
echo.
pause
echo.
goto port_tekshir

rem ---------- Git: tarmoq va mahalliy o'zgarishlar ----------
:git_tekshir
git rev-parse --is-inside-work-tree >nul 2>nul
if errorlevel 1 goto xato_git_papka
set "TARMOQ="
for /f "delims=" %%b in ('git rev-parse --abbrev-ref HEAD') do set "TARMOQ=%%b"
if /i not "%TARMOQ%"=="main" goto xato_tarmoq
git diff --quiet HEAD --
if errorlevel 1 goto xato_ozgarish

set "ESKI="
for /f "delims=" %%h in ('git rev-parse HEAD') do set "ESKI=%%h"

echo [1/4] GitHub'dan yangi kodni olish: git pull
git pull --ff-only
if errorlevel 1 goto xato_pull

set "YANGI="
for /f "delims=" %%h in ('git rev-parse HEAD') do set "YANGI=%%h"
echo.
if "%ESKI%"=="%YANGI%" echo     Kod allaqachon eng yangi holatda.
if not "%ESKI%"=="%YANGI%" echo     Yangi o'zgarishlar:
if not "%ESKI%"=="%YANGI%" git --no-pager log --oneline %ESKI%..%YANGI%
echo.

rem ---------- Paketlar va server build ----------
:paketlar
echo [2/4] Paketlarni o'rnatish: pnpm install
call pnpm install --frozen-lockfile
if errorlevel 1 goto xato_install
echo.

echo [3/4] Serverni yig'ish: api-server build
call pnpm --filter @workspace/api-server run build
if errorlevel 1 goto xato_build
echo.

if defined SINOV goto tayyor

rem ---------- Baza jadvallari ----------
echo [4/4] Baza jadvallarini yangilash: db push
if not defined DATABASE_URL goto xato_baza_manzil
call pnpm --filter @workspace/db run push
if errorlevel 1 goto xato_baza
echo.

:tayyor
echo ==================================================
echo   TAYYOR. Sayt yangilandi.
echo   Endi saytni-ishga-tushirish.bat faylini ishga tushiring.
echo ==================================================
echo.
if not defined SINOV pause
exit /b 0

rem ======================== Xato xabarlari ========================
:xato_papka
echo [X] Loyiha papkasi topilmadi yoki noto'g'ri.
echo     Bu fayl pnpm-workspace.yaml turgan papkada bo'lishi kerak.
goto toxtash

:xato_git_yoq
echo [X] git dasturi topilmadi. Git for Windows o'rnatilganini tekshiring.
goto toxtash

:xato_pnpm_yoq
echo [X] pnpm dasturi topilmadi. Buyruq oynasida: npm install -g pnpm
goto toxtash

:xato_git_papka
echo [X] Bu papka git bilan yuklanmagan, git pull ishlamaydi.
echo     Loyihani git clone bilan olingan papkadan ishga tushiring.
goto toxtash

:xato_tarmoq
echo [X] Hozir "main" emas, "%TARMOQ%" tarmog'idasiz.
echo     Qaytish uchun: git checkout main
echo     Hech narsa o'zgartirilmadi.
goto toxtash

:xato_ozgarish
echo [X] Kompyuterda git'ga kiritilmagan o'zgarishlar bor, git pull ularni
echo     ustidan yozib yuborishi mumkin. Shuning uchun yangilash to'xtatildi.
echo     O'zgargan fayllar:
git status --short --untracked-files=no
echo.
echo     Agar bu fayllarni o'zingiz o'zgartirmagan bo'lsangiz, asl holiga
echo     qaytarish: git checkout -- FAYL_NOMI
echo     O'zingiz o'zgartirgan bo'lsangiz, avval nusxasini saqlab qo'ying.
echo     Hech narsa o'zgartirilmadi.
goto toxtash

:xato_pull
echo [X] git pull bajarilmadi. Yuqoridagi git xabarini o'qing.
echo     Ko'p uchraydigan sabablar: internet yo'q yoki GitHub'ga kirish
echo     paroli/tokeni eskirgan. Kod o'zgartirilmadi.
goto toxtash

:xato_install
echo [X] pnpm install bajarilmadi. Yuqoridagi xabarni o'qing.
echo     "EPERM" yoki "EBUSY" bo'lsa, sayt oynalari yopilmagan bo'lishi
echo     mumkin: ularni yopib, shu faylni qayta ishga tushiring.
echo     Kod yangilangan, lekin paketlar to'liq o'rnatilmagan: sayt hozir
echo     ishga tushmasligi mumkin.
goto toxtash

:xato_build
echo [X] Server build bajarilmadi. Yuqoridagi xabarni o'qing.
echo     Sayt hozir ishga tushmasligi mumkin.
goto toxtash

:xato_baza_manzil
echo [X] DATABASE_URL o'zgaruvchisi topilmadi.
echo     Windows'da "Muhit o'zgaruvchilari" (Environment Variables) ichida
echo     foydalanuvchi uchun DATABASE_URL borligini tekshiring, keyin
echo     yangi oynada shu faylni qayta ishga tushiring.
echo     Kod va server yangilandi, faqat baza jadvallari yangilanmadi.
goto toxtash

:xato_baza
echo [X] Baza jadvallarini yangilash bajarilmadi. Yuqoridagi xabarni o'qing.
echo     PostgreSQL xizmati ishlab turganini tekshiring.
echo     Kod va server yangilandi, faqat baza jadvallari yangilanmadi.
goto toxtash

:toxtash
echo.
echo Yangilash TO'XTATILDI.
echo.
if not defined SINOV pause
exit /b 1
