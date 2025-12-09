@echo off
setlocal

:: Set archive name
for %%F in (.) do set "FOLDER=%%~nxF"
set "ZIPNAME=%FOLDER%-clean.zip"

echo [INFO] Cleaning build and dependencies...

rmdir /s /q .next
rmdir /s /q node_modules
del /f /q *.log
del /s /q .DS_Store

if exist "%ZIPNAME%" del /f /q "%ZIPNAME%"

echo [INFO] Creating ZIP archive: %ZIPNAME% ...

:: Create zip of current folder contents (preserves structure)
powershell -Command "Compress-Archive -Path * -DestinationPath '%ZIPNAME%'"

if exist "%ZIPNAME%" (
    echo [SUCCESS] ZIP created: %ZIPNAME%
) else (
    echo [ERROR] Failed to create ZIP.
)

pause