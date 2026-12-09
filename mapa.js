"use strict";

// propósito: Aísla el estado y arranca el módulo del plano.
(function iniciarModuloMapa() {
  const calc = window.Calc3;
  const stage = document.querySelector("#contenido");
  if (!stage || !Array.isArray(calc?.PROBLEMAS)) return;

  const ns = "http://www.w3.org/2000/svg";
  const categories = new Map(calc.PROBLEMAS.map(problem => [problem.etiqueta, problem]));
  let svg;
  let markerLayer;
  let points = [];
  let activeCategory = "todas";
  let activePointId = null;

  // propósito: Oculta los rellenos casi blancos para dejar ver el fondo gris.
  function useGrayBackground(svgElement) {
    if (typeof calc.isNearWhite !== "function") return;
    svgElement.querySelectorAll("[fill]").forEach(element => {
      if (calc.isNearWhite(element.getAttribute("fill"))) element.setAttribute("fill-opacity", "0");
    });
  }

  // propósito: Indica si el punto pertenece al filtro activo.
  function matches(point) {
    return activeCategory === "todas" || activeCategory === point.categoria;
  }

  // propósito: Notifica la selección o abre la ficha si el panel no está disponible.
  function selectPoint(point) {
    document.dispatchEvent(new CustomEvent("calc3:seleccion", { detail: point.id }));
    if (calc.panelListo !== true) location.href = "problema.html?id=" + encodeURIComponent(point.problema);
  }

  // propósito: Dibuja los marcadores visibles y conserva el área táctil en móvil.
  function renderMarkers() {
    if (!markerLayer) return;
    const mobile = matchMedia("(max-width: 520px)").matches;
    const scale = svg.getScreenCTM()?.a || 1;
    const radius = mobile ? 22 / scale : 25;
    markerLayer.replaceChildren();

    for (const point of points.filter(matches)) {
      const category = categories.get(point.categoria);
      if (!category) continue;
      const marker = document.createElementNS(ns, "g");
      marker.classList.add("marker");
      marker.style.setProperty("--pin", `var(--${category.color})`);
      marker.dataset.id = point.id;
      marker.dataset.active = String(point.id === activePointId);
      marker.setAttribute("transform", `translate(${point.x} ${point.y})`);
      marker.setAttribute("tabindex", "0");
      marker.setAttribute("role", "button");
      marker.setAttribute("aria-label", `${point.nombre}, ${point.categoria}${point.demo ? ", Ubicación por confirmar" : ""}`);

      const circle = document.createElementNS(ns, "circle");
      circle.setAttribute("r", radius);
      const text = document.createElementNS(ns, "text");
      text.textContent = category.icono;
      if (mobile) text.style.fontSize = (radius * 1.05) + "px";
      marker.append(circle, text);
      marker.addEventListener("click", () => selectPoint(point));
      marker.addEventListener("keydown", event => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          selectPoint(point);
        }
      });
      markerLayer.appendChild(marker);
    }
  }

  // propósito: Sincroniza el filtro con el panel y limpia selecciones ocultas.
  function applyFilter(event) {
    activeCategory = event.detail;
    if (!points.some(point => point.id === activePointId && matches(point))) activePointId = null;
    renderMarkers();
  }

  // propósito: Resalta el punto seleccionado desde el plano o desde la lista.
  function applySelection(event) {
    activePointId = event.detail;
    renderMarkers();
  }

  // propósito: Carga el plano y los puntos, y anuncia que se pueden tomar coordenadas.
  async function startMap() {
    const [svgText, loaded] = await Promise.all([
      fetch("mapa_vectorizado.svg").then(response => {
        if (!response.ok) throw new Error("No se pudo cargar " + response.url);
        return response.text();
      }),
      typeof calc.cargarPuntos === "function" ? calc.cargarPuntos() : calc.PROBLEMAS.map(problem => ({
        ...problem.punto, problema: problem.id
      }))
    ]);
    points = loaded;
    svg = new DOMParser().parseFromString(svgText, "image/svg+xml").documentElement;
    if (svg.localName !== "svg") throw new Error("El SVG del mapa no es válido.");
    if (typeof calc.ensureViewBox === "function") calc.ensureViewBox(svg);
    else if (!svg.hasAttribute("viewBox")) {
      const width = parseFloat(svg.getAttribute("width"));
      const height = parseFloat(svg.getAttribute("height"));
      if (width > 0 && height > 0) svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
    }
    useGrayBackground(svg);
    svg.setAttribute("role", "group");
    svg.setAttribute("aria-label", "Mapa de problemas de FES Acatlán");
    svg.removeAttribute("width");
    svg.removeAttribute("height");

    markerLayer = document.createElementNS(ns, "g");
    markerLayer.setAttribute("id", "poi-markers");
    markerLayer.setAttribute("aria-label", "Problemas de Cálculo 3");
    svg.appendChild(markerLayer);
    stage.replaceChildren(svg);
    renderMarkers();
    calc.mapa = { svg, points };
    document.dispatchEvent(new CustomEvent("calc3:mapa-listo", { detail: calc.mapa }));
  }

  // propósito: Conserva el aviso del plano sin afectar la lista de problemas.
  function mapError(error) {
    stage.innerHTML = '<div class="empty-state">No se pudo cargar el mapa. Sirve esta carpeta con un servidor local, por ejemplo <code>python3 -m http.server</code>.</div>';
    console.warn("[calc3] mapa:", error);
  }

  try {
    document.addEventListener("calc3:filtro", applyFilter);
    document.addEventListener("calc3:seleccion", applySelection);
    window.addEventListener("resize", () => requestAnimationFrame(renderMarkers));
    calc.mapaDisponible = true;
    startMap().catch(mapError);
  } catch (error) {
    mapError(error);
  }
})();
