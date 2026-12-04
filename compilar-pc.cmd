@echo off
chcp 65001 >nul
cd /d "%~dp0"
title Compilando PokeTools para PC

rem Sprites incluidos en la app: si llego el paquete nuevo, se descomprime en public\sprites
if exist "public\sprites.zip" (
  echo  Descomprimiendo sprites...
  tar -xf "public\sprites.zip" -C "public"
  if errorlevel 1 goto error
  del "public\sprites.zip"
)

echo.
echo  [1/3] Instalando dependencias...
call npm install
if errorlevel 1 goto error

echo.
echo  [2/3] Compilando la version de PC...
call npm run pc:build
if errorlevel 1 goto error

echo.
echo  [3/3] Creando el instalador...
call npm run pc:installer
if errorlevel 1 goto error

echo.
echo  ==============================================================
echo   Listo. En la carpeta release tienes:
echo   - PokeTools-Setup-*.exe  (instalador con acceso directo)
echo   - PokeTools-win32-x64\PokeTools.exe  (version sin instalar)
echo  ==============================================================
explorer "%~dp0release"
echo.
pause
exit /b 0

:error
echo.
echo  Hubo un error. Copia el mensaje de arriba y pegalo en el chat.
echo.
pause
exit /b 1
