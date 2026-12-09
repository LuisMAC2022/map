"use strict";

(() => {
  const id = new URLSearchParams(location.search).get("id");
  const report = document.querySelector("#report");
  const pending = "Aquí irán los resultados y el link a Colab.";
  const app = window.Calc3 = window.Calc3 || {};
  const catalog = Array.isArray(app.PROBLEMAS) ? app.PROBLEMAS : [];
  const labels = new Map(catalog.map(problem => [problem.id, problem.etiqueta]));
  const validIds = catalog.length ? [...labels.keys()] : ["agua", "basura", "estacionamiento", "fes_directo"];

  // propósito: crear un elemento con texto sin interpretar HTML.
  function node(tag, value) {
    const el = document.createElement(tag);
    if (value != null) el.textContent = value;
    return el;
  }

  // propósito: aceptar únicamente listas de registros para la ficha.
  function list(value) {
    return Array.isArray(value) ? value.filter(v => v && typeof v === "object") : [];
  }

  // propósito: obtener registros de un objeto de la entrega.
  function records(value) {
    return value && typeof value === "object" && !Array.isArray(value)
      ? Object.entries(value).filter(([, v]) => v && typeof v === "object") : [];
  }

  // propósito: agregar al informe un apartado con un encabezado.
  function section(title, ...children) {
    const el = node("section");
    el.append(node("h2", title));
    if (children.length) el.append(...children);
    else el.append(node("p", "Pendiente de entrega en esta sección."));
    report.append(el);
  }

  // propósito: mostrar énfasis y listas sin alterar el interior de las fórmulas.
  function markdown(source) {
    const div = node("div");
    const math = [];
    const protectedText = source.replace(/\$\$[\s\S]*?\$\$|\$[^$\n]+?\$/g, formula => {
      math.push(formula);
      return (formula.startsWith("$$") ? "\n\n" : "") + "\u0000" + (math.length - 1) + "\u0000" + (formula.startsWith("$$") ? "\n\n" : "");
    });
    // propósito: interpretar énfasis conservando las fórmulas protegidas.
    function inline(parent, text) {
      // propósito: restaurar las fórmulas después de formatear el texto.
      function restore(value) { return value.replace(/\u0000(\d+)\u0000/g, (_, n) => math[n] ?? ""); }
      for (const part of text.split(/(\*\*.+?\*\*)/g)) {
        parent.append(part.startsWith("**") && part.endsWith("**")
          ? node("strong", restore(part.slice(2, -2))) : restore(part));
      }
    }
    let block = null;
    for (const line of protectedText.split(/\r?\n/)) {
      if (!line.trim()) { block = null; continue; }
      const bullet = line.startsWith("- ");
      const tag = bullet ? "ul" : "p";
      if (block?.localName !== tag) { block = node(tag); div.append(block); }
      if (bullet) {
        const li = node("li"); inline(li, line.slice(2)); block.append(li);
      } else {
        if (block.hasChildNodes()) block.append(" ");
        inline(block, line.trim());
      }
    }
    return div;
  }

  // propósito: mostrar los resultados tabulados como tarjetas.
  function resultsCards(values) {
    const cards = node("div");
    cards.className = "cards";
    for (const item of values) {
      const card = node("article");
      card.append(node("b", item.nombre || "Nombre pendiente"), node("strong", [item.valor ?? "Valor pendiente", item.unidad].filter(v => v !== undefined).join(" ")), node("p", item.descripcion));
      cards.append(card);
    }
    return cards;
  }

  // propósito: mostrar las figuras disponibles con su pie.
  function figures(entries) {
    return entries.map(([, value]) => {
      const fig = node("figure");
      const path = typeof value.archivo === "string" ? value.archivo.split("/") : [];
      if (path.length && path.every(part => part && part !== "." && part !== "..")) {
        const img = node("img");
        img.alt = value.pie || "Figura de la entrega";
        img.onerror = () => img.replaceWith(node("p", "Archivo de figura pendiente."));
        img.src = "data/" + id + "/" + path.map(encodeURIComponent).join("/");
        fig.append(img);
      } else fig.append(node("p", "Archivo de figura pendiente."));
      fig.append(node("figcaption", value.pie || "Pie de figura pendiente."));
      return fig;
    });
  }

  // propósito: mostrar los datos y vincular sus referencias verificables.
  function dataTable(rows, references) {
    const wrap = node("div");
    wrap.className = "scroll";
    const table = node("table");
    const head = table.createTHead().insertRow();
    for (const title of ["Nombre", "Valor", "Unidad", "Fuente", "Nota"]) head.append(node("th", title));
    const body = table.createTBody();
    for (const item of rows) {
      const row = body.insertRow();
      for (const key of ["nombre", "valor", "unidad", "fuente", "nota"]) {
        const cell = row.insertCell();
        if (key === "fuente" && references.has(item.fuente)) {
          const link = node("a", item.fuente);
          link.href = "#ref-" + encodeURIComponent(item.fuente);
          cell.append(link);
        } else cell.textContent = item[key] ?? "Pendiente";
      }
    }
    wrap.append(table);
    return wrap;
  }

  // propósito: presentar una referencia y su estado de verificación.
  function reference([key, value]) {
    const p = node("p", value.apa || "Referencia APA pendiente.");
    p.id = "ref-" + key;
    if (typeof value.enlace === "string" && /^https?:\/\//i.test(value.enlace)) {
      const link = node("a", "Consultar fuente"); link.href = value.enlace; p.append(" ", link);
    }
    if (value.verificada !== true) p.append(" · Verificación pendiente");
    return p;
  }

  // propósito: mostrar el registro de uso de IA.
  function ai(item) {
    const record = node("dl");
    for (const [key, label] of Object.entries({herramienta:"Herramienta", paso:"Paso", prompt:"Prompt", verificacion:"Verificación"})) {
      record.append(node("dt", label), node("dd", item[key] || "Pendiente"));
    }
    return record;
  }

  // propósito: aplicar KaTeX si está disponible sin alterar el respaldo.
  function renderMath() {
    if (typeof renderMathInElement !== "function") return;
    renderMathInElement(report, { delimiters: [
      { left: "$$", right: "$$", display: true }, { left: "$", right: "$", display: false }
    ], throwOnError: false });
  }

  // propósito: mostrar el modelo como texto si no se puede formatear.
  function renderModel(source) {
    if (typeof markdown === "function") {
      try {
        return markdown(source);
      } catch (error) {
        console.warn("[calc3] problema: se mostrará el modelo sin formato.", error.message);
      }
    }
    return node("p", source);
  }

  // propósito: leer una ficha desde el Worker o por HTTP directo.
  async function cargarFicha(problemId) {
    if (typeof loadDeliveries === "function") {
      try {
        const data = await loadDeliveries([problemId]);
        if (Array.isArray(data?.[0])) return data[0][1];
      } catch (error) {
        console.warn("[calc3] problema: se usará la lectura directa.", error.message);
      }
    }
    const response = await fetch(`data/${encodeURIComponent(problemId)}/resultados.json`, { cache: "no-cache" });
    return response.ok ? response.json() : null;
  }

  // propósito: renderizar el plan de trabajo y su enlace a Colab si existe.
  function showPlan(problem, data) {
    section("Pregunta del problema", node("p", problem.pregunta));
    section("Modelo de Cálculo III", renderModel(data.modelo));
    section("Alcance y límites", node("p", data.plan.alcance));
    section("Entrega prevista", node("p", data.plan.entrega));
    if (typeof data.colab === "string" && /^https:\/\/colab\.research\.google\.com\//.test(data.colab)) {
      const link = node("a", "Abrir cuaderno en Google Colab");
      link.href = data.colab;
      const paragraph = node("p");
      paragraph.append(link);
      section("Resultados y Colab", paragraph);
    } else {
      section("Resultados y Colab", node("p", pending));
    }
    renderMath();
  }

  // propósito: cargar y mostrar únicamente la ficha solicitada.
  async function show() {
    if (!validIds.includes(id)) { report.textContent = "Elige un problema desde el mapa."; return; }
    const title = document.querySelector("#title");
    const label = labels.get(id) || id;
    if (title) title.textContent = label;
    if (id === "basura") {
      document.title = label + " | Cálculo 3";
      const mapLink = node("a", "Ver mapa de cafeterías y contenedores");
      mapLink.href = "mapa-pet.html";
      const mapNav = node("p");
      mapNav.append(mapLink);
      title?.parentElement?.after(mapNav);
    }
    const data = await cargarFicha(id);
    if (!data || typeof data !== "object") { report.textContent = pending; return; }
    report.replaceChildren();
    const problem = data.problema || {};
    if (title) title.textContent = problem.titulo || label;
    if (data.plan && typeof data.modelo === "string") { showPlan(problem, data); return; }
    section("Pregunta y autores", node("p", problem.pregunta || "Pregunta pendiente."), node("p", Array.isArray(problem.autores) && problem.autores.length ? "Autoría · " + problem.autores.join(", ") : "Autoría pendiente."));
    section("Modelo", ...(typeof data.modelo === "string" && data.modelo.trim() ? [renderModel(data.modelo)] : []));
    const results = list(data.resultados);
    section("Resultados", ...(results.length ? [resultsCards(results)] : []));
    section("Figuras", ...figures(records(data.figuras)));
    const refs = new Map(records(data.referencias));
    const rows = list(data.datos);
    section("Datos", ...(rows.length ? [dataTable(rows, refs)] : []));
    section("Conclusión", ...(data.conclusion ? [node("p", data.conclusion)] : []));
    section("Referencias en APA", ...[...refs].map(reference));
    section("Uso de IA", ...list(data.uso_ia).map(ai));
    renderMath();
  }
  if (typeof markdown === "function") app.markdown = markdown;

  // propósito: inicializar la ficha sin borrar el respaldo si la carga lanza un error.
  async function iniciarFicha() {
    if (!report) return;
    try {
      await show();
    } catch (error) {
      console.warn("[calc3] problema: no se pudo mostrar la ficha.", error.message);
    }
  }

  iniciarFicha();
})();
