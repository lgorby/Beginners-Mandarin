# Synthesizes test audio for hear.mjs, using whatever TTS voices this
# machine has. 16 kHz / 16-bit / mono is what Chromium's fake audio
# capture device expects.
#
#   powershell -File make-wavs.ps1 -Words "té,tay,the,day" -OutDir .\wav
#   powershell -File make-wavs.ps1 -Words "té" -Voice "Microsoft Sabina"
#
# With no Spanish or Chinese voice installed this can only produce an
# ENGLISH reading of a foreign word — which is worth knowing, because
# that is exactly what the app plays to the child in that situation.
# List what is available with -ListVoices.

param(
  [string]$Words = "",
  [string]$OutDir = "$PSScriptRoot\wav",
  [string]$Voice = "",
  [switch]$ListVoices
)

Add-Type -AssemblyName System.Speech

if ($ListVoices) {
  (New-Object System.Speech.Synthesis.SpeechSynthesizer).GetInstalledVoices() |
    ForEach-Object { "$($_.VoiceInfo.Name)  [$($_.VoiceInfo.Culture)]" }
  exit 0
}

if (-not $Words) { Write-Error "Pass -Words 'one,two,three'"; exit 1 }
New-Item -ItemType Directory -Force $OutDir | Out-Null

$fmt = New-Object System.Speech.AudioFormat.SpeechAudioFormatInfo(
  16000,
  [System.Speech.AudioFormat.AudioBitsPerSample]::Sixteen,
  [System.Speech.AudioFormat.AudioChannel]::Mono)

$i = 0
foreach ($word in $Words.Split(",")) {
  $word = $word.Trim()
  if (-not $word) { continue }
  $i++
  # Filenames stay ASCII so they survive the command line on any shell.
  $name = "{0:d2}-{1}" -f $i, ($word -replace '[^\w]', '_')
  $s = New-Object System.Speech.Synthesis.SpeechSynthesizer
  if ($Voice) { $s.SelectVoice($Voice) }
  $s.SetOutputToWaveFile("$OutDir\$name.wav", $fmt)
  # Leading silence so the recognizer is listening before the word lands.
  $s.Speak("   " + $word)
  $s.Dispose()
  "$name.wav  <- `"$word`"  [$(if ($Voice) { $Voice } else { 'default voice' })]"
}
