#requires -Version 7.2
param(
 [Parameter(Mandatory)][string]$Build,
 [Parameter(Mandatory)][string]$MakeNSIS,
 [Parameter(Mandatory)][string]$RcEdit,
 [Parameter(Mandatory)][string]$FFmpegNotes
)
$ErrorActionPreference='Stop'
$Build=(Resolve-Path -LiteralPath $Build).Path
$runtime=Join-Path $Build 'win-x64'
$dest=Join-Path $Build 'Slay-the-Paste-1.0.0-win-x64-Setup.exe'
$manifest=Join-Path $Build 'uninstall-files.nsh'
$exe=Join-Path $runtime 'slay the paste.exe'
$kit=Join-Path $runtime 'resources\app\out\main\rec-kit'
if(Test-Path -LiteralPath $dest){throw "Output exists"}
if((Get-FileHash -LiteralPath $RcEdit).Hash -ne '3E7801DB1A5EDBEC91B49A24A094AAD776CB4515488EA5A4CA2289C400EADE2A'){throw 'Expected Electron rcedit-x64 v2.0.0'}
if((Get-FileHash -LiteralPath "$kit\ffmpeg.exe").Hash -ne '108C92B58335AE4C3323F1820E4B0F2C82F83AB23D577B11A9847CB2FC59340B'){throw 'Check version and update the distributor notices before changing FFmpeg'}
Copy-Item -LiteralPath $FFmpegNotes -Destination "$kit\FFmpeg-BUILD.txt" -Force
& $RcEdit $exe --set-icon "$runtime\resources\app\assets\logo\icon.ico" --set-version-string ProductName 'Slay the Paste' --set-version-string FileDescription 'Slay the Paste' --set-version-string CompanyName 'Slay the Paste contributors' --set-file-version '1.0.0' --set-product-version '1.0.0'
if($LASTEXITCODE){throw 'Failed to brand executable'}
$files=Get-ChildItem -LiteralPath $runtime -Recurse -Force | Where-Object {$_.FullName -ne "$runtime\resources\app\node_modules\nwsapi\dist\lint.log"}
if($files | Where-Object {($_.Attributes -band [IO.FileAttributes]::ReparsePoint) -or $_.Name -match '^(config\.json|portable|CaptureHistory|.*\.snap|\.env.*|deepseek-key\.bin|.*\.log|preload_config)$'}){throw 'Unexpected file in build. Start with a fresh build.'}
$lines=foreach($item in $files | Sort-Object {$_.FullName.Length} -Descending){
 $rel=[IO.Path]::GetRelativePath($runtime,$item.FullName).Replace('$','$$')
 if($rel -eq 'slay the paste.exe'){continue}
 if($item.PSIsContainer){'RMDir "$INSTDIR\'+$rel+'"'}else{'Delete "$INSTDIR\'+$rel+'"'}
}
$lines|Set-Content -LiteralPath $manifest -Encoding utf8BOM
& $MakeNSIS /V2 /INPUTCHARSET UTF8 "/DINPUT=$runtime" "/DOUTFILE=$dest" "/DFILELIST=$manifest" "$PSScriptRoot\setup.nsi"
if($LASTEXITCODE -or !(Test-Path -LiteralPath $dest)){throw 'Installer compilation failed'}
Get-FileHash -LiteralPath $dest
