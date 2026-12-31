$ErrorActionPreference = 'Stop'
Set-Location "$PSScriptRoot/.."
if(Test-Path "$HOME/.pichet-dotnet/dotnet.exe"){ $env:PATH="$HOME/.pichet-dotnet;$env:PATH" }
Push-Location src/web
if(!(Test-Path node_modules) -or $args -contains '-Clean'){npm.cmd ci; if($LASTEXITCODE){throw 'npm ci'}}
npm.cmd run build
if($LASTEXITCODE){throw 'Frontend'}
Pop-Location
dotnet publish src -c Release -r win-x64 --self-contained -o dist/0.5.0/release
if($LASTEXITCODE){throw 'Publication'}
Copy-Item docs/guide.md dist/0.5.0/release/README.md
New-Item -ItemType Directory -Force dist/0.5.0/release/licenses | Out-Null
foreach($font in 'inter','space-grotesk','jetbrains-mono'){Copy-Item "src/web/node_modules/@fontsource-variable/$font/LICENSE" "dist/0.5.0/release/licenses/$font.txt"}
foreach($lib in 'react','react-dom','lucide-react','scheduler'){Get-ChildItem "src/web/node_modules/$lib/LICENSE*" | Copy-Item -Destination "dist/0.5.0/release/licenses/$lib.txt"}
foreach($lib in 'naudio','qrcoder'){Get-ChildItem "$HOME/.nuget/packages/$lib/*/license*" | Select-Object -First 1 | Copy-Item -Destination "dist/0.5.0/release/licenses/$lib.txt"}

Copy-Item "$HOME/.nuget/packages/microsoft.web.webview2/1.0.4402.50/LICENSE.txt" dist/0.5.0/release/licenses/WebView2.txt
Copy-Item "$HOME/.nuget/packages/microsoft.web.webview2/1.0.4402.50/NOTICE.txt" dist/0.5.0/release/licenses/WebView2-NOTICE.txt
