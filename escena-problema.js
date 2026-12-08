// Encabezado de escena: el problema se abre con la misma voz de la presentación.
(() => {
  const data = typeof ESCENAS === "object" ? ESCENAS[new URLSearchParams(location.search).get("id")] : null;
  if (!data) return;
  const order = ["fes_directo", "estacionamiento", "basura", "agua"];
  const n = order.indexOf(new URLSearchParams(location.search).get("id")) + 1;
  document.documentElement.style.setProperty("--accent", data.color);
  document.querySelector("#kicker").textContent = `Problema ${n} de 4 · ${data.hora}`;
  document.querySelector("#escena-titulo").textContent = data.titulo;
  document.querySelector("#escena-linea").textContent = data.linea;
  document.querySelector("#escena-pregunta").textContent = data.pregunta;
  document.title = `${data.titulo} | Cálculo III`;
})();
