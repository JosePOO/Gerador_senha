@echo off
echo Encerrando todos os processos Node.js (Servidores do Gerenciador de Senha)...

taskkill /F /IM node.exe

echo.
echo Servidores parados com sucesso!
pause
