#!/bin/bash
cd "$(dirname "$0")"
APP="Claude Pet.app"
DEST="/Applications/$APP"
if [ ! -d "$APP" ]; then
  echo "Không thấy \"$APP\" cạnh file này."
  read -n 1 -s -r -p "Nhấn phím bất kỳ để đóng..."
  exit 1
fi
echo "Đang tắt Claude Pet..."
osascript -e 'quit app "Claude Pet"' >/dev/null 2>&1
sleep 1
pkill -x claude-pet >/dev/null 2>&1
sleep 1
echo "Đang cập nhật $DEST..."
rm -rf "$DEST"
ditto "$APP" "$DEST"
xattr -dr com.apple.quarantine "$DEST" >/dev/null 2>&1
echo "Xong! Đang mở Claude Pet $(defaults read "$DEST/Contents/Info" CFBundleShortVersionString 2>/dev/null)"
open "$DEST"
sleep 2
