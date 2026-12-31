#!/bin/sh
# Revisa y compila trueno.blood a WebAssembly. Si faltan los datos, los baja y los empaqueta.
# Para verlo: python3 -m http.server, y abrir la carpeta en el navegador.
set -eu
cd "$(dirname "$0")"
blood check
blood test
blood lint
blood build trueno.root --emit cdylib --target wasm32-unknown-unknown -o trueno.wasm
[ -f rayos.txt ] || python3 datos.py
