@echo off
set PORT=%1
if "%PORT%"=="" set PORT=8080
echo Building and starting containers...
docker compose up --build -d
if %ERRORLEVEL% NEQ 0 (
    echo.
    echo ERROR: docker compose failed. See output above.
    exit /b 1
)
echo.
echo Waiting for services to become healthy...
timeout /t 5 /nobreak >nul
docker compose ps
echo.
echo Stock market should be available at http://localhost:%PORT%
echo To see logs:    docker compose logs -f
echo To stop:        docker compose down