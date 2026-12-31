$ErrorActionPreference = 'Stop'
Set-Location "$PSScriptRoot/.."
if(Test-Path "$HOME/.pichet-dotnet/dotnet.exe"){ $env:PATH="$HOME/.pichet-dotnet;$env:PATH" }
Push-Location src/web
if(!(Test-Path node_modules) -or $args -contains '-Clean'){npm.cmd ci; if($LASTEXITCODE){throw 'npm ci'}}
npm.cmd run build
if($LASTEXITCODE){throw 'Frontend'}
Pop-Location
$version=([xml](Get-Content src/PichetDeck.csproj -Raw)).Project.PropertyGroup.Version
$publish="dist/$version/release"
dotnet publish src -c Release -r win-x64 --self-contained -o $publish
if($LASTEXITCODE){throw 'Publication'}
# Vite changes the generated asset names on each build. Only retire stale generated bundles.
$assets=Join-Path $publish 'wwwroot/assets'
Get-ChildItem -LiteralPath $assets -File | Where-Object { $_.Name -match '^index-[a-zA-Z0-9_-]+\.(js|css)$' -and !(Test-Path -LiteralPath (Join-Path 'src/wwwroot/assets' $_.Name)) } | ForEach-Object {Remove-Item -LiteralPath $_.FullName}
Copy-Item docs/guide.md $publish/README.md
New-Item -ItemType Directory -Force $publish/licenses | Out-Null
foreach($font in 'inter','space-grotesk','jetbrains-mono'){Copy-Item "src/web/node_modules/@fontsource-variable/$font/LICENSE" "$publish/licenses/$font.txt"}
foreach($lib in 'react','react-dom','lucide-react','scheduler'){Get-ChildItem "src/web/node_modules/$lib/LICENSE*" | Copy-Item -Destination "$publish/licenses/$lib.txt"}
foreach($lib in 'naudio','qrcoder'){Get-ChildItem "$HOME/.nuget/packages/$lib/*/license*" | Select-Object -First 1 | Copy-Item -Destination "$publish/licenses/$lib.txt"}

Copy-Item "$HOME/.nuget/packages/microsoft.web.webview2/1.0.4402.50/LICENSE.txt" $publish/licenses/WebView2.txt
Copy-Item "$HOME/.nuget/packages/microsoft.web.webview2/1.0.4402.50/NOTICE.txt" $publish/licenses/WebView2-NOTICE.txt
