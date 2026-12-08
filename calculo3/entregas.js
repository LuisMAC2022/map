// Cada carpeta se consulta al abrir la página para reconocer entregas recién descomprimidas.
const problemIds = ["agua", "basura", "estacionamiento", "fes_directo"];

function loadDeliveries(ids = problemIds) {
  return new Promise((resolve, reject) => {
    const worker = new Worker("lector.js");
    worker.onmessage = event => { worker.terminate(); resolve(event.data); };
    worker.onerror = event => { worker.terminate(); reject(new Error(event.message)); };
    worker.postMessage(ids);
  });
}
