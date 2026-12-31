# Tres días de tormenta

3.183.409 rayos reales, detectados por el satélite GOES-19 de la NOAA entre el 28 y el 30 de diciembre de 2026, movidos uno por uno con [Blood](https://github.com/anomalyco/blood) 0.0.28 compilado a WebAssembly.

- `trueno.blood`: descompresión, figuras, cuadro y consulta. `trueno_tests.blood`: pruebas.
- `gemelo.js`: el mismo cálculo en JavaScript, para compararlos en vivo.
- `motor.js`: un núcleo (Web Worker). `pagina.js`: scroll, cámara, color, sonido y controles.
- `datos.py`: baja y empaqueta los datos en `rayos.txt`, que no está en el repositorio (7,9 MB).
- `build.sh`: revisa, prueba, compila y, si faltan, baja los datos.

Se quitaron 110.861 detecciones fijas en pocos puntos del océano, muy probablemente ruido del sensor. Contornos: Natural Earth, vía world-atlas.
