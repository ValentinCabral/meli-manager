# Una vuelta por tu sangre

Prueba de motion graphics en [Blood](https://github.com/anomalyco/blood) 0.0.28, compilado a WebAssembly. No depende de meli-manager.

- `pulso.blood`: movimiento, física, color, pintura entre escenas, pulso y sonido.
- `pulso_tests.blood`: pruebas (`blood test`).
- `page.html`: textos, estilos, controles y shaders WebGL 2.
- `index.html`: generado por `build.sh`, con el `.wasm` incrustado. Se abre directo en el navegador.

Para compilar hacen falta `blood`, Clang 16+ y `wasm-ld`: `./build.sh`.
