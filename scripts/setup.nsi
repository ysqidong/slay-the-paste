Unicode true
RequestExecutionLevel user
!include "MUI2.nsh"
!include "x64.nsh"
!include "FileFunc.nsh"
!define APP "Slay the Paste"
!define BIN "slay the paste.exe"
!define REG "Software\Microsoft\Windows\CurrentVersion\Uninstall\SlayThePaste"
Name "${APP} 1.1.0"
OutFile "${OUTFILE}"
InstallDir "$LOCALAPPDATA\Programs\Slay the Paste"
SetCompressor /SOLID lzma
SetCompressorDictSize 32
ShowInstDetails nevershow
ShowUninstDetails nevershow
VIProductVersion "1.1.0.0"
VIAddVersionKey "FileVersion" "1.1.0"
VIAddVersionKey "ProductVersion" "1.1.0"
VIAddVersionKey "ProductName" "${APP}"
VIAddVersionKey "FileDescription" "Slay the Paste Setup (x64)"
VIAddVersionKey "LegalCopyright" "Slay the Paste contributors, eSearch contributors · GPL v3"
!define MUI_ICON "${INPUT}\resources\app\assets\logo\icon.ico"
!define MUI_UNICON "${INPUT}\resources\app\assets\logo\icon.ico"
!define MUI_ABORTWARNING
!define MUI_WELCOMEPAGE_TITLE "安装 Slay the Paste"
!define MUI_WELCOMEPAGE_TEXT "截图、标注、长截图与录屏。$\r$\n$\r$\n安装仅对当前 Windows 用户生效。升级前，请从托盘菜单退出正在运行的版本。$\r$\n$\r$\n普通截图无需账号。识字和翻译可在安装后填写自己的 DeepSeek API 密钥。"
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!define MUI_FINISHPAGE_RUN "$INSTDIR\${BIN}"
!define MUI_FINISHPAGE_RUN_TEXT "启动 Slay the Paste"
!define MUI_FINISHPAGE_TEXT "Alt+S 截图并复制，Alt+C 同时保存到图片目录。$\r$\n$\r$\n右键单击托盘图标，选择「DeepSeek API 密钥」即可设置识字与翻译。"
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "SimpChinese"

Function .onInit
  ${IfNot} ${RunningX64}
    MessageBox MB_OK|MB_ICONSTOP "需要 64 位 Windows。"
    Abort
  ${EndIf}
  SetRegView 64
FunctionEnd

Section
  SetShellVarContext current
  SetOutPath "$INSTDIR"
  IfFileExists "$INSTDIR\${BIN}" 0 extract
  ClearErrors
  FileOpen $0 "$INSTDIR\${BIN}" a
  IfErrors locked
  FileClose $0
  Goto extract
 locked:
  MessageBox MB_ICONSTOP|MB_OK "请从托盘退出正在运行的 Slay the Paste，然后重新安装。" /SD IDOK
  Abort
 extract:
  File /r /x "lint.log" "${INPUT}\*.*"
  ReadRegStr $0 HKCU "${REG}" "InstallLocation"
  StrCmp $0 "$INSTDIR" 0 +2
  Call RemoveLegacyComponents
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  ${GetParameters} $0
  ClearErrors
  ${GetOptions} $0 "/NOREG" $1
  IfErrors register done
 register:
  CreateShortcut "$SMPROGRAMS\Slay the Paste (x64).lnk" "$INSTDIR\${BIN}" "" "$INSTDIR\${BIN}" 0
  CreateShortcut "$DESKTOP\Slay the Paste (x64).lnk" "$INSTDIR\${BIN}" "" "$INSTDIR\${BIN}" 0
  WriteRegStr HKCU "${REG}" "DisplayName" "${APP}"
  WriteRegStr HKCU "${REG}" "DisplayVersion" "1.1.0"
  WriteRegStr HKCU "${REG}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${REG}" "DisplayIcon" "$INSTDIR\${BIN}"
  WriteRegStr HKCU "${REG}" "UninstallString" '"$INSTDIR\Uninstall.exe"'
  WriteRegStr HKCU "${REG}" "URLInfoAbout" "https://github.com/ysqidong/slay-the-paste"
  WriteRegDWORD HKCU "${REG}" "NoModify" 1
  WriteRegDWORD HKCU "${REG}" "NoRepair" 1
 done:
SectionEnd

Section "Uninstall"
  SetShellVarContext current
  SetRegView 64
  IfFileExists "$INSTDIR\${BIN}" 0 remove
  ClearErrors
  Delete "$INSTDIR\${BIN}"
  IfErrors 0 remove
  MessageBox MB_ICONSTOP|MB_OK "请从托盘退出 Slay the Paste 后再次卸载。" /SD IDOK
  Abort
 remove:
  ReadRegStr $0 HKCU "${REG}" "InstallLocation"
  StrCmp $0 "$INSTDIR" 0 files
  Delete "$SMPROGRAMS\Slay the Paste (x64).lnk"
  Delete "$DESKTOP\Slay the Paste (x64).lnk"
  DeleteRegKey HKCU "${REG}"
 files:
  !include "${FILELIST}"
  Delete "$INSTDIR\Uninstall.exe"
  RMDir "$INSTDIR"
SectionEnd

Function RemoveLegacyComponents
  !include "${UPGRADE}"
FunctionEnd
