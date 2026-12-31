param([switch]$SkipDownloadCheck)
$ErrorActionPreference='Stop'
Set-Location "$PSScriptRoot/.."
$version=([xml](Get-Content src/PichetDeck.csproj -Raw)).Project.PropertyGroup.Version
$setup="dist\$version\PichetDeck-$version-Setup.exe"
$sha=(Get-FileHash $setup).Hash
$dest="dist\Personnel-$version"
New-Item $dest -ItemType Directory -Force | Out-Null
$template=Get-Content installer/personal/Standalone.cs -Raw -Encoding UTF8
$template.Replace('APP_DIGEST',$sha).Replace('APP_VERSION',$version) | Set-Content dist/PersonalBuild.cs -Encoding UTF8
& "$env:windir/Microsoft.NET/Framework64/v4.0.30319/csc.exe" /nologo /target:winexe /platform:x64 /win32icon:src\desktop\PichetDeck.ico "/out:$dest\Installer.exe" "/resource:$setup,setup" /r:System.Drawing.dll /r:System.Management.dll /r:System.IO.Compression.FileSystem.dll dist\PersonalBuild.cs installer\personal\Options.cs
if($LASTEXITCODE){throw 'Compilation du lanceur'}
& ./scripts/sign.ps1 "$dest/Installer.exe"
if (!$SkipDownloadCheck) {
  $p=Start-Process -FilePath "$dest\Installer.exe" -WorkingDirectory (Resolve-Path $dest) -WindowStyle Hidden -ArgumentList /check-download -Wait -PassThru
  if($p.ExitCode){throw 'Validation des paquets'}
}
Get-Item "$dest\Installer.exe"
