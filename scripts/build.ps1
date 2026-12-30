$ErrorActionPreference = 'Stop'
Set-Location "$PSScriptRoot/.."
if(Test-Path "$HOME/.pichet-dotnet/dotnet.exe"){ $env:PATH="$HOME/.pichet-dotnet;$env:PATH" }
Push-Location src/web
if(!(Test-Path node_modules) -or $args -contains '-Clean'){npm.cmd ci; if($LASTEXITCODE){throw 'npm ci'}}
npm.cmd run build
if($LASTEXITCODE){throw 'Frontend'}
Pop-Location
dotnet publish src -c Release -r win-x64 --self-contained -o release
if($LASTEXITCODE){throw 'Publication'}
$driver='assets/VBCABLE_Driver_Pack46.zip'
if(!(Test-Path $driver)){New-Item -ItemType Directory -Force assets | Out-Null; Invoke-WebRequest 'https://download.vb-audio.com/Download_CABLE/VBCABLE_Driver_Pack46.zip' -OutFile $driver}
if((Get-FileHash $driver).Hash -ne 'BC44E8974191A5A2427D6C979E2DAB08DBB09925F3F435DFA2F0BA3E45B6EB90'){throw 'VB-CABLE archive invalide'}
Copy-Item $driver release
Copy-Item docs/guide.md release/README.md
New-Item -ItemType Directory -Force release/licenses | Out-Null
foreach($font in 'inter','space-grotesk','jetbrains-mono'){Copy-Item "src/web/node_modules/@fontsource-variable/$font/LICENSE" "release/licenses/$font.txt"}
foreach($lib in 'react','react-dom','lucide-react','scheduler'){Get-ChildItem "src/web/node_modules/$lib/LICENSE*" | Copy-Item -Destination "release/licenses/$lib.txt"}
foreach($lib in 'naudio','qrcoder'){Get-ChildItem "$HOME/.nuget/packages/$lib/*/license*" | Select-Object -First 1 | Copy-Item -Destination "release/licenses/$lib.txt"}
