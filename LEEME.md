# Mapa de Cálculo 3

Desde la raíz, ejecuta `python3 -m http.server` y abre el mapa en
`http://localhost:8000/`. Para capturar coordenadas usa `?coords=1`.

Descomprime `entrega_<id>.zip` dentro de `data/<id>/` y recarga. Los puntos del
problema de basura usan la categoría `Contenedores de PET`. El mapa base se comparte con los
proyectos archivados en `legacy/`.

Las fichas iniciales de agua, PET y estacionamiento describen el plan de
trabajo. La entrega final sustituye el `resultados.json` de su carpeta.

## Exportar un mapa de puntos

En `generador.html`, **Descargar mapa PNG** genera la imagen con la leyenda y
**Descargar puntos JSON** guarda los nombres y coordenadas `x`, `y` en el mismo
orden. El JSON incluye las dimensiones del plano, sin la leyenda: el origen
es la esquina superior izquierda, X crece a la derecha e Y hacia abajo.
