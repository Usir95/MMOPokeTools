@echo off
chcp 65001 >nul
cd /d "%~dp0"
title Compilando PokeTools para Android (version final)

rem Usa el Java que trae Android Studio si no hay JAVA_HOME
if not defined JAVA_HOME set "JAVA_HOME=C:\Program Files\Android\Android Studio\jbr"
set "PATH=%JAVA_HOME%\bin;%PATH%"

if not exist "android\keystore.properties" (
  echo.
  echo  Falta android\keystore.properties ^(la llave de firma^).
  echo  Sin ella no se puede crear la version final.
  echo.
  pause
  exit /b 1
)

rem Sprites incluidos en la app: si llego el paquete nuevo, se descomprime en public\sprites
if exist "public\sprites.zip" (
  echo  Descomprimiendo sprites...
  tar -xf "public\sprites.zip" -C "public"
  if errorlevel 1 goto error
  del "public\sprites.zip"
)

echo.
echo  [1/2] Instalando dependencias...
call npm install
if errorlevel 1 goto error

echo.
echo  [2/2] Compilando la app movil (puede tardar unos minutos)...
call npm run android:release
if errorlevel 1 goto error

echo.
echo  ==============================================================
echo   Listo. Tu APK esta en:
echo   %~dp0android\app\build\outputs\apk\release\PokeTools-release.apk
echo  ==============================================================
explorer "%~dp0android\app\build\outputs\apk\release"
echo.
pause
exit /b 0

:error
echo.
echo  Hubo un error. Copia el mensaje de arriba y pegalo en el chat.
echo.
pause
exit /b 1
