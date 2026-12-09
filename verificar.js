(() => {
  "use strict";
  const base = document.querySelector("#estado");
  const filas = document.querySelector("#archivos");
  const contratos = document.querySelector("#contratos");
  if (!base || !filas || !contratos) return;

  // propósito: crea un nodo de diagnóstico sin interpretar texto como HTML.
  function nodo(tag, texto) {
    const elemento = document.createElement(tag);
    if (texto !== undefined) elemento.textContent = texto;
    return elemento;
  }

  // propósito: divide el texto en líneas, conservando sus terminadores originales.
  function partirLineas(texto) {
    return texto.match(/[^\n]*\n|[^\n]+$/g) || [];
  }

  // propósito: calcula SHA-256 del archivo sin depender de crypto.subtle.
  function sha256(bytes) {
    const k = Uint32Array.of(
      0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
      0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
      0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
      0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
      0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
      0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
      0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
      0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
    );
    const hash = Uint32Array.of(0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19);
    const datos = new Uint8Array(Math.ceil((bytes.length + 9) / 64) * 64);
    datos.set(bytes);
    datos[bytes.length] = 128;
    const bloque = new DataView(datos.buffer);
    bloque.setUint32(datos.length - 8, Math.floor(bytes.length / 0x20000000));
    bloque.setUint32(datos.length - 4, bytes.length * 8);
    const w = new Uint32Array(64);
    const rotar = (n, bits) => (n >>> bits) | (n << (32 - bits));

    for (let pos = 0; pos < datos.length; pos += 64) {
      for (let i = 0; i < 16; i++) w[i] = bloque.getUint32(pos + i * 4);
      for (let i = 16; i < 64; i++) {
        const x = w[i - 15], y = w[i - 2];
        const s0 = rotar(x, 7) ^ rotar(x, 18) ^ (x >>> 3);
        const s1 = rotar(y, 17) ^ rotar(y, 19) ^ (y >>> 10);
        w[i] = w[i - 16] + s0 + w[i - 7] + s1;
      }
      let [a, b, c, d, e, f, g, h] = hash;
      for (let i = 0; i < 64; i++) {
        const s1 = rotar(e, 6) ^ rotar(e, 11) ^ rotar(e, 25);
        const ch = (e & f) ^ (~e & g);
        const t1 = h + s1 + ch + k[i] + w[i];
        const s0 = rotar(a, 2) ^ rotar(a, 13) ^ rotar(a, 22);
        const mayoria = (a & b) ^ (a & c) ^ (b & c);
        h = g; g = f; f = e; e = (d + t1) >>> 0;
        d = c; c = b; b = a; a = (t1 + s0 + mayoria) >>> 0;
      }
      [a, b, c, d, e, f, g, h].forEach((valor, i) => { hash[i] += valor; });
    }
    return Array.from(hash, valor => valor.toString(16).padStart(8, "0")).join("");
  }

  // propósito: encuentra bloques de cambios con la subsecuencia común más larga.
  function bloquesCambio(antes, despues) {
    const m = antes.length, n = despues.length;
    const lcs = Array.from({ length: m + 1 }, () => new Uint32Array(n + 1));
    for (let i = m - 1; i >= 0; i--) {
      for (let j = n - 1; j >= 0; j--) {
        lcs[i][j] = antes[i] === despues[j] ? lcs[i + 1][j + 1] + 1
          : Math.max(lcs[i + 1][j], lcs[i][j + 1]);
      }
    }
    const bloques = [];
    let i = 0, j = 0;
    while (i < m || j < n) {
      if (i < m && j < n && antes[i] === despues[j]) {
        i++; j++;
        continue;
      }
      const inicio = i + 1, desde = j;
      while ((i < m || j < n) && (i === m || j === n || antes[i] !== despues[j])) {
        if (i < m && (j === n || lcs[i + 1][j] >= lcs[i][j + 1])) i++;
        else j++;
      }
      bloques.push({ inicio, fin: i, agregadas: despues.slice(desde, j) });
    }
    return bloques;
  }

  // propósito: encuentra la función más interna a la que pertenece una línea original.
  function funcionEn(funciones, linea) {
    return funciones.reduce((actual, funcion) => {
      if (funcion.linea <= linea && linea <= funcion.fin && (!actual || funcion.linea >= actual.linea)) return funcion;
      return actual;
    }, null);
  }

  // propósito: describe rangos borrados, cambiados e inserciones sin numerar de nuevo el original.
  function explicarCambios(entrada, texto) {
    const cambios = [];
    for (const bloque of bloquesCambio(entrada.lineas, partirLineas(texto))) {
      if (bloque.fin < bloque.inicio) {
        cambios.push(entrada.ruta + " · inserción antes de la línea original " + bloque.inicio);
        continue;
      }
      let principio = bloque.inicio;
      while (principio <= bloque.fin) {
        const funcion = funcionEn(entrada.funciones, principio);
        let fin = principio;
        while (fin < bloque.fin && funcionEn(entrada.funciones, fin + 1) === funcion) fin++;
        const rango = principio === fin ? "línea " + principio : "líneas " + principio + "–" + fin;
        const cambio = bloque.agregadas.length ? "cambiadas" : "faltan";
        const tipo = principio === fin ? (bloque.agregadas.length ? "cambiada" : "falta") : cambio;
        cambios.push(entrada.ruta + " · " + rango + " " + tipo + (funcion ? " · dentro de " + funcion.nombre : ""));
        principio = fin + 1;
      }
    }
    return cambios;
  }

  // propósito: indica las declaraciones que ya no aparecen y conserva su propósito.
  function funcionesFaltantes(entrada, texto) {
    const declaraciones = new Map();
    for (const coincidencia of texto.matchAll(/^[\t ]*(?:\(\s*|[\w$.]+\s*=\s*)?(?:async\s+)?function\s+(\w+)\s*\(/gm)) {
      const nombre = coincidencia[1];
      declaraciones.set(nombre, (declaraciones.get(nombre) || 0) + 1);
    }
    return entrada.funciones.filter(funcion => {
      const restantes = declaraciones.get(funcion.nombre) || 0;
      if (restantes) declaraciones.set(funcion.nombre, restantes - 1);
      return !restantes;
    }).map(funcion => "Función faltante: " + funcion.nombre + " · propósito: " + funcion.proposito);
  }

  // propósito: compara texto original o, para el plano, tamaño y huella SHA-256.
  async function examinar(entrada) {
    try {
      const respuesta = await fetch(entrada.ruta, { cache: "no-store" });
      if (!respuesta.ok) throw new Error("HTTP " + respuesta.status);
      const bytes = new Uint8Array(await respuesta.arrayBuffer());
      if (!entrada.lineas) {
        return bytes.length === entrada.tamano && sha256(bytes) === entrada.sha256
          ? { estado: "OK", detalle: [] } : { estado: "modificado", detalle: ["Cambió el tamaño o SHA-256 del plano."] };
      }
      const texto = new TextDecoder("utf-8", { ignoreBOM: true }).decode(bytes);
      return texto === entrada.lineas.join("")
        ? { estado: "OK", detalle: [] }
        : { estado: "modificado", detalle: [...explicarCambios(entrada, texto), ...funcionesFaltantes(entrada, texto)] };
    } catch (error) {
      return { estado: "falta", detalle: ["No se pudo leer: " + error.message, ...(entrada.funciones ? funcionesFaltantes(entrada, "") : [])] };
    }
  }

  // propósito: descarga el texto del respaldo con el nombre de archivo original.
  function descargar(entrada) {
    const url = URL.createObjectURL(new Blob(entrada.lineas, { type: "application/octet-stream" }));
    const enlace = nodo("a");
    enlace.href = url;
    enlace.download = entrada.ruta.split("/").at(-1);
    enlace.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }

  // propósito: expone el resultado del archivo y su acción de recuperación.
  function mostrarArchivo(entrada, prueba) {
    const fila = nodo("tr");
    fila.dataset.ruta = entrada.ruta;
    fila.dataset.estado = prueba.estado;
    const ruta = nodo("th", entrada.ruta);
    ruta.scope = "row";
    const detalles = nodo("td");
    if (prueba.detalle.length) {
      const lista = nodo("ul");
      lista.append(...prueba.detalle.map(texto => nodo("li", texto)));
      detalles.append(lista);
    }
    if (entrada.lineas) {
      const boton = nodo("button", "Descargar versión reparada");
      boton.type = "button";
      boton.setAttribute("aria-label", "Descargar versión reparada de " + entrada.ruta);
      boton.addEventListener("click", () => descargar(entrada));
      detalles.append(boton);
    } else {
      detalles.append(nodo("p", "Solo se conserva el hash. Recupera el plano con git restore."));
    }
    fila.append(ruta, nodo("td", prueba.estado), detalles);
    filas.append(fila);
  }

  // propósito: comprueba una condición y explica los valores que no coinciden.
  function igual(actual, esperado) {
    if (JSON.stringify(actual) !== JSON.stringify(esperado)) {
      throw new Error("Se esperaba " + JSON.stringify(esperado) + "; se obtuvo " + JSON.stringify(actual) + ".");
    }
  }

  // propósito: verifica el escape de todos los caracteres sensibles del ejemplo.
  function pruebaEscape(fn) {
    igual(fn(`<a href="x">'&`), "&lt;a href=&quot;x&quot;&gt;&#39;&amp;");
  }

  // propósito: verifica el umbral con blancos hexadecimales y entradas rechazadas.
  function pruebaBlanco(fn) {
    igual(["#ffffff", "#FAFAFA", "#f7ffff", "white"].map(color => fn(color)), [true, true, false, false]);
  }

  // propósito: comprueba que se añade un viewBox ausente sin cambiar el que ya existe.
  function pruebaVista(fn) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("width", "10");
    svg.setAttribute("height", "20");
    fn(svg);
    igual(svg.getAttribute("viewBox"), "0 0 10 20");
    svg.setAttribute("viewBox", "1 2 3 4");
    fn(svg);
    igual(svg.getAttribute("viewBox"), "1 2 3 4");
  }

  // propósito: verifica categorías, coordenadas, autoría de la entrega y deduplicación.
  function pruebaPuntos(fn) {
    const categoria = window.Calc3?.PROBLEMAS?.find(item => item.id === "agua")?.etiqueta || "Agua estancada";
    const punto = { id: "valido", nombre: "Prueba", categoria, x: 5, y: 10 };
    const registros = [
      punto, { ...punto, id: "desconocida", categoria: "No existe" },
      { ...punto, id: "infinito", x: Infinity }, { ...punto, x: 7 },
    ];
    const entregas = [
      ["basura", { puntos_mapa: [{ ...punto, id: "ajeno" }] }],
      ["agua", { puntos_mapa: [{ ...punto, id: "propio" }] }],
    ];
    igual(fn(registros, entregas).map(item => [item.id, item.x]), [["valido", 7], ["propio", 5]]);
  }

  // propósito: comprueba que el Markdown preserva símbolos dentro del LaTeX.
  function pruebaMarkdown(fn) {
    const resultado = fn("**a** $x*y$\n- b");
    igual(resultado.querySelector("strong")?.textContent, "a");
    igual(resultado.textContent.includes("$x*y$"), true);
    igual(resultado.querySelector("ul > li")?.textContent, "b");
  }

  // propósito: ejecuta todos los contratos aun si alguna función no pudo cargarse.
  function probarContratos() {
    const pruebas = {
      escapeHTML: pruebaEscape, isNearWhite: pruebaBlanco, ensureViewBox: pruebaVista,
      normalizarPuntos: pruebaPuntos, markdown: pruebaMarkdown,
    };
    for (const [nombre, prueba] of Object.entries(pruebas)) {
      const elemento = nodo("li");
      elemento.dataset.contrato = nombre;
      try {
        const funcion = window.Calc3?.[nombre];
        if (typeof funcion !== "function") throw new Error("Función no disponible.");
        prueba(funcion);
        elemento.dataset.resultado = "OK";
        elemento.textContent = nombre + " · OK";
      } catch (error) {
        elemento.dataset.resultado = "fallo";
        elemento.textContent = nombre + " · fallo: " + error.message;
      }
      contratos.append(elemento);
    }
  }

  // propósito: carga el manifiesto y muestra el diagnóstico independiente de archivos y funciones.
  async function iniciarVerificacion() {
    probarContratos();
    try {
      const respuesta = await fetch("respaldo/manifiesto.json", { cache: "no-store" });
      if (!respuesta.ok) throw new Error("No se pudo leer el manifiesto.");
      const manifiesto = await respuesta.json();
      if (manifiesto.version !== 1 || !Array.isArray(manifiesto.archivos)) throw new Error("Formato de manifiesto no válido.");
      const resultados = await Promise.all(manifiesto.archivos.map(examinar));
      manifiesto.archivos.forEach((entrada, indice) => mostrarArchivo(entrada, resultados[indice]));
      const sanos = resultados.filter(prueba => prueba.estado === "OK").length;
      base.textContent = sanos + " de " + resultados.length + " archivos coinciden con el respaldo.";
    } catch {
      base.textContent = "El manifiesto falta o no se puede leer. Usa git diff y git restore.";
    }
    base.dataset.finalizado = "true";
  }

  iniciarVerificacion();
})();
