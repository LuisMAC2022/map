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

## Verificar y reparar

1. Sirve la raíz con `python3 -m http.server` y abre
   `http://localhost:8000/verificar.html`. La página compara los archivos con el
   manifiesto, muestra líneas originales ausentes o modificadas, y ejecuta los
   contratos de las funciones. Puedes descargar la copia reparada de cada
   archivo de texto sin sobrescribir nada.
2. Desde la raíz, ejecuta `python3 herramientas/reparar.py` para revisar las
   diferencias. Solo `python3 herramientas/reparar.py --reparar` reemplaza
   archivos y comprueba sus SHA-256. Revisa primero el reporte para no perder
   cambios intencionales.
3. Si falta el manifiesto, usa `git diff` para revisar y
   `git restore -- <ruta>` para recuperar un archivo versionado. El plano SVG
   solo tiene huella y tamaño en el manifiesto: se verifica, pero se restaura
   desde Git, no desde el sitio.
4. Después de cada cambio intencional y ya verificado, ejecuta
   `python3 herramientas/generar_manifiesto.py` y guarda en el commit el
   manifiesto y el catálogo `FUNCIONES.md` actualizados. No regeneres el
   manifiesto sobre una copia dañada.
