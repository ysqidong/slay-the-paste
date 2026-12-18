param($llvm,$lib,$dir)
$ErrorActionPreference='Stop'
& "$llvm\clang.exe" --target=x86_64-pc-windows-msvc -std=c11 -O0 -ffreestanding -Wall -Wextra -Werror -c "$PSScriptRoot\shift.test.c" -o "$dir\shift-test.obj"
if($LASTEXITCODE){throw 'compile test'}
& "$llvm\ld.lld.exe" -flavor link /subsystem:console /entry:run /nodefaultlib /machine:x64 /dynamicbase /nxcompat "/out:$dir\shift-test.exe" "$dir\shift-test.obj" "$lib\libkernel32.a"
if($LASTEXITCODE){throw 'link test'}
& "$dir\shift-test.exe"
if($LASTEXITCODE){throw "shift.test.c line $LASTEXITCODE"}
"PASS Shift transitions, both sides, pre-held, editing, cancellation and next stroke"
