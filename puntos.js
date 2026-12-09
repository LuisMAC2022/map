"use strict";

(() => {
  const app = window.Calc3;
  if (!Array.isArray(app?.PROBLEMAS)) return;
  const categories = new Map(app.PROBLEMAS.map(problem => [problem.etiqueta, problem.id]));
  let carga;

  // propósito: validar categorías y coordenadas, aplicar entregas y deduplicar por identificador.
  app.normalizarPuntos = function normalizarPuntos(raw, deliveries) {
    const byId = new Map();

    // propósito: registrar solo puntos válidos del problema correspondiente.
    function add(point, owner) {
      const problem = categories.get(point?.categoria);
      if (!problem || !point.id || (owner != null && problem !== owner)) return;
      if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) return;
      byId.set(String(point.id), { ...point, id: String(point.id), problema: problem });
    }

    if (Array.isArray(raw)) raw.forEach(point => add(point));
    for (const entry of Array.isArray(deliveries) ? deliveries : []) {
      if (!Array.isArray(entry) || typeof entry[0] !== "string") continue;
      const [owner, delivery] = entry;
      if (Array.isArray(delivery?.puntos_mapa)) delivery.puntos_mapa.forEach(point => add(point, owner));
    }
    return [...byId.values()];
  };

  // propósito: usar el catálogo cuando el archivo de puntos falte o esté dañado.
  async function cargarBase() {
    try {
      const response = await fetch("puntos.json");
      if (!response.ok) throw new Error("puntos.json no disponible.");
      const points = await response.json();
      if (!Array.isArray(points)) throw new Error("puntos.json no contiene una lista.");
      return points;
    } catch (error) {
      console.warn("[calc3] puntos: se usarán los puntos del catálogo.", error.message);
      return app.PROBLEMAS.map(problem => problem.punto);
    }
  }

  // propósito: obtener las entregas con la carga habitual o con fetch local.
  async function cargarEntregas() {
    const ids = app.PROBLEMAS.map(problem => problem.id);
    if (typeof loadDeliveries === "function") {
      try {
        return await loadDeliveries(ids);
      } catch (error) {
        console.warn("[calc3] puntos: se usará la lectura directa.", error.message);
      }
    }
    return Promise.all(ids.map(async id => {
      try {
        const response = await fetch(`data/${encodeURIComponent(id)}/resultados.json`, { cache: "no-cache" });
        return [id, response.ok ? await response.json() : null];
      } catch {
        return [id, null];
      }
    }));
  }

  // propósito: compartir una sola carga de puntos entre mapa y panel.
  app.cargarPuntos = function cargarPuntos() {
    if (!carga) {
      carga = Promise.all([cargarBase(), cargarEntregas()])
        .then(([raw, deliveries]) => {
          if (typeof app.normalizarPuntos !== "function") throw new Error("Normalizador no disponible.");
          return app.normalizarPuntos(raw, deliveries);
        })
        .catch(error => {
          console.warn("[calc3] puntos: se mostrarán las ubicaciones por defecto.", error.message);
          return app.PROBLEMAS.map(problem => ({ ...problem.punto, problema: problem.id }));
        });
    }
    return carga;
  };
})();
