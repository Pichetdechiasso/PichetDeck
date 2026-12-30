Set-Location "$PSScriptRoot/.."
if(!(Test-Path release/PichetDeck.exe)){& ./scripts/build.ps1}
& ./release/PichetDeck.exe
