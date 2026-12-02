$ErrorActionPreference = 'Stop'
$root = git rev-parse --show-toplevel
if ($LASTEXITCODE -ne 0) { throw 'Esegui questo script dalla cartella della repository Starfront Arena.' }
$remote = git -C $root remote get-url origin
if ($remote -notmatch 'gabrieleviolait/starfront-arena(\.git)?$') { throw 'Repository non corrispondente a Starfront Arena.' }
$dirty = git -C $root status --porcelain
if ($dirty) { throw 'Repository con modifiche locali: salvale prima di procedere.' }
git -C $root pull --ff-only
if ($LASTEXITCODE -ne 0) { throw 'Git pull fallito.' }
$dest = Join-Path $root 'public/assets/viper'
New-Item -ItemType Directory -Force -Path $dest | Out-Null
foreach ($name in @('viper-optimized.glb','viper-low.glb')) { Copy-Item (Join-Path $PSScriptRoot $name) (Join-Path $dest $name) -Force }
Push-Location $root
try {
    npm test
    if ($LASTEXITCODE -ne 0) { throw 'Test falliti: file copiati, nessun commit effettuato.' }
    git add -- public/assets/viper/viper-optimized.glb public/assets/viper/viper-low.glb
    git diff --cached --quiet
    if ($LASTEXITCODE -eq 1) {
        git commit -m "Install Devil Hawk Viper LOD assets (CC BY 4.0)"
        if ($LASTEXITCODE -ne 0) { throw 'Commit fallito.' }
        git push
        if ($LASTEXITCODE -ne 0) { throw 'Push fallito.' }
    }
    Write-Host 'Asset installati. Per pubblicare, aggiornare Worker e Pages.'
} finally { Pop-Location }
