@echo off
echo Iniciando os servidores em segundo plano (oculto)...

powershell.exe -windowstyle hidden -Command "Start-Process cmd -ArgumentList '/c npm run dev' -WorkingDirectory 'C:\Users\Henrique\Documents\01 - Antigravity\gerenciador_senha\password-manager' -WindowStyle Hidden"

powershell.exe -windowstyle hidden -Command "Start-Process cmd -ArgumentList '/c npm run dev' -WorkingDirectory 'C:\Users\Henrique\Documents\01 - Antigravity\gerenciador_senha\password-manager\server' -WindowStyle Hidden"

echo Servidores iniciados! As janelas do CMD nao ficarao abertas.

echo.
echo Aguardando os servidores carregarem...
timeout /t 3 >nul

echo Abrindo o navegador principal no link local (http://localhost:5173)
start http://localhost:5173


