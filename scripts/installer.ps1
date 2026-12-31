param([switch]$SkipBuild)
$ErrorActionPreference='Stop'
Set-Location "$PSScriptRoot/.."
if(Test-Path "$HOME/.pichet-dotnet/dotnet.exe"){ $env:DOTNET_ROOT="$HOME/.pichet-dotnet"; $env:PATH="$env:DOTNET_ROOT;$env:PATH" }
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
& $tool build installer/Product.wxs -arch x64 -d "Version=$version" -d "Payload=$payload" -o $msi
if($LASTEXITCODE){throw 'MSI'}
& $tool build installer/Setup.wxs -arch x64 -ext $bal -d "Version=$version" -d "Msi=$msi" -o "$out/PichetDeck-$version-Setup.exe"
if($LASTEXITCODE){throw 'EXE'}
