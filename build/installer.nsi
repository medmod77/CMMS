; ============================================================================
;  CMMS Plant Server - Installer
;  Tose Peyvand Industrial Co. / شرکت توس پیوند
;
;  Installs the self-contained CMMS server, opens TCP 8080 in Windows
;  Firewall, registers a boot-time scheduled task so the server starts with
;  Windows, and drops a Start Menu entry. No runtime prerequisites exist:
;  the server binary imports only ADVAPI32 / KERNEL32 / WS2_32.
; ============================================================================

Unicode true

!include "MUI2.nsh"
!include "LogicLib.nsh"
!include "x64.nsh"

!define APPNAME     "CMMS Plant Server"
!define APPTITLE    "سامانه نت شرکت توس پیوند"
!define PUBLISHER   "شرکت توس پیوند"
!define APPVER      "1.0.0"
!define TASKNAME    "CMMS Plant Server"
!define FWRULE      "CMMS Plant Server (TCP 8080)"
!define REGKEY      "Software\CMMSPlantServer"
!define UNREGKEY    "Software\Microsoft\Windows\CurrentVersion\Uninstall\CMMSPlantServer"

Name "${APPTITLE}"
OutFile "Setup-CMMS-Plant.exe"
InstallDir "$PROGRAMFILES64\CMMS Plant Server"
InstallDirRegKey HKLM "${REGKEY}" "InstallDir"
RequestExecutionLevel admin
SetCompressor /SOLID lzma
ShowInstDetails show
SetOverwrite try
SetDatablockCreateSkipChecksums

VIProductVersion "1.0.0.0"
VIAddVersionKey /LANG=1033 "ProductName"     "${APPNAME}"
VIAddVersionKey /LANG=1033 "CompanyName"     "${PUBLISHER}"
VIAddVersionKey /LANG=1033 "FileDescription" "CMMS Plant Server Installer"
VIAddVersionKey /LANG=1033 "FileVersion"     "${APPVER}"
VIAddVersionKey /LANG=1033 "ProductVersion"  "${APPVER}"
VIAddVersionKey /LANG=1033 "LegalCopyright"  "© ${PUBLISHER}"

; ---------------------------------------------------------------- interface
!define MUI_ABORTWARNING
!define MUI_WELCOMEPAGE_TITLE "نصب سامانه نت شرکت توس پیوند"
!define MUI_WELCOMEPAGE_TEXT "این برنامه سامانه نگهداری و تعمیرات (نت) را روی این کامپیوتر نصب می‌کند.$\r$\n$\r$\nپس از نصب:$\r$\n  •  سامانه روی پورت ۸۰۸۰ اجرا می‌شود$\r$\n  •  پورت در فایروال ویندوز باز می‌شود تا کامپیوترهای دیگر وصل شوند$\r$\n  •  با هر بار روشن شدن ویندوز، سامانه خودکار بالا می‌آید$\r$\n$\r$\nهیچ پیش‌نیازی لازم نیست — نه Node.js، نه .NET، نه دیتابیس، نه اینترنت."
!define MUI_COMPONENTSPAGE_SMALLDESC
!define MUI_DIRECTORYPAGE_TEXT_TOP "پوشه نصب سامانه را انتخاب کنید."
!define MUI_FINISHPAGE_TITLE "نصب کامل شد"
!define MUI_FINISHPAGE_TEXT "سامانه نصب و راه‌اندازی شد.$\r$\n$\r$\nآدرس دسترسی از این کامپیوتر:$\r$\nhttp://localhost:8080$\r$\n$\r$\nآدرس برای سایر کامپیوترهای کارخانه:$\r$\nhttp://<آی‌پی این سرور>:8080$\r$\n$\r$\nنام کاربری اولیه: admin   رمز: admin123$\r$\nپس از اولین ورود، رمز را از «مدیریت کاربران» عوض کنید."
!define MUI_FINISHPAGE_SHOWREADME "http://localhost:8080"
!define MUI_FINISHPAGE_SHOWREADME_TEXT "باز کردن سامانه در مرورگر"
!define MUI_FINISHPAGE_SHOWREADME_NOTCHECKED

!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_COMPONENTS
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH

!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES

!insertmacro MUI_LANGUAGE "Farsi"
!insertmacro MUI_LANGUAGE "English"

; ------------------------------------------------------------------- helpers
!macro StopServer
  nsExec::ExecToLog 'schtasks /End /TN "${TASKNAME}"'
  Pop $0
  nsExec::ExecToLog 'taskkill /F /IM CMMS-Plant-Server.exe'
  Pop $0
  Sleep 800
!macroend

!macro DeleteLegacyAutorun
  DeleteRegValue HKLM "Software\Microsoft\Windows\CurrentVersion\Run" "CMMSPlantServer"
  DeleteRegValue HKLM "Software\WOW6432Node\Microsoft\Windows\CurrentVersion\Run" "CMMSPlantServer"
!macroend

