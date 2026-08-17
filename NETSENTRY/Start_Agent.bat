@echo off
echo ==========================================
echo Starting NetSentry Agent (Desktop Session)
echo ==========================================
echo.
echo This window MUST remain open for the Live Screen Feed to work.
echo Windows Security requires this script to be run in an active desktop session.
echo.
cd agent
call npm install
node index.js
pause
