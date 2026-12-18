param($LLVM,$NodeInclude,$WinLib,$Build,$Res,$Name='slay the paste')
$ErrorActionPreference='Stop'
foreach($kind in 'grab','scroll'){
 $fast=$kind -eq 'grab'
 $src=if($fast){Join-Path $PSScriptRoot '..\native\grab.c'}else{Join-Path $PSScriptRoot '..\window-scroll\scroll.c'}
 $name0=if($fast){'es-fast-grab-v1'}else{'snap-scroll'}
 $target=if($fast){'out\renderer\assets'}else{'out\main'}
 $out=Join-Path $Build $name0
 $api=[regex]::Matches([IO.File]::ReadAllText($src),'\bnapi_\w+\(')|ForEach-Object {$_.Value.TrimEnd('(')}|Sort-Object -Unique
 @("LIBRARY ""$Name.exe""","EXPORTS")+$api|Set-Content -LiteralPath "$out.def" -Encoding ascii
 & "$LLVM\llvm-dlltool.exe" -m i386:x86-64 -D "$Name.exe" -d "$out.def" -l "$out.lib"
 if($LASTEXITCODE){throw 'DLL import generation'}
 & "$LLVM\clang.exe" --target=x86_64-pc-windows-msvc -std=c11 -O3 -ffreestanding -fno-ident -DBUILDING_NODE_EXTENSION -DNAPI_VERSION=8 "-I$NodeInclude" -Wall -Wextra -Werror -c $src -o "$out.obj"
 if($LASTEXITCODE){throw 'compilation'}
 & "$LLVM\ld.lld.exe" -flavor link /dll /noentry /nodefaultlib /machine:x64 /dynamicbase /nxcompat /highentropyva /opt:ref /opt:icf /Brepro "/out:$out.node" "/implib:$out.exp.lib" "$out.obj" "$out.lib" "$WinLib\libkernel32.a" "$WinLib\libuser32.a" "$WinLib\libgdi32.a"
 if($LASTEXITCODE){throw 'link'}
 $imports=(& "$LLVM\llvm-readobj.exe" --coff-imports "$out.node") -join [Environment]::NewLine
 if(!$imports.Contains("Name: $Name.exe") -or $imports.Contains('e-search.exe')){throw "unexpected import $imports"}
 $imports -split '\r?\n' |Select-String -Pattern 'Name: '
 Copy-Item -LiteralPath "$out.node" -Destination (Join-Path $Res "$target\$name0.node") -Force
}