; ------------------------------------------------------------------ sections
Section "برنامه سامانه نت (اجباری)" SEC_APP
  SectionIn RO
  SetShellVarContext all
  SetOutPath "$INSTDIR"

  ; Stop any running copy before overwriting the binary.
  !insertmacro StopServer

  ; Retire an autostart entry left behind by an earlier CMMS build so the
  ; server cannot be launched twice at boot (second copy fails on port 8080).
  !insertmacro DeleteLegacyAutorun

  ; Clear files an earlier CMMS build may have put in this folder, so the
  ; result is exactly one installation rather than two layered together.
  Delete "$INSTDIR\راهنمای-نصب.md"
  Delete "$INSTDIR\راهنمای-کاربری.md"
  Delete "$INSTDIR\شروع-سرویس.bat"
  RMDir /r "$INSTDIR\پیش-نیاز"
  RMDir /r "$INSTDIR\data"
  Delete "$INSTDIR\uninstall.exe"

  SetOverwrite on
  File "payload\CMMS-Plant-Server.exe"
  SetOutPath "$INSTDIR\web"
  File /r "payload\web\*.*"
  SetOutPath "$INSTDIR\docs"
  File /r "payload\docs\*.*"
  SetOutPath "$INSTDIR\tools"
  File /r "payload\tools\*.*"

  ; Data lives outside Program Files so the service can always write to it.
  CreateDirectory "$APPDATA\CMMS Plant Server\data"
  nsExec::ExecToLog 'icacls "$APPDATA\CMMS Plant Server" /grant *S-1-5-32-545:(OI)(CI)M /T /C'
  Pop $0

  ; Start Menu
  CreateDirectory "$SMPROGRAMS\CMMS Plant Server"
  CreateShortCut "$SMPROGRAMS\CMMS Plant Server\سامانه نت.lnk"     "$INSTDIR\CMMS-Plant-Server.exe" "" "$INSTDIR\CMMS-Plant-Server.exe" 0
  CreateShortCut "$SMPROGRAMS\CMMS Plant Server\حذف نصب.lnk"       "$INSTDIR\uninstall.exe" "" "$INSTDIR\uninstall.exe" 0
  CreateShortCut "$SMPROGRAMS\CMMS Plant Server\راهنمای نصب.lnk"   "$INSTDIR\docs\راهنمای-نصب.md"
  CreateShortCut "$SMPROGRAMS\CMMS Plant Server\راهنمای کاربری.lnk" "$INSTDIR\docs\راهنمای-کاربری.md"

  ; Registry: uninstall entry. SetRegView 64 keeps the keys in the native hive
  ; — otherwise WOW64 redirection hides the app from Apps & Features.
  WriteUninstaller "$INSTDIR\uninstall.exe"
  SetRegView 64
  WriteRegStr   HKLM "${REGKEY}" "InstallDir" "$INSTDIR"
  WriteRegStr   HKLM "${UNREGKEY}" "DisplayName"     "${APPTITLE}"
  WriteRegStr   HKLM "${UNREGKEY}" "DisplayVersion"  "${APPVER}"
  WriteRegStr   HKLM "${UNREGKEY}" "Publisher"       "${PUBLISHER}"
  WriteRegStr   HKLM "${UNREGKEY}" "InstallLocation" "$INSTDIR"
  WriteRegStr   HKLM "${UNREGKEY}" "DisplayIcon"     "$INSTDIR\CMMS-Plant-Server.exe"
  WriteRegStr   HKLM "${UNREGKEY}" "UninstallString" '"$INSTDIR\uninstall.exe"'
  WriteRegDWORD HKLM "${UNREGKEY}" "NoModify" 1
  WriteRegDWORD HKLM "${UNREGKEY}" "NoRepair" 1
  SetRegView 32
SectionEnd

Section "باز کردن پورت ۸۰۸۰ در فایروال" SEC_FW
  SetShellVarContext all
  nsExec::ExecToLog 'netsh advfirewall firewall delete rule name="${FWRULE}"'
  Pop $0
  nsExec::ExecToLog 'netsh advfirewall firewall add rule name="${FWRULE}" dir=in action=allow protocol=TCP localport=8080 profile=any enable=yes'
  Pop $0
  ; Also allow by program, in case the bind address changes later.
  nsExec::ExecToLog 'netsh advfirewall firewall add rule name="${FWRULE} Program" dir=in action=allow program="$INSTDIR\CMMS-Plant-Server.exe" enable=yes profile=any'
  Pop $0

  ; Extra safety: verify rule exists after creation
  nsExec::ExecToLog 'netsh advfirewall firewall show rule name="${FWRULE}" all'
  Pop $0
SectionEnd

