#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

for cmd in node npm cargo cargo-xwin makensis; do
  command -v "$cmd" >/dev/null || { echo "Missing: $cmd (brew install nsis llvm lld && cargo install --locked cargo-xwin)"; exit 1; }
done
export PATH="/opt/homebrew/opt/llvm/bin:/opt/homebrew/opt/lld/bin:$PATH"
rustup target add x86_64-pc-windows-msvc >/dev/null

npm install
npx tauri build --runner cargo-xwin --target x86_64-pc-windows-msvc --bundles nsis

T=src-tauri/target/x86_64-pc-windows-msvc/release
DIR=release/ClaudePet-Windows
rm -rf "$DIR" release/ClaudePet-Windows.zip
mkdir -p "$DIR"
cp "$(ls -t "$T"/bundle/nsis/*-setup.exe | head -1)" "$DIR/ClaudePet-Setup.exe"
cp "$T/claude-pet.exe" "$DIR/ClaudePet-portable.exe"
cp packaging/Update-Windows.bat "$DIR/"
cp packaging/HUONG-DAN-Windows.txt "$DIR/HUONG-DAN.txt"
(cd release && zip -rq ClaudePet-Windows.zip ClaudePet-Windows)
echo "Done -> $(pwd)/$DIR"
ls -lh "$DIR" release/ClaudePet-Windows.zip
