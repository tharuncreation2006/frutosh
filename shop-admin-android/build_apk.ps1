$ErrorActionPreference = "Stop"

$sdk = "$env:LOCALAPPDATA\Android\Sdk"
$androidJar = "$sdk\platforms\android-35\android.jar"
$buildTools = "$sdk\build-tools\35.0.0"
$jdkHome = "C:\Program Files\Eclipse Adoptium\jdk-25.0.4.7-hotspot"
$jdkBin = "$jdkHome\bin"
$env:JAVA_HOME = $jdkHome
$env:PATH = "$jdkBin;$env:PATH"
$javac = "$jdkBin\javac.exe"
$keytool = "$jdkBin\keytool.exe"

$proj = $PSScriptRoot
$build = "$proj\build"
$outApk = "C:\Users\tharun\OneDrive\Desktop\CAFE\Frutosh-Admin.apk"

if (Test-Path $build) { Remove-Item -Recurse -Force $build }
New-Item -ItemType Directory -Force -Path "$build\gen", "$build\classes", "$build\dex" | Out-Null

# 1. Compile Android resources
& "$buildTools\aapt2.exe" compile --dir "$proj\app\src\main\res" -o "$build\res.zip"
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

# 2. Link resources & manifest
& "$buildTools\aapt2.exe" link -o "$build\unaligned.apk" -I $androidJar --manifest "$proj\app\src\main\AndroidManifest.xml" --java "$build\gen" "$build\res.zip"
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

# 3. Compile Java sources
$javaFiles = @(Get-ChildItem -Recurse "$proj\app\src\main\java", "$build\gen" -Filter "*.java" | ForEach-Object { $_.FullName })
& $javac --release 11 -cp $androidJar -d "$build\classes" $javaFiles
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

# 4. Dex classes
$classFiles = @(Get-ChildItem -Recurse "$build\classes" -Filter "*.class" | ForEach-Object { $_.FullName })
& "$buildTools\d8.bat" --min-api 24 --lib $androidJar --output "$build\dex" $classFiles
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

# 5. Add classes.dex into APK
$python = "C:\Users\tharun\OneDrive\Desktop\CAFE\frutosh-cafe\backend\.venv\Scripts\python.exe"
& $python -c "import zipfile; z = zipfile.ZipFile(r'$build\unaligned.apk', 'a'); z.write(r'$build\dex\classes.dex', 'classes.dex'); z.close()"
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

# 6. Align APK
& "$buildTools\zipalign.exe" -f -p 4 "$build\unaligned.apk" "$build\aligned.apk"
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

# 7. Sign APK (create release-compatible keystore in project if missing)
$keystore = "$proj\frutosh-admin.jks"
if (-not (Test-Path $keystore)) {
    & $keytool -genkeypair -v -keystore $keystore -storepass frutosh1226 -keypass frutosh1226 -alias frutoshadmin -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Frutosh Cafe, O=Frutosh Cafe, L=Chennai, ST=TN, C=IN"
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
}

& "$buildTools\apksigner.bat" sign --ks $keystore --ks-pass pass:frutosh1226 --key-pass pass:frutosh1226 --ks-key-alias frutoshadmin --out $outApk "$build\aligned.apk"
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

# 8. Verify APK signature
& "$buildTools\apksigner.bat" verify --verbose $outApk
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "APK ready at: $outApk"
