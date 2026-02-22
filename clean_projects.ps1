param (
    [string]$TargetFolder = ".",
    [switch]$Interactive = $false
)

# רשימת התיקיות שברצונך למחוק כדי לפנות מקום
$FoldersToClean = @("node_modules", "dist", ".next", "build")

# נשתמש בנתיב המלא
$absoluteTarget = Convert-Path $TargetFolder
Write-Host "=========================================" -ForegroundColor Cyan
Write-Host "Starting cleanup process..." -ForegroundColor Cyan
Write-Host "Target Directory: $absoluteTarget" -ForegroundColor Cyan
Write-Host "Folders to remove: $($FoldersToClean -join ', ')" -ForegroundColor Cyan
Write-Host "=========================================" -ForegroundColor Cyan
Write-Host ""

$totalFreedSpace = 0

foreach ($FolderName in $FoldersToClean) {
    Write-Host "Scanning for '$FolderName' directories..." -ForegroundColor Yellow
    
    # חיפוש כל התיקיות התואמות
    $folders = Get-ChildItem -Path $absoluteTarget -Filter $FolderName -Directory -Recurse -ErrorAction SilentlyContinue

    if ($folders.Count -eq 0) {
        Write-Host "  No '$FolderName' directories found." -ForegroundColor DarkGray
        continue
    }

    foreach ($folder in $folders) {
        $folderPath = $folder.FullName
        Write-Host "  Found: $folderPath" -ForegroundColor White
        
        if ($Interactive) {
            $confirmation = Read-Host "  Delete this folder? (Y/N)"
            if ($confirmation -notmatch "^y`$|^yes`$") {
                Write-Host "  Skipped." -ForegroundColor DarkGray
                continue
            }
        }

        Write-Host "  Deleting..." -NoNewline -ForegroundColor Red
        
        # שימוש ב־cmd.exe כדי לטפל בנתיבים ארוכים, שהם נפוצים ב-node_modules
        cmd.exe /c "rmdir /s /q `"$folderPath`""
        
        # בדיקה האם המחיקה הצליחה
        if (!(Test-Path $folderPath)) {
            Write-Host " Done." -ForegroundColor Green
        } else {
            Write-Host " Failed. (Folder might be in use)" -ForegroundColor Red
        }
    }
}

Write-Host ""
Write-Host "=========================================" -ForegroundColor Cyan
Write-Host "Cleanup Completed!" -ForegroundColor Green
Write-Host "=========================================" -ForegroundColor Cyan
Write-Host "Remember: Unused packages have been removed. Next time you want to work on these projects, you will need to run 'npm install'." -ForegroundColor Yellow
