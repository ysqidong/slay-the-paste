param(
    [Parameter(Mandatory=$true)][string]$LLVM,
    [Parameter(Mandatory=$true)][string]$NodeInclude,
    [Parameter(Mandatory=$true)][string]$WinLib,
    [Parameter(Mandatory=$true)][string]$Output
)
$ErrorActionPreference='Stop'
$src=Join-Path $PSScriptRoot 'grab.c'
$api=[regex]::Matches((Get-Content -LiteralPath $src -Raw),'\b(napi_\w+)\(') |ForEach-Object {$_.Groups[1].Value}|Sort-Object -Unique
$cc=Join-Path $LLVM 'clang.exe'
$linker=Join-Path $LLVM 'ld.lld.exe'
$dlltool=Join-Path $LLVM 'llvm-dlltool.exe'
foreach($test in @($true,$false)){
    $binary=if($test){'node.exe'}else{'e-search.exe'}
    $target=if($test){'test-grab'}else{'es-fast-grab-v1'}
    $file=Join-Path $Output $target
    $more=@(if($test){'-DGRAB_TEST'})
    @("LIBRARY $binary",'EXPORTS')+$api|Set-Content -LiteralPath "$file.def" -Encoding ascii
    & $dlltool -m i386:x86-64 -d "$file.def" -l "$file.lib"
    if($LASTEXITCODE){throw 'import library'}
    & $cc --target=x86_64-pc-windows-msvc -std=c11 -O3 -ffreestanding -fno-ident -DBUILDING_NODE_EXTENSION -DNAPI_VERSION=8 @more "-I$NodeInclude" -Wall -Wextra -Werror -c $src -o "$file.obj"
    if($LASTEXITCODE){throw 'compilation'}
    & $linker -flavor link /dll /noentry /nodefaultlib /machine:x64 /dynamicbase /nxcompat /highentropyva /opt:ref /opt:icf /Brepro "/out:$file.node" "/implib:$file.exp.lib" "$file.obj" "$file.lib" "$WinLib\kernel32.lib" "$WinLib\user32.lib" "$WinLib\gdi32.lib"
    if($LASTEXITCODE){throw 'link'}
    Get-Item -LiteralPath "$file.node" |Select-Object Name,Length
}
