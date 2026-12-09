# Funciones protegidas

Inventario generado por `python3 herramientas/generar_manifiesto.py`.

| Archivo | Función | Propósito | Qué se rompe si falta | Respaldo |
| --- | --- | --- | --- | --- |
| `coords.js` | `iniciarModuloCoordenadas` | Acota el modo de coordenadas y espera al plano si aún no está listo. | No se captura o copia la posición. | El mapa y los enlaces de los problemas siguen disponibles. |
| `coords.js` | `setupCoordinates` | Conecta los controles al SVG y permite copiar la posición capturada. | No se captura o copia la posición. | El mapa y los enlaces de los problemas siguen disponibles. |
| `coords.js` | `connect` | Habilita la captura sin propagar fallos iniciales a otros módulos. | No se captura o copia la posición. | El mapa y los enlaces de los problemas siguen disponibles. |
| `entregas.js` | `loadDeliveriesDirect` | leer entregas en el hilo principal sin depender del Worker. | No se consulta la entrega desde el cargador compartido. | Los módulos activos pueden consultar el JSON por fetch directo. |
| `entregas.js` | `loadDeliveries` | leer entregas en el Worker y recurrir a fetch directo si falla. | No se consulta la entrega desde el cargador compartido. | Los módulos activos pueden consultar el JSON por fetch directo. |
| `mapa.js` | `iniciarModuloMapa` | Aísla el estado y arranca el módulo del plano. | No se dibujan el plano o sus marcadores. | El panel es independiente y contiene los enlaces. |
| `mapa.js` | `useGrayBackground` | Oculta los rellenos casi blancos para dejar ver el fondo gris. | No se dibujan el plano o sus marcadores. | El panel es independiente y contiene los enlaces. |
| `mapa.js` | `matches` | Indica si el punto pertenece al filtro activo. | No se dibujan el plano o sus marcadores. | El panel es independiente y contiene los enlaces. |
| `mapa.js` | `selectPoint` | Notifica la selección o abre la ficha si el panel no está disponible. | No se dibujan el plano o sus marcadores. | El panel es independiente y contiene los enlaces. |
| `mapa.js` | `renderMarkers` | Dibuja los marcadores visibles y conserva el área táctil en móvil. | No se dibujan el plano o sus marcadores. | El panel es independiente y contiene los enlaces. |
| `mapa.js` | `applyFilter` | Sincroniza el filtro con el panel y limpia selecciones ocultas. | No se dibujan el plano o sus marcadores. | El panel es independiente y contiene los enlaces. |
| `mapa.js` | `applySelection` | Resalta el punto seleccionado desde el plano o desde la lista. | No se dibujan el plano o sus marcadores. | El panel es independiente y contiene los enlaces. |
| `mapa.js` | `startMap` | Carga el plano y los puntos, y anuncia que se pueden tomar coordenadas. | No se dibujan el plano o sus marcadores. | El panel es independiente y contiene los enlaces. |
| `mapa.js` | `mapError` | Conserva el aviso del plano sin afectar la lista de problemas. | No se dibujan el plano o sus marcadores. | El panel es independiente y contiene los enlaces. |
| `nucleo.js` | `escapeHTML` | escapar texto que se insertará en HTML. | No se escapa HTML con el núcleo. | El sitio construye sus textos con nodos DOM; la prueba de contrato avisa si falta. |
| `nucleo.js` | `isNearWhite` | reconocer colores hexadecimales casi blancos del plano. | No se identifican rellenos casi blancos. | El mapa puede conservar los rellenos originales. |
| `nucleo.js` | `ensureViewBox` | crear un viewBox desde las dimensiones cuando el SVG no lo trae. | No se completa el viewBox de un SVG sin él. | mapa.js calcula el viewBox a partir de las dimensiones si falta la utilidad. |
| `panel.js` | `iniciarModuloPanel` | Aísla el estado y arranca el panel sin depender del plano. | No se generan filtros, lista o ficha rápida. | La lista estática y la navegación directa de los marcadores siguen disponibles. |
| `panel.js` | `matches` | Indica si el punto pertenece al filtro activo. | No se generan filtros, lista o ficha rápida. | La lista estática y la navegación directa de los marcadores siguen disponibles. |
| `panel.js` | `selectCategory` | Selecciona una categoría, actualiza la lista y avisa al plano. | No se generan filtros, lista o ficha rápida. | La lista estática y la navegación directa de los marcadores siguen disponibles. |
| `panel.js` | `renderFilters` | Construye los botones de filtro con su color y estado inicial. | No se generan filtros, lista o ficha rápida. | La lista estática y la navegación directa de los marcadores siguen disponibles. |
| `panel.js` | `renderResults` | Reemplaza la lista estática por las tarjetas de los puntos visibles. | No se generan filtros, lista o ficha rápida. | La lista estática y la navegación directa de los marcadores siguen disponibles. |
| `panel.js` | `selectPoint` | Muestra la ficha breve y enfoca su enlace en el modo normal. | No se generan filtros, lista o ficha rápida. | La lista estática y la navegación directa de los marcadores siguen disponibles. |
| `panel.js` | `startPanel` | Carga los puntos sin esperar el plano y habilita la interacción. | No se generan filtros, lista o ficha rápida. | La lista estática y la navegación directa de los marcadores siguen disponibles. |
| `panel.js` | `panelError` | Advierte de un problema del panel sin detener los marcadores. | No se generan filtros, lista o ficha rápida. | La lista estática y la navegación directa de los marcadores siguen disponibles. |
| `problema.js` | `node` | crear un elemento con texto sin interpretar HTML. | No se genera la ficha. | La ficha deja visible el respaldo estático. |
| `problema.js` | `list` | aceptar únicamente listas de registros para la ficha. | No se genera la ficha. | La ficha deja visible el respaldo estático. |
| `problema.js` | `records` | obtener registros de un objeto de la entrega. | No se genera la ficha. | La ficha deja visible el respaldo estático. |
| `problema.js` | `section` | agregar al informe un apartado con un encabezado. | No se genera la ficha. | La ficha deja visible el respaldo estático. |
| `problema.js` | `markdown` | mostrar énfasis y listas sin alterar el interior de las fórmulas. | No se interpreta el formato ligero del modelo. | La ficha muestra el texto plano del modelo. |
| `problema.js` | `inline` | interpretar énfasis conservando las fórmulas protegidas. | No se genera la ficha. | La ficha deja visible el respaldo estático. |
| `problema.js` | `restore` | restaurar las fórmulas después de formatear el texto. | No se genera la ficha. | La ficha deja visible el respaldo estático. |
| `problema.js` | `resultsCards` | mostrar los resultados tabulados como tarjetas. | No se genera la ficha. | La ficha deja visible el respaldo estático. |
| `problema.js` | `figures` | mostrar las figuras disponibles con su pie. | No se genera la ficha. | La ficha deja visible el respaldo estático. |
| `problema.js` | `dataTable` | mostrar los datos y vincular sus referencias verificables. | No se genera la ficha. | La ficha deja visible el respaldo estático. |
| `problema.js` | `reference` | presentar una referencia y su estado de verificación. | No se genera la ficha. | La ficha deja visible el respaldo estático. |
| `problema.js` | `ai` | mostrar el registro de uso de IA. | No se genera la ficha. | La ficha deja visible el respaldo estático. |
| `problema.js` | `renderMath` | aplicar KaTeX si está disponible sin alterar el respaldo. | No se componen las fórmulas. | El LaTeX crudo sigue visible. |
| `problema.js` | `renderModel` | mostrar el modelo como texto si no se puede formatear. | No se genera la ficha. | La ficha deja visible el respaldo estático. |
| `problema.js` | `cargarFicha` | leer una ficha desde el Worker o por HTTP directo. | No se genera la ficha. | La ficha deja visible el respaldo estático. |
| `problema.js` | `showPlan` | renderizar el plan de trabajo y su enlace a Colab si existe. | No se genera la ficha. | La ficha deja visible el respaldo estático. |
| `problema.js` | `show` | cargar y mostrar únicamente la ficha solicitada. | No se genera la ficha. | La ficha deja visible el respaldo estático. |
| `problema.js` | `iniciarFicha` | inicializar la ficha sin borrar el respaldo si la carga lanza un error. | No se genera la ficha. | La ficha deja visible el respaldo estático. |
| `puntos.js` | `normalizarPuntos` | validar categorías y coordenadas, aplicar entregas y deduplicar por identificador. | No se comparte la carga ni la normalización de puntos. | El mapa y el panel conservan sus puntos de respaldo cuando corresponda. |
| `puntos.js` | `add` | registrar solo puntos válidos del problema correspondiente. | No se comparte la carga ni la normalización de puntos. | El mapa y el panel conservan sus puntos de respaldo cuando corresponda. |
| `puntos.js` | `cargarBase` | usar el catálogo cuando el archivo de puntos falte o esté dañado. | No se comparte la carga ni la normalización de puntos. | El mapa y el panel conservan sus puntos de respaldo cuando corresponda. |
| `puntos.js` | `cargarEntregas` | obtener las entregas con la carga habitual o con fetch local. | No se comparte la carga ni la normalización de puntos. | El mapa y el panel conservan sus puntos de respaldo cuando corresponda. |
| `puntos.js` | `cargarPuntos` | compartir una sola carga de puntos entre mapa y panel. | No se comparte la carga ni la normalización de puntos. | El mapa y el panel conservan sus puntos de respaldo cuando corresponda. |
| `verificar.js` | `nodo` | crea un nodo de diagnóstico sin interpretar texto como HTML. | No se ejecuta el diagnóstico web. | Usa herramientas/reparar.py o Git. |
| `verificar.js` | `partirLineas` | divide el texto en líneas, conservando sus terminadores originales. | No se ejecuta el diagnóstico web. | Usa herramientas/reparar.py o Git. |
| `verificar.js` | `sha256` | calcula SHA-256 del archivo sin depender de crypto.subtle. | No se ejecuta el diagnóstico web. | Usa herramientas/reparar.py o Git. |
| `verificar.js` | `bloquesCambio` | encuentra bloques de cambios con la subsecuencia común más larga. | No se ejecuta el diagnóstico web. | Usa herramientas/reparar.py o Git. |
| `verificar.js` | `funcionEn` | encuentra la función más interna a la que pertenece una línea original. | No se ejecuta el diagnóstico web. | Usa herramientas/reparar.py o Git. |
| `verificar.js` | `explicarCambios` | describe rangos borrados, cambiados e inserciones sin numerar de nuevo el original. | No se ejecuta el diagnóstico web. | Usa herramientas/reparar.py o Git. |
| `verificar.js` | `funcionesFaltantes` | indica las declaraciones que ya no aparecen y conserva su propósito. | No se ejecuta el diagnóstico web. | Usa herramientas/reparar.py o Git. |
| `verificar.js` | `examinar` | compara texto original o, para el plano, tamaño y huella SHA-256. | No se ejecuta el diagnóstico web. | Usa herramientas/reparar.py o Git. |
| `verificar.js` | `descargar` | descarga el texto del respaldo con el nombre de archivo original. | No se ejecuta el diagnóstico web. | Usa herramientas/reparar.py o Git. |
| `verificar.js` | `mostrarArchivo` | expone el resultado del archivo y su acción de recuperación. | No se ejecuta el diagnóstico web. | Usa herramientas/reparar.py o Git. |
| `verificar.js` | `igual` | comprueba una condición y explica los valores que no coinciden. | No se ejecuta el diagnóstico web. | Usa herramientas/reparar.py o Git. |
| `verificar.js` | `pruebaEscape` | verifica el escape de todos los caracteres sensibles del ejemplo. | No se ejecuta el diagnóstico web. | Usa herramientas/reparar.py o Git. |
| `verificar.js` | `pruebaBlanco` | verifica el umbral con blancos hexadecimales y entradas rechazadas. | No se ejecuta el diagnóstico web. | Usa herramientas/reparar.py o Git. |
| `verificar.js` | `pruebaVista` | comprueba que se añade un viewBox ausente sin cambiar el que ya existe. | No se ejecuta el diagnóstico web. | Usa herramientas/reparar.py o Git. |
| `verificar.js` | `pruebaPuntos` | verifica categorías, coordenadas, autoría de la entrega y deduplicación. | No se ejecuta el diagnóstico web. | Usa herramientas/reparar.py o Git. |
| `verificar.js` | `pruebaMarkdown` | comprueba que el Markdown preserva símbolos dentro del LaTeX. | No se ejecuta el diagnóstico web. | Usa herramientas/reparar.py o Git. |
| `verificar.js` | `probarContratos` | ejecuta todos los contratos aun si alguna función no pudo cargarse. | No se ejecuta el diagnóstico web. | Usa herramientas/reparar.py o Git. |
| `verificar.js` | `iniciarVerificacion` | carga el manifiesto y muestra el diagnóstico independiente de archivos y funciones. | No se ejecuta el diagnóstico web. | Usa herramientas/reparar.py o Git. |
