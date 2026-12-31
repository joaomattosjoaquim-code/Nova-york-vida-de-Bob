@echo off
chcp 65001 >nul
title Nova York: Vida de Bob - Executador
cd /d "%~dp0"

echo.
echo ====================================================
echo             NOVA YORK: VIDA DE BOB
echo           Executador Oficial do Jogo
echo ====================================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo [ERRO] Voce precisa instalar o Node.js primeiro:
  echo        https://nodejs.org  (versao LTS)
  echo.
  echo Depois de instalar, abra este arquivo JOGAR_OFFLINE.bat novamente.
  echo.
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo [1/4] Instalando arquivos do jogo (so precisa internet na 1a vez)...
  call npm install
  if errorlevel 1 (
    echo Falha ao instalar dependencias.
    pause
    exit /b 1
  )
)

if not exist "dist\index.html" (
  echo [2/4] Preparando a cidade offline...
  call npm run build
  if errorlevel 1 (
    echo Falha ao compilar o jogo.
    pause
    exit /b 1
  )
)

if not exist "node_modules\electron" (
  echo [3/4] Baixando janela offline do jogo (so na 1a vez)...
  call npm install --no-save electron
)

if exist "launcher\CRIAR_ATALHO_AREA_DE_TRABALHO.bat" (
  echo [4/4] Conferindo atalho com capinha na Area de Trabalho...
  powershell -NoProfile -Command "if (-not (Test-Path (Join-Path ([Environment]::GetFolderPath('Desktop')) 'Nova York - Vida de Bob.lnk'))) { exit 1 }"
  if errorlevel 1 (
    call "launcher\CRIAR_ATALHO_AREA_DE_TRABALHO.bat" --silent
  )
)

echo.
echo Abrindo Nova York: Vida de Bob...
call npx electron electron/main.cjs
