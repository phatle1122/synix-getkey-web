@echo off
title SYNIX CHEATS - GetKey Portal Server
cd /d "%~dp0"
echo Starting Synix Cheats GetKey Portal on http://localhost:3000 ...
start "" "http://localhost:3000/keys/free?admin=synix"
node server.js
pause
