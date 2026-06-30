@echo off
echo ============================================
echo  Database Import Script
echo  Hotel Management System
echo ============================================
echo.

set MYSQL_BIN=C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe
set SQL_FILE=%~dp0hotel_db.sql
set DB_USER=root
set DB_PASS=hotel123

echo Importing hotel_db.sql into MySQL...
echo Using password: %DB_PASS%
echo.

"%MYSQL_BIN%" -u %DB_USER% -p%DB_PASS% < "%SQL_FILE%"

if %errorLevel% equ 0 (
    echo.
    echo ============================================
    echo  SUCCESS! Database hotel_db imported!
    echo  Tables: admin, room, customer, booking, bill
    echo  Sample data has been inserted.
    echo ============================================
) else (
    echo.
    echo ERROR: Database import failed!
    echo Check that MySQL is running and password is correct.
)
pause
