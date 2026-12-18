#requires -Version 7.2
param(
 [Parameter(Mandatory)][string]$Zip,
 [Parameter(Mandatory)][string]$LLVM,
 [Parameter(Mandatory)][string]$NodeInclude,
 [Parameter(Mandatory)][string]$WinLib,
 [Parameter(Mandatory)][string]$FFmpeg,
 [string]$OutDir=(Join-Path $PSScriptRoot 'build')
)
$ErrorActionPreference='Stop'
if(!$IsWindows -or ![Environment]::Is64BitProcess){throw 'Use 64-bit PowerShell on Windows.'}
$Zip=(Resolve-Path -LiteralPath $Zip).Path
$FFmpeg=(Resolve-Path -LiteralPath $FFmpeg).Path
$OutDir=$ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($OutDir)
if(Test-Path -LiteralPath $OutDir){throw 'Choose a fresh -OutDir.'}
if((Get-FileHash -LiteralPath $Zip -Algorithm SHA256).Hash -ne '9d5d16d90cfa54009bed019a4b6d1cf4792989eedb1f82e8525764a7bdb20ec5'){throw 'Expected the official eSearch-15.8.0-win32-x64.zip'}
$csc="$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
foreach($file in $csc,"$NodeInclude\node_api.h","$LLVM\clang.exe","$LLVM\ld.lld.exe","$LLVM\llvm-readobj.exe","$LLVM\llvm-dlltool.exe","$WinLib\libkernel32.a","$WinLib\libgdi32.a","$WinLib\libuser32.a"){
 if(!(Test-Path -LiteralPath $file -PathType Leaf)){throw "Missing $file"}
}
$node=(Get-Command node.exe -ErrorAction Stop).Source
$local=Join-Path $PSScriptRoot 'local'
$work=Join-Path $OutDir 'staging'
$runtime=Join-Path $OutDir 'win-x64'
$res=Join-Path $runtime 'resources\app'
$kit=Join-Path $work 'rec-kit'
New-Item -ItemType Directory -Path $kit|Out-Null
Expand-Archive -LiteralPath $Zip -DestinationPath $runtime
Rename-Item -LiteralPath "$runtime\e-search.exe" -NewName 'slay the paste.exe'
& "$local\brand\relink.ps1" $LLVM $NodeInclude $WinLib $work $res
& "$local\bars\build-shift.ps1" $LLVM $NodeInclude $WinLib "$work\local-shift"
& $csc /nologo /target:exe /platform:x64 /optimize+ /reference:Accessibility.dll "/out:$work\bounds.exe" "$local\bars\Bounds.cs"
if($LASTEXITCODE){throw 'Bounds compilation failed'}
& $csc /nologo /target:exe /platform:x64 /optimize+ /unsafe "/out:$kit\capture-host.exe" "$local\recording\CaptureHost.cs"
if($LASTEXITCODE){throw 'Capture host compilation failed'}
Copy-Item -LiteralPath $FFmpeg -Destination "$kit\ffmpeg.exe"
Copy-Item -LiteralPath "$PSScriptRoot\LICENSE" -Destination "$kit\FFmpeg-LICENSE.txt"
Copy-Item -LiteralPath "$PSScriptRoot\NOTICE.md" -Destination "$runtime\NOTICE.md"
& $node "$PSScriptRoot\scripts\assemble.cjs" $res $work
if($LASTEXITCODE){throw 'Failed to assemble application'}
Write-Output "Built $runtime\slay the paste.exe"
