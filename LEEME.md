# Mapa de Cálculo 3

Desde la raíz, ejecuta `python3 -m http.server` y abre el mapa en
`http://localhost:8000/`. Para capturar coordenadas usa `?coords=1`.

Descomprime `entrega_<id>.zip` dentro de `data/<id>/` y recarga. Los puntos del
problema de basura usan la categoría `Contenedores de PET`. El mapa base se comparte con los
proyectos archivados en `legacy/`.

Las fichas iniciales de agua, PET y estacionamiento describen el plan de
trabajo. La entrega final sustituye el `resultados.json` de su carpeta.

## Presentación

La portada es una película corta sobre el mapa: un día en el campus, con un
problema por escena (parada, estacionamiento, botella, charco) y al final la
simulación completa. Se avanza deslizando o, para proyectar, con las flechas,
espacio o AvPág; `F` activa la pantalla completa. En la escena final, tocar el
mapa hace llegar a alguien más.

- `escenas.js`: hora, título, texto y color de cada escena (compartido con las
  páginas de problema).
- `pelicula.js`: cámara, luz, niebla, lluvia y personajes. Los títulos de
  apertura cubren la carga del mapa y las entregas; si algo falla, la historia
  sigue con los textos de respaldo.
- `capas.js`: en cada `problema.html`, cuatro capas que van de la idea (con un
  juguete interactivo de números ilustrativos) a la fórmula, su justificación
  y sus supuestos.

## Herramientas

Desde el panel del mapa, selecciona **Crear mapa de puntos** para abrir
`herramientas/generador.html`. Puedes añadir puntos sobre el plano o escribir
sus coordenadas, y exportar la imagen PNG o los nombres y las coordenadas X/Y
en JSON. El enlace antiguo `generador.html` redirige a la nueva ubicación.

## Simulación de un día en Acatlán

La escena «Llegan los demás» enlaza a `simulacion.html`: reloj, flujos
peatonales y vehiculares, estacionamiento, PET y lluvia. La película y la
simulación comparten las cuatro entradas de `data/simulacion/entradas.json`
(dos para peatones y dos para autos, sin marcadores ni etiquetas) y las
cafeterías de `data/basura/cafeterias.json`. El panel interactivo usa los
contenedores de referencia de `legacy/puntos.json`. Las tasas, rutas
aproximadas y ubicaciones propuestas son ilustrativas, no mediciones.
