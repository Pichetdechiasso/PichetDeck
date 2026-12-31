param([switch]$SkipBuild,[string]$AudioPackage)
$ErrorActionPreference='Stop'
Set-Location "$PSScriptRoot/.."
if(Test-Path "$HOME/.pichet-dotnet/dotnet.exe"){ $env:DOTNET_ROOT="$HOME/.pichet-dotnet"; $env:PATH="$env:DOTNET_ROOT;$env:PATH" }
$extra=@()
if ($AudioPackage) {
    $pkg=(Resolve-Path -LiteralPath $AudioPackage).Path
    $sign=[Environment]::GetFolderPath('ProgramFilesX86') + '/Windows Kits/10/bin/10.0.26100.0/x64/signtool.exe'
    $cat="$pkg/PichetAudio.cat"
    foreach($file in 'PichetAudio.inf','PichetAudio.sys'){
        & $sign verify /kp /c $cat "$pkg/$file"
        if($LASTEXITCODE){throw "Signature noyau invalide pour $file"}
    }
    if ((Get-FileHash "$pkg/PichetAudio.inf").Hash -ne (Get-FileHash driver/PichetAudio.inf).Hash){throw 'INF inattendu'}
    $util="$HOME/.wix/extensions/WixToolset.Util.wixext/5.0.2/wixext5/WixToolset.Util.wixext.dll"
    if(!(Test-Path $util)){& "$HOME/.pichet-wix/wix.exe" extension add -g WixToolset.Util.wixext/5.0.2}
    $extra=@('-ext',$util,'-d',"AudioPackage=$pkg")
}
if(!$SkipBuild){ & ./scripts/build.ps1 }
$version=([xml](Get-Content src/PichetDeck.csproj -Raw)).Project.PropertyGroup.Version
$out="dist/$version"
$payload=(Resolve-Path "$out/release").Path
$actual=(Get-Item "$payload/PichetDeck.exe").VersionInfo.ProductVersion.Split('+')[0]
if($actual -ne $version){throw "Version du binaire inattendue : $actual"}
$tool="$HOME/.pichet-wix/wix.exe"
if(!(Test-Path $tool)){dotnet tool install wix --version 5.0.2 --tool-path "$HOME/.pichet-wix"}
$bal="$HOME/.wix/extensions/WixToolset.Bal.wixext/5.0.2/wixext5/WixToolset.BootstrapperApplications.wixext.dll"
if(!(Test-Path $bal)){& $tool extension add -g WixToolset.Bal.wixext/5.0.2}
$msi="$out/PichetDeck.msi"
& ./scripts/sign.ps1 "$payload/PichetDeck.exe"
& $tool build installer/Product.wxs -arch x64 -d "Version=$version" -d "Payload=$payload" -o $msi
if($LASTEXITCODE){throw 'MSI'}
& ./scripts/sign.ps1 $msi
& $tool build installer/Setup.wxs @extra -arch x64 -ext $bal -d "Version=$version" -d "Msi=$msi" -o "$out/PichetDeck-$version-Setup.exe"
if($LASTEXITCODE){throw 'EXE'}

& ./scripts/sign.ps1 "$out/PichetDeck-$version-Setup.exe"
