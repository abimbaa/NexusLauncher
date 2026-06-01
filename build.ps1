$ErrorActionPreference = "Stop"

Write-Host "Compiling Nexus Launcher..." -ForegroundColor Cyan
go build -ldflags="-H windowsgui" -o launcher.exe main.go

Write-Host "Packaging NexusLauncher.zip..." -ForegroundColor Cyan
if (Test-Path "NexusLauncher.zip") {
    Remove-Item "NexusLauncher.zip" -Force
}

Compress-Archive -Path launcher.exe -DestinationPath NexusLauncher.zip

Write-Host "Done! NexusLauncher.zip is ready for distribution." -ForegroundColor Green
