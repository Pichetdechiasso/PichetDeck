# PowerShell 7. No certificate or trust store changes.
using namespace System.Security.Cryptography
using namespace System.Security.Cryptography.X509Certificates
$ErrorActionPreference='Stop'
Set-Location "$PSScriptRoot/.."
$version=([xml](Get-Content src/PichetDeck.csproj -Raw)).Project.PropertyGroup.Version
$ip=[Net.NetworkInformation.NetworkInterface]::GetAllNetworkInterfaces() |
 Where-Object OperationalStatus -eq Up | ForEach-Object {$_.GetIPProperties().UnicastAddresses.Address} |
 Where-Object { $_.AddressFamily -eq 'InterNetwork' -and $_.ToString() -match '^(10\.|192\.168\.|172\.(1[6-9]|2[0-9]|3[01])\.)' } | Select-Object -First 1
if(!$ip){throw 'IPv4 locale requise'}
$dir=[IO.Directory]::CreateTempSubdirectory('pichet-tls-')
$key=[RSA]::Create(2048)
$process=$null
try {
 $request=[CertificateRequest]::new('CN=Pichet Test',$key,[HashAlgorithmName]::SHA256,[RSASignaturePadding]::Pkcs1)
 $san=[SubjectAlternativeNameBuilder]::new()
 $san.AddIpAddress($ip)
 $request.CertificateExtensions.Add($san.Build())
 $cert=$request.CreateSelfSigned([DateTimeOffset]::Now.AddMinutes(-1),[DateTimeOffset]::Now.AddMinutes(15))
 $start=[Diagnostics.ProcessStartInfo]::new((Resolve-Path "dist/$version/release/PichetDeck.exe").Path,'--headless')
 $start.UseShellExecute=$false
 $start.CreateNoWindow=$true
 $start.Environment['Logging__LogLevel__Default']='Warning'
 $start.Environment['PICHET_PORT']='18756'
 $start.Environment['PICHET_IP']=$ip.ToString()
 $start.Environment['PICHET_DATA']=$dir.FullName
 $pass=[guid]::NewGuid().ToString()
 $start.Environment['PICHET_PASSWORD']=$pass
 $pfx=Join-Path $dir.FullName 'test.pfx'
 $start.Environment['PICHET_PFX']=$pfx
 [IO.File]::WriteAllBytes($pfx,$cert.Export([X509ContentType]::Pfx,$pass))
 $process=[Diagnostics.Process]::Start($start)
 for($i=0;$i -lt 30;$i++){
  if($process.HasExited){throw 'Server stopped'}
  try{$info=Invoke-RestMethod http://127.0.0.1:18756/admin/info -NoProxy;break}catch{Start-Sleep -Milliseconds 250}
 }
 if(!$info.tls -or $info.urls[0] -ne "https://$($ip):18756"){throw 'HTTPS not advertised'}
 $pem=Join-Path $dir.FullName 'leaf.pem'
 [IO.File]::WriteAllText($pem,$cert.ExportCertificatePem())
 node -e "const https=require('https'),ca=require('fs').readFileSync(process.argv[2]); for (const [path,code] of [['/',200],['/admin/info',403]]) https.get(process.argv[1]+path,{ca},r=>{if(!r.socket.authorized||r.statusCode!==code)throw Error(path);r.resume()});" $info.urls[0] $pem
 if($LASTEXITCODE){throw 'HTTPS check'}
 'PASS TLS, IP SAN and LAN admin denial'
} finally {
 if($process -and !$process.HasExited){$process.Kill();$process.WaitForExit()}
 $key.Dispose()
 if($cert){$cert.Dispose()}
 if($dir.Parent.FullName -eq [IO.Path]::GetFullPath([IO.Path]::GetTempPath()).TrimEnd('\') -and $dir.Name.StartsWith('pichet-tls-')){Remove-Item -LiteralPath $dir.FullName -Recurse -Force}
}
