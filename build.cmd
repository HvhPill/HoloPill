@echo off
setlocal
for /f "usebackq tokens=*" %%i in (`"%ProgramFiles(x86)%\Microsoft Visual Studio\Installer\vswhere.exe" -latest -products * -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath`) do set "HOLOPILL_VS=%%i"
if not defined HOLOPILL_VS exit /b 1
call "%HOLOPILL_VS%\VC\Auxiliary\Build\vcvars64.bat"
if errorlevel 1 exit /b 1
cd /d "%~dp0"
rc /nologo /i . /fo app.res app.rc
if errorlevel 1 exit /b 1
cl /nologo /std:c++17 /EHsc /utf-8 /O2 /MT /D_CRT_SECURE_NO_WARNINGS main.cpp holo_bridge.cpp app.res /Fe:HoloPill.exe /link /SUBSYSTEM:WINDOWS ole32.lib oleaut32.lib wbemuuid.lib shell32.lib user32.lib advapi32.lib dwmapi.lib uuid.lib
exit /b %errorlevel%
