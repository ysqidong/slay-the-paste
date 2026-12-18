param([string]$LLVM,[string]$NodeInclude,[string]$WinLib,[string]$Output)
$ErrorActionPreference="Stop"
$source=Join-Path $PSScriptRoot "scroll.c"
$prefix=Join-Path $Output 'snap-scroll'
$symbols=[regex]::Matches((Get-Content -LiteralPath $source -Raw),'\b(napi_\w+)\(')|ForEach-Object {$_.Groups[1].Value}|Sort-Object -Unique
@("LIBRARY e-search.exe","EXPORTS")+$symbols|Set-Content -LiteralPath "$prefix.def" -Encoding ascii
& "$LLVM\llvm-dlltool.exe" -m i386:x86-64 -d "$prefix.def" -l "$prefix.lib"
if($LASTEXITCODE){throw 'import library'}
& "$LLVM\clang.exe" --target=x86_64-pc-windows-msvc -std=c11 -O2 -ffreestanding -fno-ident -DBUILDING_NODE_EXTENSION -DNAPI_VERSION=8 "-I$NodeInclude" -Wall -Wextra -Werror -c $source -o "$prefix.obj"
if($LASTEXITCODE){throw 'compile failed'}
& "$LLVM\ld.lld.exe" -flavor link /dll /noentry /nodefaultlib /machine:x64 /dynamicbase /nxcompat /highentropyva /opt:ref /opt:icf /Brepro "/out:$prefix.node" "/implib:$prefix.exp.lib" "$prefix.obj" "$prefix.lib" "$WinLib\kernel32.lib" "$WinLib\user32.lib"
if($LASTEXITCODE){throw 'link failed'}
Get-Item -LiteralPath "$prefix.node"|Select-Object Name,Length
