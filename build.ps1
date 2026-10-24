$ErrorActionPreference='Stop'
& cmd.exe /c (Join-Path $PSScriptRoot 'build.cmd')
if ($LASTEXITCODE -ne 0) { throw 'HoloPill build failed. Install Visual Studio C++ Build Tools.' }
