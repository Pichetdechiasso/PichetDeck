Set-Location "$PSScriptRoot/.."
if(!(Test-Path dist/release/PichetDeck.exe)){& ./scripts/build.ps1}
& ./dist/release/PichetDeck.exe
