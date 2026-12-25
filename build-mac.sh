#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

for cmd in node npm cargo; do
  command -v "$cmd" >/dev/null || { echo "Missing: $cmd (Node.js LTS + Rust via https://rustup.rs)"; exit 1; }
done

for d in $(hdiutil info | grep -E '/Volumes/(Claude Pet|dmg)' | awk '{print $1}'); do hdiutil detach "$d" -force >/dev/null || true; done

rustup target add aarch64-apple-darwin x86_64-apple-darwin >/dev/null

npm install
npm run app:build -- --target universal-apple-darwin

OUT=src-tauri/target/universal-apple-darwin/release/bundle
DIR=release/ClaudePet-Mac
rm -rf "$DIR" release/ClaudePet-Mac.zip
mkdir -p "$DIR"
ditto "$OUT/macos/Claude Pet.app" "$DIR/Claude Pet.app"
cp "$(ls -t "$OUT"/dmg/*.dmg | head -1)" "$DIR/ClaudePet-Mac.dmg"
cp packaging/Update-Mac.command "$DIR/"
cp packaging/HUONG-DAN-Mac.txt "$DIR/HUONG-DAN.txt"
chmod +x "$DIR/Update-Mac.command"
(cd release && ditto -c -k --keepParent ClaudePet-Mac ClaudePet-Mac.zip)
echo "Done -> $(pwd)/$DIR"
ls -lh "$DIR" release/ClaudePet-Mac.zip
