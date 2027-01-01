#!/bin/sh
# Compila pulso.blood a WebAssembly y lo incrusta en page.html -> index.html
set -eu
cd "$(dirname "$0")"
blood check
blood test
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
blood build pulso.root --emit cdylib --target wasm32-unknown-unknown -o "$tmp/pulso.wasm"
python3 - "$tmp/pulso.wasm" <<'PY'
import base64, sys
wasm = base64.b64encode(open(sys.argv[1], "rb").read()).decode()
page = open("page.html", encoding="utf-8").read()
open("index.html", "w", encoding="utf-8").write(page.replace("%%WASM%%", wasm))
print(f"index.html listo ({len(wasm) * 3 // 4} bytes de wasm)")
PY
