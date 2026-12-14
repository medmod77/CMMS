# Builds CMMS-Plant-Server.exe from source via Node's Single Executable Application.
# Run from D:\Claude\cmms-build
# Requires: Node 20+ (tested 24), npm deps installed in CMMS-Source.
$ErrorActionPreference = 'Stop'

$root       = 'D:\Claude\cmms-build'
$srcServer  = 'D:\Claude\CMMS-Source\server'
$srcWeb     = 'D:\Claude\CMMS-Source\web'
$work       = Join-Path $root 'seatest'
$out        = Join-Path $root 'out'

New-Item -ItemType Directory -Force -Path $work, $out | Out-Null

# 1. Bundle the ES module server (index.js imports store/auth) into one CJS file.
& "$srcWeb\node_modules\.bin\esbuild.cmd" $srcServer\index.js `
  --bundle --platform=node --format=cjs `
  --outfile="$work\server.cjs" --external:node:* 2>&1 | ForEach-Object { Write-Host $_ }

# 2. Generate the SEA blob.
Write-Host "sea-config: main=$work\server.cjs"

# 3. Copy node.exe (must be the same minor as the source used).
$nodeExe = (Get-Command node).Source
Copy-Item $nodeExe "$work\cmms-plant-server.exe" -Force

# 4. Inject the blob.
& node --experimental-sea-config "$root\sea-config.json" 2>&1 | Write-Host
& npx --yes postject "$work\cmms-plant-server.exe" NODE_SEA_BLOB "$work\sea-prep.blob" `
  --sentinel-fuse NODE_SEA_FUSE_fce680ab2cc467b6e072b8b5df1996b2 2>&1 | Write-Host

# 5. Copy the web/dist build next to the exe for a portable package.
Copy-Item -Recurse -Force "$srcWeb\dist" "$work\web"
Write-Host "Output: $work\cmms-plant-server.exe"