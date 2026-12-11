#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

echo "============================================================"
echo "  BORDER / Unity 6 本地備份與網頁版同步工具 (GitHub + itch.io)"
echo "============================================================"
git status -s
echo ""

MSG="${1:-Unity 6 本地更新備份與網頁版同步}"
git add unity/Assets unity/Packages unity/ProjectSettings unity/.gitignore
if [ -f "unity/WebGLBuild/index.html" ]; then
  echo "-> 偵測到 unity/WebGLBuild，將同步部署至 GitHub Pages (/unity/) 與 itch.io！"
  git add unity/WebGLBuild
else
  echo "-> 尚未建置 WebGL，僅備份 Unity 專案原始檔。"
fi

git commit -m "$MSG"
git push origin main
echo ""
echo "備份與同步完成！"
echo "  GitHub Pages: https://youhong2006.github.io/world-trigger/unity/"
echo "  itch.io:      https://youhong2006.itch.io/world-trigger"
