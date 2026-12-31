@echo off
chcp 65001 >nul
title Nova York: Vida de Bob (Navegador)
cd /d "%~dp0.."

where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo [ERRO] Instale o Node.js primeiro: https://nodejs.org
  echo.
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo Instalando dependencias (so na primeira vez)...
  call npm install
  if errorlevel 1 pause & exit /b 1
)

if not exist "dist\index.html" (
  echo Preparando o jogo...
  call npm run build
  if errorlevel 1 pause & exit /b 1
)

echo Abrindo Nova York: Vida de Bob no navegador padrao...
start "" "http://127.0.0.1:4173/"
call npm run preview -- --port 4173 --host 127.0.0.1
