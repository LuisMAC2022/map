# Aceptación de la rama resiliencia

Base: `main` en `c95cae1`, actualizado desde `portada-cinematografica` antes de
crear esta rama. Pruebas ejecutadas con Chrome Headless y
`python3 -m http.server`. Cada caso de borrado usó una copia limpia e
independiente. Nada se borró del repositorio.

| Caso | Resultado observado | Estado |
| --- | --- | --- |
| 1. Sitio intacto | Cinco PNG idénticos byte a byte frente a la base: portada, mapa, panel, ficha de agua y panel de coordenadas. Sin errores de consola; 19 archivos y 5 contratos OK. En `?coords=1` capturé AG-01 en (480.95, 347.84). | OK |
| 2. Sin `mapa_vectorizado.svg` | Aviso en el área del mapa. El filtro redujo la lista a una tarjeta; su ficha rápida y su enlace funcionaron. | OK |
| 3. Sin `puntos.json` | Aparecieron los cuatro puntos de respaldo: AG-01, BP-01, E-01 y F-01. | OK |
| 4. Sin `lector.js` | Se observaron los cuatro JSON solicitados mediante fetch directo; la ficha de agua mostró su plan y el enlace a Colab. | OK |
| 5. Sin `entregas.js` ni `lector.js` | Cuatro marcadores y ficha de agua con sus cinco secciones y enlace a Colab. | OK |
| 6. Sin `vendor/katex/` | La ficha conservó las cinco secciones y mostró la fórmula `$xy$` como LaTeX crudo. | OK |
| 7. Sin `mapa.js` | Las cuatro tarjetas del panel siguieron activas; seleccionar una y pulsar su enlace abrió la ficha. | OK |
| 8. Sin `panel.js` | Los cuatro marcadores aparecieron; pulsar AG-01 abrió directamente la ficha de agua. | OK |
| 9. Sin archivos `.js` | El índice mostró cuatro enlaces a fichas; las fichas mostraron cuatro enlaces al JSON original. | OK |
| 10. Sin tres líneas de `panel.js` | El mapa siguió activo y el panel conservó su lista estática. El verificador señaló las líneas originales 64–66 dentro de `renderResults`. `reparar.py --reparar` restauró el archivo byte a byte y coincidió el SHA-256. | OK |
| 11. Sin `isNearWhite` | El verificador señaló la función faltante en `nucleo.js` y su propósito. Su contrato mostró «Función no disponible» y los otros cuatro pasaron. | OK |

Las capturas se compararon en un navegador de 1366 × 900, con movimiento
reducido y la apertura estabilizada. Prefijos SHA-256 de cada par:
`6b0c00bf4cb6`, `a97bfe8d6362`, `ad0aa0472c25`, `f865c0826fd6` y `853e992ca0e4`.
El SHA-256 restaurado de `panel.js` fue
`d018c77a8591522a38fabcfe624f5d9c169c1c7a15f09ce0f95b5e80fab86cba`.

También se comprobó que la descarga desde el verificador contiene los mismos
bytes que el respaldo y que, sin manifiesto, se muestran las instrucciones de Git.

## Archivos

- **Modificados:** `index.html`, `problema.html`, `problema.js`, `entregas.js`,
  `LEEME.md`.
- **Creados:** `nucleo.js`, `puntos.js`, `mapa.js`, `panel.js`, `coords.js`,
  `verificar.html`, `verificar.js`, `herramientas/generar_manifiesto.py`,
  `herramientas/reparar.py`, `respaldo/manifiesto.json`, `FUNCIONES.md` y este
  informe.
- **Sin cambios:** `legacy/`, `vendor/`, `mapa_vectorizado.svg` y `data/`.

El plano SVG, como se pidió, solo tiene tamaño y SHA-256 en el manifiesto:
se detecta si falta o cambia, pero no se descarga ni se repone desde el
respaldo. Se recupera con `git restore -- mapa_vectorizado.svg`.
