param([string]$Zip,[string]$Runtime,[string]$Stage)
$ErrorActionPreference='Stop'
# Only called after the official ZIP digest has been checked by build.ps1.
if(Test-Path -LiteralPath $Runtime){throw 'Use a clean output directory'}
$root=[IO.Directory]::CreateDirectory($Runtime).FullName+'\'
$obsolete=[Collections.Generic.List[string]]::new()
$archive=[IO.Compression.ZipFile]::OpenRead($Zip)
try {
 foreach($entry in $archive.Entries){
  if(!$entry.Name){continue}
  $name=$entry.FullName.Replace('\','/')
  $dest=[IO.Path]::GetFullPath((Join-Path $root $name))
  if(!$dest.StartsWith($root,[StringComparison]::OrdinalIgnoreCase)){throw 'Invalid archive path'}
  if($name -match '^resources/app/(assets/(onnx|bergamot)/|node_modules/(onnxruntime-node|esearch-ocr|esearch-seg)/|out/renderer/((setting|videoEditor|recorderTip)\.html$|assets/(setting-BuMR4zYv|videoEditor-DpB5Rcbm|recorderTip-GYzHMhML)\.js$|assets/recorderTip-K9qY0P1a.css$)|node_modules/nwsapi/dist/lint.log$)' -or
     $name -match '^locales/(?!(en-US|zh-CN|zh-TW)\.pak$)' -or
     $name -in 'resources/app/assets/icon.sh','resources/app/assets/icns.src','resources/app/assets/e-search.desktop','resources/app/biome.json'){
   if($name -ne 'resources/app/node_modules/nwsapi/dist/lint.log'){$obsolete.Add($name.Replace('/','\'))}
   continue
  }
  [void][IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($dest))
  [IO.Compression.ZipFileExtensions]::ExtractToFile($entry,$dest)
 }
}finally{$archive.Dispose()}
foreach($file in 'FFmpeg-BUILD.txt','FFmpeg-LICENSE.txt','bar.cjs','capture-host.exe','edge.cjs','engine.cjs','ffmpeg.exe','install.cjs'){
 $obsolete.Add("resources\app\out\main\rec-kit\$file")
}
$obsolete.Add("resources\app\out\main\snap-record.cjs")
$obsolete.Add("resources\app\out\main\snap-record-bar.cjs")
$obsolete.Add("resources\app\assets\logo\icon.icns")
$obsolete.Add("resources\app\assets\logo\bw\gen_logo.ts")
$cleanup=foreach($file in $obsolete){
 if($file -match '(^[\\/]|:|\.\.|\*|\?|")'){throw 'Invalid legacy path'}
 'Delete "$INSTDIR\'+$file.Replace('$','$$')+'"'
}
$cleanup|Set-Content -LiteralPath "$Stage\upgrade.nsh" -Encoding utf8BOM
