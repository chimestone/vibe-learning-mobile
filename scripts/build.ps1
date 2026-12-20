param([switch]$Mock,[switch]$Probe,[switch]$RestoreTest)
$ErrorActionPreference='Stop'
Set-Location "$PSScriptRoot/.."
$bt='work/build-tools_r35_windows/android-15'
$api='work/platform-35_r02/android-35/android.jar'
function Invoke-BuildTool($tool) {
  & $tool @args
  if ($LASTEXITCODE) { throw "$tool failed ($LASTEXITCODE)" }
}
New-Item -ItemType Directory -Force build,deliverables,build/assets/katex/fonts | Out-Null
Copy-Item src/assets/* build/assets/ -Recurse -Force
Copy-Item work/node_modules/katex/dist/katex.min.*,work/node_modules/katex/LICENSE build/assets/katex/
Copy-Item work/node_modules/katex/dist/fonts/*.woff2 build/assets/katex/fonts/
$classes="build/c-$([guid]::NewGuid())"
New-Item -ItemType Directory $classes | Out-Null
$sources=@('src/java/Main.java','src/java/Vault.java')
if($Probe){$sources+=@('tests/ProbeMain.java','tests/VaultTest.java')}
Invoke-BuildTool javac -encoding UTF-8 -source 8 -target 8 -bootclasspath "$api;$bt/core-lambda-stubs.jar" -d $classes @sources
Invoke-BuildTool jar cf build/app.jar -C $classes .
Invoke-BuildTool "$bt/d8.bat" --min-api 26 --lib $api --output build build/app.jar
$res='src/res'
$manifest='src/AndroidManifest.xml'
if($RestoreTest){
 if($Mock -or $Probe){throw 'RestoreTest needs a separate build'}
 $manifest='build/restore-test.xml'
 (Get-Content src/AndroidManifest.xml -Raw).Replace('package="app.vibelearning.mobile"','package="app.vibelearning.restoretest"').Replace('android:name=".Main"','android:name="app.vibelearning.mobile.Main"').Replace('android:label="Vibe Learning"','android:label="Restore Test"') | Set-Content $manifest
}
if($Probe){
 if($Mock){throw 'Choose either -Mock or -Probe'}
 $manifest='build/probe.xml'
 (Get-Content src/AndroidManifest.xml -Raw).Replace('package="app.vibelearning.mobile"','package="app.vibelearning.probe"').Replace('android:name=".Main"','android:name="app.vibelearning.mobile.ProbeMain"') | Set-Content $manifest
 (Get-Content src/assets/index.html -Raw).Replace('</body>', '<script src="probe.js"></script></body>') | Set-Content build/assets/index.html
 Copy-Item tests/probe.js build/assets/
}
if ($Mock) {
 $res='build/mock/res'
 $manifest='build/mock/AndroidManifest.xml'
 New-Item -Force -ItemType Directory "$res/raw","$res/xml" | Out-Null
 Copy-Item src/res/drawable $res -Recurse -Force
 Copy-Item work/mock.pem "$res/raw/mock.pem"
 '<network-security-config><domain-config><domain>localhost</domain><trust-anchors><certificates src="@raw/mock"/></trust-anchors></domain-config></network-security-config>' | Set-Content "$res/xml/security.xml"
 (Get-Content src/AndroidManifest.xml -Raw).Replace('package="app.vibelearning.mobile"','package="app.vibelearning.mock"').Replace('android:name=".Main"','android:name="app.vibelearning.mobile.Main"').Replace('<application ','<application android:networkSecurityConfig="@xml/security" ') | Set-Content $manifest
}
Invoke-BuildTool "$bt/aapt2.exe" compile --dir $res -o build/res.zip
Invoke-BuildTool "$bt/aapt2.exe" link -I $api --manifest $manifest -o build/app.apk build/res.zip
try{
 Invoke-BuildTool jar uf build/app.apk -C build classes.dex -C build assets
} finally {
 if($Probe){
  Remove-Item -LiteralPath build/assets/probe.js
  Copy-Item src/assets/index.html build/assets/
 }
}
$entries=jar tf build/app.apk
if ($entries -notcontains 'assets/katex/katex.min.js' -or $entries -notcontains 'assets/katex/fonts/KaTeX_Main-Regular.woff2' -or ($entries -match '\\')) {
 throw "Invalid asset paths"
}
if (!$Probe -and (Select-String -Path build/assets/index.html -SimpleMatch "probe.js" -Quiet)){throw "Probe index in non-test package"}
if (!$Probe -and $entries -contains 'assets/probe.js'){throw 'Unexpected probe script'}
if (!$Mock -and ($entries -match 'mock|security.xml|\.pem|\.key|\.jks|\.env')) { throw "Unexpected test resources" }
Invoke-BuildTool "$bt/zipalign.exe" -f 4 build/app.apk build/aligned.apk
if (!(Test-Path .env)) {
  "VL_PASS=$([guid]::NewGuid().ToString('N'))" | Set-Content .env
}
$env:VL_PASS=((Get-Content .env | Select-String '^VL_PASS=').Line -split '=',2)[1]
try {
 if (!(Test-Path work/test.jks)) {
  Invoke-BuildTool keytool -genkeypair -alias local -keystore work/test.jks '-storepass:env' VL_PASS -keyalg RSA -keysize 3072 -validity 3650 -dname CN=LocalTest
 }
 $apk=if($RestoreTest){'work/restore-test.apk'}elseif($Probe){'work/probe.apk'}elseif($Mock){'work/mock.apk'}else{'deliverables/vibe-learning-mobile.apk'}
 Invoke-BuildTool "$bt/apksigner.bat" sign --ks work/test.jks --ks-pass env:VL_PASS --out $apk build/aligned.apk
 Invoke-BuildTool "$bt/apksigner.bat" verify --verbose $apk
 Invoke-BuildTool "$bt/aapt.exe" dump badging $apk | Select-Object -First 7
 Get-FileHash $apk | Format-List
} finally { Remove-Item Env:VL_PASS }
