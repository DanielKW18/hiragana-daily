@echo off
rem Starts the hiragana app on this computer and opens it in your browser.
rem Leave this window open while you study; close it when you're done.
cd /d "%~dp0"
start "" http://localhost:8642/
python -m http.server 8642 --bind 127.0.0.1
