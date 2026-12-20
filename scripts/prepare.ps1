$ErrorActionPreference='Stop'
Set-Location "$PSScriptRoot/.."
New-Item -ItemType Directory -Force work | Out-Null
$packages=@{
 'build-tools_r35_windows'='5753C679A1B90BCF6FBC9945A2CE39DFB9E74F1DF0831A1E1866AE5B594326F0'
 'platform-35_r02'='0988CACAD01B38A18A47BAC14A0695F246BC76C1B06C0EEB8EB0DC825AB0C8E0'
}
foreach($name in $packages.Keys){
 $zip="work/$name.zip"
 if(!(Test-Path $zip)){
  curl.exe -fsSL --retry 2 "https://dl.google.com/android/repository/$name.zip" -o $zip
  if($LASTEXITCODE){throw "Download failed for $name"}
 }
 if((Get-FileHash $zip).Hash -ne $packages[$name]){throw "Checksum failed for $name"}
 Expand-Archive $zip "work/$name" -Force
}
Copy-Item scripts/package*.json work/
npm ci --prefix work --ignore-scripts --no-audit
if($LASTEXITCODE){throw 'npm ci failed'}
