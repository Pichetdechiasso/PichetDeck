param([string]$Kit="$HOME/.pichet-wdk/wdk/c")
$ErrorActionPreference='Stop'
Push-Location "$PSScriptRoot/../driver"
$oldInclude=$env:INCLUDE; $oldLib=$env:LIB
try {
$ver='10.0.26100.0'
if(!(Test-Path "$Kit/Include/$ver/km/portcls.h")){throw 'WDK x64 introuvable. Voir driver/README.md.'}
$pf=[Environment]::GetFolderPath('ProgramFilesX86')
$vs=& "$pf/Microsoft Visual Studio/Installer/vswhere.exe" -latest -products '*' -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath
$tool=(Get-ChildItem "$vs/VC/Tools/MSVC" -Directory | Sort-Object Name -Descending | Select-Object -First 1).FullName
$sdk="$pf/Windows Kits/10"
$bin="$tool/bin/Hostx64/x64"
$inc="$Kit/Include/$ver"
$env:INCLUDE="$tool/include;$sdk/Include/$ver/ucrt;$sdk/Include/$ver/um;$sdk/Include/$ver/shared"
$env:LIB="$tool/lib/x64;$sdk/Lib/$ver/ucrt/x64;$sdk/Lib/$ver/um/x64"
New-Item -ItemType Directory -Force out/pkg | Out-Null
& "$bin/cl.exe" /nologo /EHsc /O2 /std:c++17 queue_test.cpp /Foout/queue_test.obj /Feout/queue_test.exe
if($LASTEXITCODE){throw 'Test compilation'}
& ./out/queue_test.exe
if($LASTEXITCODE){throw 'PCM queue'}
& "$bin/cl.exe" /nologo /EHsc /O2 /MT /std:c++17 Install.cpp /Foout/Install.obj /Feout/PichetDevice.exe /link /subsystem:windows user32.lib
if($LASTEXITCODE){throw 'Installer helper'}
$src=Get-ChildItem Main,Filters,Utilities -Filter *.cpp
$objects=$src | ForEach-Object {"out/$($_.BaseName).obj"}
& "$bin/cl.exe" /nologo /c /kernel /O2 /W3 /Zl /Zp8 /GR- /GS /guard:cf /std:c++17 /Foout/ /IInc /IMain /IFilters /IUtilities "/I$inc/km" "/I$inc/km/crt" "/I$inc/shared" "/I$Kit/Include/wdf/kmdf/1.31" /D_AMD64_ /DAMD64 /D_WIN64 /D_WIN32 /DUNICODE /D_UNICODE /D_NEW_DELETE_OPERATORS_ /DPC_IMPLEMENTATION /DNTDDI_VERSION=0x0A00000B /D_WIN32_WINNT=0x0A00 /DWINVER=0x0A00 /DPOOL_NX_OPTIN=1 /DKMDF_VERSION_MAJOR=1 /DKMDF_VERSION_MINOR=31 /DNDEBUG /DDEBUG_LEVEL=DEBUGLVL_TERSE $src.FullName
if($LASTEXITCODE){throw 'Driver compilation'}
& "$bin/link.exe" /nologo /driver /kernel /subsystem:native /machine:x64 /nodefaultlib /dynamicbase /nxcompat /guard:cf /integritycheck /entry:FxDriverEntry /out:out/pkg/PichetAudio.sys /debug:full /pdbaltpath:PichetAudio.pdb /pdb:out/PichetAudio.pdb /opt:ref /opt:icf "/libpath:$Kit/Lib/$ver/km/x64" "/libpath:$Kit/Lib/wdf/kmdf/x64/1.31" $objects ntoskrnl.lib hal.lib wmilib.lib portcls.lib stdunk.lib libcntpr.lib bufferoverflowfastfailk.lib wdfldr.lib wdfdriverentry.lib ksguid.lib
if($LASTEXITCODE){throw 'Driver link'}
Copy-Item PichetAudio.inf out/pkg/
& "$Kit/tools/$ver/x64/infverif.exe" /w out/pkg/PichetAudio.inf
if($LASTEXITCODE){throw 'InfVerif'}
& "$Kit/bin/$ver/x86/Inf2Cat.exe" /driver:out/pkg /os:10_CO_X64 /uselocaltime
if($LASTEXITCODE){throw 'Inf2Cat'}

} finally { $env:INCLUDE=$oldInclude; $env:LIB=$oldLib; Pop-Location }
