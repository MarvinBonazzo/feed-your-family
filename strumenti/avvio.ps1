# Prepara tutto quello che serve ai file .bat: Node, librerie, gioco compilato. Poi avvia lo script richiesto.
# Uso: avvio.ps1 <script.mjs> [argomenti]
$ErrorActionPreference = 'Stop'
$radice = Split-Path -Parent $PSScriptRoot
Set-Location $radice
try {
  $node = Join-Path $radice '.tools\node\node.exe'
  if (-not (Test-Path $node)) {
    $altro = Get-Command node -ErrorAction SilentlyContinue
    if ($altro -and [version]((& $altro.Source --version).TrimStart('v')) -ge [version]'22.12.0') { $node = $altro.Source }
    else {
      Write-Host '  Scarico Node.js dal sito ufficiale, solo dentro questa cartella...'
      [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
      $ProgressPreference = 'SilentlyContinue'
      $base = 'https://nodejs.org/dist/latest-v24.x'
      $righe = (Invoke-WebRequest -UseBasicParsing "$base/SHASUMS256.txt").Content -split "`n"
      $riga = $righe | Where-Object { $_ -match 'win-x64\.zip$' } | Select-Object -First 1
      $impronta, $nome = $riga.Trim() -split '\s+'
      New-Item -ItemType Directory -Force (Join-Path $radice '.tools') | Out-Null
      $zip = Join-Path $radice ".tools\$nome"
      Invoke-WebRequest -UseBasicParsing "$base/$nome" -OutFile $zip
      if ((Get-FileHash $zip -Algorithm SHA256).Hash -ne $impronta) { throw 'Il file di Node.js scaricato non corrisponde a quello ufficiale. Riprova.' }
      Expand-Archive $zip (Join-Path $radice '.tools') -Force
      Move-Item (Join-Path $radice (".tools\" + $nome.Replace('.zip', ''))) (Join-Path $radice '.tools\node')
      Remove-Item $zip -Confirm:$false
      $node = Join-Path $radice '.tools\node\node.exe'
    }
  }
  $env:Path = (Split-Path -Parent $node) + ';' + $env:Path
  if (-not (Test-Path 'node_modules\vite')) {
    Write-Host '  Preparo le librerie: solo la prima volta, un minuto circa...'
    & npm.cmd ci --no-audit --no-fund
    if ($LASTEXITCODE -ne 0) { throw 'Non sono riuscito a scaricare le librerie. Controlla la connessione e riprova.' }
  }
  # si ricompila solo se qualcosa e' cambiato
  $fatto = Get-Item 'dist\index.html' -ErrorAction SilentlyContinue
  $nuovo = @(Get-ChildItem 'src', 'public', 'server' -Recurse -File) + @(Get-Item 'index.html', 'vite.config.ts', 'package.json') | Sort-Object LastWriteTime -Descending | Select-Object -First 1
  if (-not $fatto -or $nuovo.LastWriteTime -gt $fatto.LastWriteTime) {
    Write-Host '  Preparo il gioco...'
    & npx.cmd vite build --logLevel error
    if ($LASTEXITCODE -ne 0) { throw 'Il gioco non si compila.' }
  }
  $script, $resto = $args
  & $node $script @resto
  if ($LASTEXITCODE -ne 0) { throw 'Qualcosa non ha funzionato: leggi qui sopra.' }
} catch {
  Write-Host ''
  Write-Host "  $($_.Exception.Message)" -ForegroundColor Red
  Write-Host ''
  if (-not $env:SENZA_PAUSA) { Read-Host '  Premi Invio per chiudere' | Out-Null }
  exit 1
}
