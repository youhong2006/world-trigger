@echo off
chcp 65001 >nul
echo ============================================================
echo   BORDER / Unity 6 本地備份與網頁版同步工具 (GitHub + itch.io)
echo ============================================================
echo.

cd /d "%~dp0\.."

echo [1/4] 檢查目前變更狀態...
git status -s
echo.

set /p MSG="請輸入本次備份說明 (直接按 Enter 使用預設訊息): "
if "%MSG%"=="" set MSG=Unity 6 本地更新備份與網頁版同步

echo.
echo [2/4] 加入 Unity 專案與 WebGL 建置檔...
git add unity/Assets unity/Packages unity/ProjectSettings unity/.gitignore
if exist "unity\WebGLBuild\index.html" (
  echo   -> 偵測到 unity\WebGLBuild，將一併同步發布至 GitHub Pages 與 itch.io！
  git add unity/WebGLBuild
) else (
  echo   -> 尚未建置 WebGL，僅備份 Unity 專案原始檔。
  echo      (如需同步網頁版，請先在 Unity 6 點擊 BORDER -^> 2. 一鍵建置網頁版)
)

echo.
echo [3/4] 建立備份提交...
git commit -m "%MSG%"
if errorlevel 1 (
  echo 沒有新的變更需要提交，或提交被略過。
  pause
  exit /b 0
)

echo.
echo [4/4] 推送至 GitHub (自動觸發 GitHub Pages 與 itch.io 同步)...
git push origin main
if errorlevel 1 (
  echo 推送失敗，請先執行 git pull --rebase origin main 後再試。
  pause
  exit /b 1
)

echo.
echo ============================================================
echo   備份與同步完成！
echo   GitHub Pages 網頁版: https://youhong2006.github.io/world-trigger/unity/
echo   itch.io 頁面:        https://youhong2006.itch.io/world-trigger
echo ============================================================
pause
