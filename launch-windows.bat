@echo off
setlocal enabledelayedexpansion
title MoneyOS Local - Windows launcher

REM =====================================================================
REM   MoneyOS Local - one-click launcher for Windows 10 / 11
REM
REM   Double-click this file in Explorer. The first run takes a few minutes
REM   while Node, Ollama and the LLM model download. Subsequent runs are
REM   near-instant.
REM
REM   Requirements: Windows 10 1709+ (or Windows 11). Uses winget for
REM   automatic installation when available. If winget is missing, the
REM   script will print download links and pause for manual install.
REM =====================================================================

cd /d "%~dp0"

echo.
echo    +---------------------------------------+
echo    ^|                                       ^|
echo    ^|    MoneyOS Local - Windows launcher   ^|
echo    ^|    Private. Offline. On your laptop.  ^|
echo    ^|                                       ^|
echo    +---------------------------------------+
echo.

REM ---- 1. winget check ------------------------------------------------------
where winget >nul 2>nul
if errorlevel 1 (
    echo [!] winget not detected. We need it to auto-install Node and Ollama.
    echo     Install "App Installer" from the Microsoft Store, then re-run this script.
    echo     Or install the dependencies manually:
    echo        Node.js LTS:  https://nodejs.org/en/download
    echo        Ollama:       https://ollama.com/download/windows
    echo.
    set MISSING_WINGET=1
)

REM ---- 2. Node.js -----------------------------------------------------------
where node >nul 2>nul
if errorlevel 1 (
    if defined MISSING_WINGET (
        echo [X] Node.js is required but winget is not available. Aborting.
        echo     Install Node.js from https://nodejs.org and re-run.
        pause
        exit /b 1
    )
    echo [-] Node.js not found. Installing via winget...
    winget install -e --id OpenJS.NodeJS.LTS --silent --accept-package-agreements --accept-source-agreements
    if errorlevel 1 (
        echo [X] Auto-install failed. Please install Node.js LTS manually:
        echo     https://nodejs.org/en/download
        pause
        exit /b 1
    )
    REM Refresh PATH so node is callable in this same session.
    for /f "tokens=2*" %%A in ('reg query "HKLM\System\CurrentControlSet\Control\Session Manager\Environment" /v Path 2^>nul') do set "SYSPATH=%%B"
    for /f "tokens=2*" %%A in ('reg query "HKCU\Environment" /v Path 2^>nul') do set "USRPATH=%%B"
    set "PATH=%SYSPATH%;%USRPATH%;%PATH%"
)

for /f "tokens=*" %%v in ('node --version 2^>nul') do set NODE_VER=%%v
echo [v] Node !NODE_VER!

REM Node 18+ required for Next.js 14
for /f "tokens=1 delims=." %%a in ("!NODE_VER:~1!") do set NODE_MAJOR=%%a
if !NODE_MAJOR! LSS 18 (
    echo [X] Node !NODE_VER! is too old. Next.js needs Node 18 or newer.
    echo     Upgrade with: winget upgrade OpenJS.NodeJS.LTS
    pause
    exit /b 1
)

REM ---- 3. Ollama (optional but recommended) ---------------------------------
where ollama >nul 2>nul
if errorlevel 1 (
    if defined MISSING_WINGET (
        echo [!] Skipping Ollama install (no winget). The app will use Mock AI.
        echo     To install later: https://ollama.com/download/windows
        set NO_OLLAMA=1
    ) else (
        echo [-] Ollama not found. Installing via winget...
        winget install -e --id Ollama.Ollama --silent --accept-package-agreements --accept-source-agreements
        if errorlevel 1 (
            echo [!] Ollama auto-install failed. App will use built-in Mock AI.
            echo     To install manually: https://ollama.com/download/windows
            set NO_OLLAMA=1
        ) else (
            echo [v] Ollama installed
            REM Refresh PATH
            for /f "tokens=2*" %%A in ('reg query "HKLM\System\CurrentControlSet\Control\Session Manager\Environment" /v Path 2^>nul') do set "SYSPATH=%%B"
            set "PATH=%SYSPATH%;%PATH%"
        )
    )
)

REM ---- 4. Start Ollama if installed ----------------------------------------
if not defined NO_OLLAMA (
    REM On Windows, Ollama Desktop launches the server automatically when
    REM installed. If it isn't running, start it now in the background.
    curl -s -o nul -w "%%{http_code}" --max-time 2 http://localhost:11434/api/tags >nul 2>nul
    if errorlevel 1 (
        echo [-] Starting Ollama server in the background...
        start "" /b ollama serve
        timeout /t 4 /nobreak >nul
    )

    REM ---- 5. Default model -----------------------------------------------
    if not defined OLLAMA_MODEL set OLLAMA_MODEL=llama3.2:3b
    ollama list 2>nul | findstr /b /c:"!OLLAMA_MODEL!" >nul
    if errorlevel 1 (
        echo [-] Pulling !OLLAMA_MODEL! model ^(~2 GB, one-time^)...
        ollama pull !OLLAMA_MODEL!
    ) else (
        echo [v] Model !OLLAMA_MODEL! already downloaded
    )
)

REM ---- 6. .env --------------------------------------------------------------
if not exist .env (
    echo [-] Creating .env from template...
    copy .env.example .env >nul

    REM Generate a 96-char hex SESSION_SECRET using PowerShell.
    for /f "delims=" %%i in ('powershell -NoProfile -Command "$bytes = New-Object byte[] 48; [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes); -join ($bytes | ForEach-Object { $_.ToString('x2') })"') do set "SECRET=%%i"
    powershell -NoProfile -Command "(Get-Content .env) -replace 'change-me-to-a-long-random-string-please', '!SECRET!' | Set-Content .env"

    if not defined NO_OLLAMA (
        REM [char]34 = " — avoids cmd/PowerShell quote-escaping headaches
        powershell -NoProfile -Command "(Get-Content .env) -replace 'OLLAMA_MODEL=.*', ('OLLAMA_MODEL=' + [char]34 + '!OLLAMA_MODEL!' + [char]34) | Set-Content .env"
    )
    echo [v] .env created with a fresh SESSION_SECRET
) else (
    echo [v] .env already exists ^(kept as-is^)
)

REM ---- 7. npm install -------------------------------------------------------
if not exist node_modules (
    echo [-] Installing npm dependencies ^(one-time, ~30-60s^)...
    call npm install --no-audit --no-fund
    if errorlevel 1 (
        echo [X] npm install failed. See error above.
        pause
        exit /b 1
    )
)

REM ---- 8. Database ----------------------------------------------------------
if not exist prisma\dev.db (
    echo [-] Creating local SQLite database...
    call npx prisma db push --skip-generate
    call npm run db:seed
)
echo [v] Database ready

REM ---- 9. Launch ------------------------------------------------------------
echo.
echo === MoneyOS Local is starting...
echo.
echo Open this URL if your browser doesn't pop up automatically:
echo   http://localhost:3000
echo.
echo Press Ctrl+C in this window to stop the app.
echo.

REM Open browser after a few seconds (so dev server has time to bind).
start "" cmd /c "timeout /t 5 /nobreak >nul && start http://localhost:3000"

REM Foreground the dev server.
call npm run dev

endlocal
