# Mapa de Cálculo 3

Desde la raíz, ejecuta `python3 -m http.server` y abre el mapa en
`http://localhost:8000/`. Para capturar coordenadas usa `?coords=1`.

Descomprime `entrega_<id>.zip` dentro de `data/<id>/` y recarga. Los puntos del
problema de basura usan la categoría `Contenedores de PET`.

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

Desde **Supuestos y herramientas** en el mapa, selecciona **Crear mapa de puntos** para abrir
`herramientas/generador.html`. Puedes añadir puntos sobre el plano o escribir
sus coordenadas, y exportar la imagen PNG o los nombres y las coordenadas X/Y
en JSON. El enlace antiguo `generador.html` redirige a la nueva ubicación.

## Simulación de un día en Acatlán

La escena «Llegan los demás» conduce a **El campus en vivo** (`#contenido`).
El mapa es la vista general de la simulación: los botones de cámara cambian
el encuadre, no la hora ni el estado. Seleccionar un problema cambia solo
la capa visible; **Enfocar** lleva a la zona del modelo. Las fichas y Colab
siguen accesibles desde cada capa. Las URL antiguas `simulacion.html` y
`mapa-pet.html` llevan a la vista unificada; la segunda preselecciona PET.

La película y la simulación comparten las cuatro entradas de
`data/simulacion/entradas.json` (dos de peatones y dos de autos, invisibles)
y las cafeterías de `data/basura/cafeterias.json`. PET muestra el escenario
de referencia de `data/basura/contenedores.json` o el propuesto. Las tasas, rutas y
ubicaciones propuestas son ilustrativas, no mediciones.

## Migrar a otro repositorio

Copia el contenido de esta rama, sin la carpeta `.git`. Para no llevar el
historial ni los archivos archivados del repositorio original, descarga el
ZIP de la rama o exporta un ZIP con este comando:

```sh
git archive --format=zip -o acatlan-sitio.zip dot/migracion
```

Coloca los archivos extraídos (incluido `index.html`) en la raíz del
repositorio de destino. Si usas GitHub Pages, configura ese repositorio para
publicar desde la raíz de la rama que elijas. No hay compilación ni dependencias
que instalar. Conserva `data/`, `herramientas/`, el SVG del campus y
`vendor/katex/`: el sitio los usa para la simulación, el generador y las fórmulas.

El sitio usa rutas relativas y funciona tanto en la raíz de un dominio como
bajo el nombre del repositorio. Se conservan los enlaces a las antiguas rutas
del generador, la simulación y el mapa PET; los proyectos archivados no se copian.
