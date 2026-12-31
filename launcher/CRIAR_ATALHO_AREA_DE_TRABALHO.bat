@echo off
chcp 65001 >nul
title Criar Atalho - Nova York: Vida de Bob
cd /d "%~dp0.."

set "ROOT_DIR=%CD%"
set "TARGET=%ROOT_DIR%\JOGAR_OFFLINE.bat"
set "ICON=%ROOT_DIR%\launcher\icone-jogo.ico"

if not exist "%ICON%" (
  set "ICON=%ROOT_DIR%\public\favicon.ico"
)

powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$ws = New-Object -ComObject WScript.Shell; " ^
  "$desktop = [Environment]::GetFolderPath('Desktop'); " ^
  "$lnk = $ws.CreateShortcut((Join-Path $desktop 'Nova York - Vida de Bob.lnk')); " ^
  "$lnk.TargetPath = '%TARGET%'; " ^
  "$lnk.WorkingDirectory = '%ROOT_DIR%'; " ^
  "$lnk.IconLocation = '%ICON%,0'; " ^
  "$lnk.Description = 'Nova York: Vida de Bob - Executador do Jogo'; " ^
  "$lnk.Save()"

if errorlevel 1 (
  echo.
  echo [ERRO] Nao foi possivel criar o atalho na Area de Trabalho.
  pause
  exit /b 1
)

echo.
echo ====================================================
echo   ATALHO CRIADO COM SUCESSO NA AREA DE TRABALHO!
echo   Nome:  Nova York - Vida de Bob
echo   Icone: Capinha oficial do jogo
echo ====================================================
echo.
if "%~1"=="" pause
