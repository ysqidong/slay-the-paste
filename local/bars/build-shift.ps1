param($llvm,$include,$lib,$out,[switch]$WireTest)
$ErrorActionPreference='Stop'
$file=Join-Path $PSScriptRoot 'shift.c'
$source=[IO.File]::ReadAllText($file)
if($WireTest){
 if((Split-Path $out -Leaf) -ne 'shift-wire-test'){throw 'test-only output'}
 $file=Join-Path $PSScriptRoot 'shift-wire.test.c'
 $source+=[IO.File]::ReadAllText($file)
}
$api=[regex]::Matches($source,'\bnapi_\w+\(')|ForEach-Object {$_.Value.TrimEnd('(')}|Sort-Object -Unique
@('LIBRARY "slay the paste.exe"','EXPORTS')+$api|Set-Content "$out.def" -Encoding ascii
& "$llvm\llvm-dlltool.exe" -m i386:x86-64 -D 'slay the paste.exe' -d "$out.def" -l "$out.lib"
if($LASTEXITCODE){throw 'import'}
& "$llvm\clang.exe" --target=x86_64-pc-windows-msvc -std=c11 -O2 -ffreestanding -fno-ident -DBUILDING_NODE_EXTENSION -DNAPI_VERSION=8 "-I$include" -Wall -Wextra -Werror -c $file -o "$out.obj"
if($LASTEXITCODE){throw 'compile'}
& "$llvm\ld.lld.exe" -flavor link /dll /noentry /nodefaultlib /machine:x64 /dynamicbase /nxcompat /highentropyva /opt:ref /opt:icf /Brepro "/out:$out.node" "/implib:$out.exp.lib" "$out.obj" "$out.lib" "$lib\libkernel32.a" "$lib\libuser32.a"
if($LASTEXITCODE){throw 'link'}
& "$llvm\llvm-readobj.exe" --coff-imports "$out.node"|Select-String -Pattern "Name: "

