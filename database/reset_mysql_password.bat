@echo off
echo ============================================
echo  MySQL Root Password Reset Script
echo  Hotel Management System Setup
echo ============================================
echo.

:: Check if running as administrator
net session >nul 2>&1
if %errorLevel% neq 0 (
    echo ERROR: Please run this script as Administrator!
    echo Right-click on this file and select "Run as administrator"
    pause
    exit /b 1
)

echo [1/5] Stopping MySQL80 service...
net stop MySQL80
timeout /t 3 /nobreak >nul

echo.
echo [2/5] Starting MySQL with skip-grant-tables (no password required)...
start "MySQL-NoPass" "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysqld.exe" --skip-grant-tables --skip-networking
timeout /t 5 /nobreak >nul

echo.
echo [3/5] Resetting root password to: hotel123
"C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe" -u root --connect-expired-password -e "FLUSH PRIVILEGES; ALTER USER 'root'@'localhost' IDENTIFIED WITH mysql_native_password BY 'hotel123'; FLUSH PRIVILEGES;"

echo.
echo [4/5] Stopping the temporary MySQL instance...
taskkill /F /IM mysqld.exe >nul 2>&1
timeout /t 3 /nobreak >nul

echo.
echo [5/5] Restarting MySQL80 service normally...
net start MySQL80
timeout /t 3 /nobreak >nul

echo.
echo ============================================
echo  DONE! MySQL root password is now: hotel123
echo  Run setup_database.bat next to import schema
echo ============================================
pause
