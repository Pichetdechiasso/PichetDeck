param([Parameter(Mandatory)][string]$File)
$ErrorActionPreference='Stop'
if(!$env:PICHET_SIGN_THUMBPRINT){return}
$sign=[Environment]::GetFolderPath('ProgramFilesX86') + '/Windows Kits/10/bin/10.0.26100.0/x64/signtool.exe'
& $sign sign /sha1 $env:PICHET_SIGN_THUMBPRINT /fd SHA256 /tr http://timestamp.digicert.com /td SHA256 $File
if($LASTEXITCODE){throw 'Signature Authenticode impossible'}
& $sign verify /pa $File
if($LASTEXITCODE){throw 'Échec de vérification Authenticode'}
