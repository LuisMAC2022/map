"use strict";

// Cada carpeta se consulta al abrir la página para reconocer entregas recién descomprimidas.
const problemIds = (window.Calc3?.PROBLEMAS || []).map(problem => problem.id);

// propósito: leer entregas en el hilo principal sin depender del Worker.
async function loadDeliveriesDirect(ids) {
  return Promise.all(ids.map(async id => {
    try {
      const response = await fetch(`data/${encodeURIComponent(id)}/resultados.json`, { cache: "no-cache" });
      return [id, response.ok ? await response.json() : null];
    } catch {
      return [id, null];
    }
  }));
}

// propósito: leer entregas en el Worker y recurrir a fetch directo si falla.
async function loadDeliveries(ids = problemIds) {
  let worker;
  let timeout;
  try {
    worker = new Worker("lector.js");
    return await new Promise((resolve, reject) => {
      worker.onmessage = event => {
        if (Array.isArray(event.data)) resolve(event.data);
        else reject(new Error("Respuesta inválida del Worker."));
      };
      worker.onerror = event => {
        event.preventDefault();
        reject(new Error(event.message || "Worker no disponible."));
      };
      worker.onmessageerror = () => reject(new Error("No se pudo leer el mensaje del Worker."));
      timeout = setTimeout(() => reject(new Error("El Worker no respondió.")), 5000);
      worker.postMessage(ids);
    });
  } catch (error) {
    console.warn("[calc3] entregas: se usará lectura directa.", error.message);
    return loadDeliveriesDirect(ids);
  } finally {
    clearTimeout(timeout);
    if (worker) worker.terminate();
  }
}
