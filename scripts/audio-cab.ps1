param([string]$Thumbprint)
$ErrorActionPreference='Stop'
Push-Location "$PSScriptRoot/../driver/out"
try {
@'
.Set CabinetNameTemplate=PichetAudio.cab
.Set DiskDirectoryTemplate=.
.Set MaxDiskSize=0
.Set Cabinet=on
.Set Compress=on
.Set DestinationDir=PichetAudio
pkg\PichetAudio.inf
pkg\PichetAudio.sys
PichetAudio.pdb
'@ | Set-Content submission.ddf -Encoding ascii
makecab.exe /F submission.ddf
if($LASTEXITCODE){throw 'CAB'}
if($Thumbprint){
    $sign="${env:ProgramFiles(x86)}/Windows Kits/10/bin/10.0.26100.0/x64/signtool.exe"
    & $sign sign /sha1 $Thumbprint /fd SHA256 /tr http://timestamp.digicert.com /td SHA256 PichetAudio.cab
    if($LASTEXITCODE){throw 'CAB signing'}
    & $sign verify /pa PichetAudio.cab
    if($LASTEXITCODE){throw 'CAB verification'}
} else { Write-Warning 'CAB non signé' }
} finally { Pop-Location }