Section "اجرای خودکار با روشن شدن ویندوز" SEC_BOOT
  SetShellVarContext all
  ; schtasks reaches the task scheduler correctly only when its arguments go
  ; through a command interpreter: nsExec alone eats the quotes around a path
  ; that contains spaces (C:\Program Files\...). The .bat below is generated
  ; at install time so $INSTDIR is baked in wherever the user chose to install.
  FileOpen $1 "$TEMP\cmms-mktask.bat" w
  FileWrite $1 '@echo off$\r$\n'
  FileWrite $1 'schtasks /Create /TN "${TASKNAME}" /TR "\"$INSTDIR\CMMS-Plant-Server.exe\"" /SC ONSTART /RU SYSTEM /RL HIGHEST /F /DELAY 0000:20$\r$\n'
  FileClose $1
  nsExec::ExecToLog 'cmd /c "$TEMP\cmms-mktask.bat"'
  Pop $0
  Delete "$TEMP\cmms-mktask.bat"

  ; Run it right now under the SYSTEM session: no console window, works
  ; whether or not anyone is logged in.
  nsExec::ExecToLog 'schtasks /Run /TN "${TASKNAME}"'
  Pop $0
  Sleep 1500
SectionEnd

Section "میان‌بر روی دسکتاپ" SEC_DESK
  SetShellVarContext all
  CreateShortCut "$DESKTOP\سامانه نت.lnk" "$INSTDIR\CMMS-Plant-Server.exe" "" "$INSTDIR\CMMS-Plant-Server.exe" 0
SectionEnd

!insertmacro MUI_FUNCTION_DESCRIPTION_BEGIN
  !insertmacro MUI_DESCRIPTION_TEXT ${SEC_APP}  "فایل‌های سامانه را در این کامپیوتر نصب می‌کند. (اجباری)"
  !insertmacro MUI_DESCRIPTION_TEXT ${SEC_FW}   "پورت ۸۰۸۰ را در فایروال ویندوز باز می‌کند تا سایر کامپیوترهای کارخانه بتوانند به سامانه وصل شوند. پیشنهاد می‌شود."
  !insertmacro MUI_DESCRIPTION_TEXT ${SEC_BOOT} "با هر بار روشن شدن ویندوز، سامانه خودکار و بدون نیاز به ورود کاربر بالا می‌آید. برای سرور اصلی کارخانه پیشنهاد می‌شود."
  !insertmacro MUI_DESCRIPTION_TEXT ${SEC_DESK} "یک میان‌بر روی دسکتاپ می‌سازد."
!insertmacro MUI_FUNCTION_DESCRIPTION_END

; ----------------------------------------------------------------- functions
Function .onInit
  ${IfNot} ${RunningX64}
    MessageBox MB_ICONSTOP "این سامانه فقط روی ویندوز ۶۴ بیتی اجرا می‌شود.$\r$\nThis application requires 64-bit Windows."
    Abort
  ${EndIf}
  SetRegView 64
  SetShellVarContext all
FunctionEnd

Function .onInstSuccess
  ; With the boot task deselected the server is not started here on purpose —
  ; the user opens it from the Start Menu shortcut when they want it, and the
  ; task will not exist to conflict with that.
FunctionEnd

; ----------------------------------------------------------------- uninstall
Section "Uninstall"
  SetShellVarContext all

  !insertmacro StopServer

  nsExec::ExecToLog 'schtasks /Delete /TN "${TASKNAME}" /F'
  Pop $0
  nsExec::ExecToLog 'netsh advfirewall firewall delete rule name="${FWRULE}"'
  Pop $0
  nsExec::ExecToLog 'netsh advfirewall firewall delete rule name="${FWRULE} Program"'
  Pop $0

  Delete "$INSTDIR\CMMS-Plant-Server.exe"
  Delete "$INSTDIR\uninstall.exe"
  RMDir /r "$INSTDIR\web"
  RMDir /r "$INSTDIR\docs"
  RMDir /r "$INSTDIR\tools"
  RMDir /r "$INSTDIR\data"
  ; files an earlier CMMS build left in the same folder
  Delete "$INSTDIR\راهنمای-نصب.md"
  Delete "$INSTDIR\راهنمای-کاربری.md"
  Delete "$INSTDIR\شروع-سرویس.bat"
  RMDir /r "$INSTDIR\پیش-نیاز"
  RMDir "$INSTDIR"

  Delete "$SMPROGRAMS\CMMS Plant Server\*.lnk"
  RMDir "$SMPROGRAMS\CMMS Plant Server"
  Delete "$DESKTOP\سامانه نت.lnk"

  SetRegView 64
  DeleteRegKey HKLM "${UNREGKEY}"
  DeleteRegKey HKLM "${REGKEY}"
  SetRegView 32

  ; Data is precious: an unattended (silent) uninstall always keeps it.
  IfSilent keepdata
  MessageBox MB_YESNO|MB_ICONQUESTION "اطلاعات سامانه (دستورکارها، قطعات، کاربران) هم پاک شود؟$\r$\n$\r$\nاگر مطمئن نیستید «خیر» را بزنید تا اطلاعات باقی بماند." IDNO keepdata
    RMDir /r "$APPDATA\CMMS Plant Server"
    Goto donedata
  keepdata:
    DetailPrint "اطلاعات سامانه در این مسیر نگه داشته شد: $APPDATA\CMMS Plant Server"
  donedata:
SectionEnd
