Set-Location "$PSScriptRoot/.."
if(!(Test-Path dist/0.6.8/release/PichetDeck.exe)){& ./scripts/build.ps1}
& ./dist/0.6.8/release/PichetDeck.exe
