$ErrorActionPreference='Stop'
Set-Location "$PSScriptRoot/.."
if(Test-Path "$HOME/.pichet-dotnet/dotnet.exe"){ $env:DOTNET_ROOT="$HOME/.pichet-dotnet" }
$version=([xml](Get-Content src/PichetDeck.csproj -Raw)).Project.PropertyGroup.Version
$out="dist/$version"
$setup="$out/PichetDeck-$version-Setup.exe"
if ((Get-Item $setup).VersionInfo.FileVersion -ne $version){ throw 'Version EXE' }
$check=Join-Path $out ("check-"+[guid]::NewGuid().ToString("N"))
& "$HOME/.pichet-wix/wix.exe" burn extract $setup -oba "$check/ba" -o "$check/body"
if ($LASTEXITCODE){throw 'Extraction'}
$msi=(Get-ChildItem "$check/body" -Recurse -Filter PichetDeck.msi).FullName
if ((Get-FileHash $msi).Hash -ne (Get-FileHash "$out/PichetDeck.msi").Hash){throw 'MSI'}
$installer=New-Object -ComObject WindowsInstaller.Installer
$db=$installer.OpenDatabase($msi,0)
$view=$db.OpenView("SELECT * FROM File")
$view.Execute()
$files=while($row=$view.Fetch()){($row.StringData(3) -split '\|')[-1]}
$published=Get-ChildItem "$out/release" -File -Recurse
if (Compare-Object $files $published.Name){throw 'Payload'}
if ($files -match '\.sys$|^deck\.json'){throw 'Unexpected driver or profile'}
foreach($required in 'PichetDeck.exe','WebView2Loader.dll','index.html'){
  if($files -notcontains $required){throw $required}
}
$view=$db.OpenView("SELECT * FROM Shortcut")
$view.Execute()
$row=$view.Fetch()
if($row.StringData(2) -ne 'ProgramMenuFolder' -or $row.StringData(5) -ne '[INSTALLFOLDER]PichetDeck.exe'){throw 'Shortcut'}
"PASS $version, $($files.Count) files, Start menu, embedded MSI"
Get-FileHash $setup | Select-Object -ExpandProperty Hash
