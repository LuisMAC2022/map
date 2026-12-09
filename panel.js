"use strict";

// propósito: Aísla el estado y arranca el panel sin depender del plano.
(function iniciarModuloPanel() {
  const calc = window.Calc3;
  const filters = document.querySelector("#filters");
  const results = document.querySelector("#results");
  const info = document.querySelector("#info");
  const resultCount = document.querySelector("#result-count");
  if (!filters || !results || !info || !resultCount || !Array.isArray(calc?.PROBLEMAS)) return;

  const initialInfo = info.innerHTML;
  const categories = new Map(calc.PROBLEMAS.map(problem => [problem.etiqueta, problem]));
  let points = [];
  let activeCategory = "todas";
  let activePointId = null;

  // propósito: Indica si el punto pertenece al filtro activo.
  function matches(point) {
    return activeCategory === "todas" || activeCategory === point.categoria;
  }

  // propósito: Selecciona una categoría, actualiza la lista y avisa al plano.
  function selectCategory(category, button) {
    activeCategory = category;
    for (const child of filters.children) {
      const selected = child === button;
      child.dataset.active = String(selected);
      child.setAttribute("aria-pressed", String(selected));
    }
    if (!points.some(point => point.id === activePointId && matches(point))) {
      activePointId = null;
      info.innerHTML = initialInfo;
    }
    renderResults();
    document.dispatchEvent(new CustomEvent("calc3:filtro", { detail: activeCategory }));
  }

  // propósito: Construye los botones de filtro con su color y estado inicial.
  function renderFilters() {
    const buttons = [];
    for (const category of ["todas", ...categories.keys()]) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = category === "todas" ? "Todas" : category;
      if (categories.has(category)) {
        const dot = document.createElement("i");
        dot.className = "swatch";
        dot.style.setProperty("--pin", `var(--${categories.get(category).color})`);
        button.prepend(dot);
      }
      button.dataset.active = String(category === activeCategory);
      button.setAttribute("aria-pressed", String(category === activeCategory));
      button.addEventListener("click", () => selectCategory(category, button));
      buttons.push(button);
    }
    filters.replaceChildren(...buttons);
  }

  // propósito: Reemplaza la lista estática por las tarjetas de los puntos visibles.
  function renderResults() {
    const visible = points.filter(matches);
    resultCount.textContent = `(${visible.length})`;
    if (!visible.length) {
      results.innerHTML = '<div class="empty-state">No hay puntos en esta categoría.</div>';
      return;
    }

    results.replaceChildren(...visible.map(point => {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "result-card";
      card.dataset.active = String(point.id === activePointId);
      const heading = document.createElement("strong");
      heading.textContent = point.nombre;
      const subtitle = document.createElement("span");
      subtitle.textContent = `${point.id} · ${point.categoria}`;
      card.append(heading, subtitle);
      if (point.demo) {
        const notice = document.createElement("span");
        notice.textContent = "Ubicación por confirmar";
        card.append(notice);
      }
      card.addEventListener("click", () => {
        document.dispatchEvent(new CustomEvent("calc3:seleccion", { detail: point.id }));
      });
      return card;
    }));
  }

  // propósito: Muestra la ficha breve y enfoca su enlace en el modo normal.
  function selectPoint(event) {
    const point = points.find(candidate => candidate.id === event.detail);
    if (!point) return;
    activePointId = point.id;

    const heading = document.createElement("h2");
    heading.textContent = point.nombre;
    const subtitle = document.createElement("p");
    subtitle.textContent = `${point.id} · ${point.categoria}`;
    const link = document.createElement("a");
    link.className = "link-button";
    link.href = "problema.html?id=" + encodeURIComponent(point.problema);
    link.textContent = "Ver resultados del problema";
    info.replaceChildren(heading, subtitle);
    if (point.demo) {
      const notice = document.createElement("p");
      notice.className = "notice";
      notice.textContent = "Ubicación por confirmar";
      info.append(notice);
    }
    info.append(link);
    renderResults();
    if (new URLSearchParams(location.search).get("coords") !== "1") link.focus();
  }

  // propósito: Carga los puntos sin esperar el plano y habilita la interacción.
  async function startPanel() {
    points = typeof calc.cargarPuntos === "function"
      ? await calc.cargarPuntos()
      : calc.PROBLEMAS.map(problem => ({ ...problem.punto, problema: problem.id }));
    renderFilters();
    renderResults();
    document.addEventListener("calc3:seleccion", selectPoint);
    calc.panelListo = true;
  }

  // propósito: Advierte de un problema del panel sin detener los marcadores.
  function panelError(error) {
    calc.panelListo = false;
    console.warn("[calc3] panel:", error);
  }

  try {
    startPanel().catch(panelError);
  } catch (error) {
    panelError(error);
  }
})();
