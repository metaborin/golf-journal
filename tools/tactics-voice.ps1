# Synthesize only the four new scenes. No cloud API or changes to the system voice.
param([Parameter(Mandatory=$true)][string]$Folder,
      [string]$Voice='Microsoft Haruka Desktop',[int]$Rate=1)
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Speech
$base=(Resolve-Path -LiteralPath $Folder).Path
$out=(New-Item -ItemType Directory -Force -Path (Join-Path $base 'voice')).FullName
$lines=Get-Content -LiteralPath (Join-Path $base 'speech.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$reader=[System.Speech.Synthesis.SpeechSynthesizer]::new()
try {
  $reader.SelectVoice($Voice)
  $reader.Rate=$Rate
  foreach ($line in $lines) {
    if ($line.id -notmatch '^(0[1-9]|1[0-8])-(map|safe|standard|attack)$' -or !$line.text) { throw 'Invalid scene' }
    $reader.SetOutputToWaveFile((Join-Path $out ($line.id+'.wav')))
    $reader.Speak([string]$line.text)
    $reader.SetOutputToNull()
  }
} finally { $reader.Dispose() }
Write-Output ("Recorded {0} scenes in {1}" -f $lines.Count,$out)
