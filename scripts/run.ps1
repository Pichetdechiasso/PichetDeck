Set-Location "$PSScriptRoot/.."
if(!(Test-Path dist/0.6.9/release/PichetDeck.exe)){& ./scripts/build.ps1}
& ./dist/0.6.9/release/PichetDeck.exe
