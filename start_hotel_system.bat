@echo off
echo ============================================
echo  Hotel Management System - Full Startup
echo ============================================
echo.

set MYSQL_BIN=C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe
set SQL_FILE=C:\Users\AASHIF\OneDrive\Desktop\AI\HotelManagementSystem\database\hotel_db.sql
set BACKEND_DIR=C:\Users\AASHIF\OneDrive\Desktop\AI\HotelManagementSystem\backend
set DB_USER=root
set DB_PASS=hotel123

echo [STEP 1] Checking MySQL connection...
"%MYSQL_BIN%" -u %DB_USER% -p%DB_PASS% -e "SELECT 1;" >nul 2>&1
if %errorLevel% neq 0 (
    echo ERROR: Cannot connect to MySQL with password '%DB_PASS%'
    echo Please run reset_mysql_password.bat as Administrator first!
    pause
    exit /b 1
)
echo  MySQL connection: OK

echo.
echo [STEP 2] Creating and importing database...
"%MYSQL_BIN%" -u %DB_USER% -p%DB_PASS% < "%SQL_FILE%"
if %errorLevel% equ 0 (
    echo  Database imported: OK
) else (
    echo  WARNING: Database import failed (may already exist - continuing)
)

echo.
echo [STEP 3] Starting Spring Boot backend...
echo  Backend URL: http://localhost:8080
echo  Press Ctrl+C to stop the server
echo.
cd /d "%BACKEND_DIR%"
call mvnw.cmd spring-boot:run
pause
