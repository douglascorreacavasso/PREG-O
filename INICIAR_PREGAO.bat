@echo off
cd /d "%~dp0"
where node >nul 2>&1 || (echo Node.js 22.13+ requerido para desenvolvimento. & exit /b 1)
node src\supervisor.cjs
exit /b %errorlevel%
