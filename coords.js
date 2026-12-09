"use strict";

// propósito: Acota el modo de coordenadas y espera al plano si aún no está listo.
(function iniciarModuloCoordenadas() {
  try {
    const calc = window.Calc3;
    if (new URLSearchParams(location.search).get("coords") !== "1" || !calc?.mapaDisponible) return;
    const controls = document.querySelector("#coords");
    const target = document.querySelector("#target");
    const output = document.querySelector("#position");
    const copy = document.querySelector("#copy");
    const status = document.querySelector("#copy-status");
    if (!controls || !target || !output || !copy || !status) return;
    const footer = document.querySelector("#entrega");
    if (footer) footer.hidden = true;

    // propósito: Conecta los controles al SVG y permite copiar la posición capturada.
    function setupCoordinates({ svg, points }) {
      controls.hidden = false;
      for (const point of points) target.add(new Option(point.nombre + " · " + point.id, point.id));
      target.onchange = () => { output.value = ""; copy.disabled = true; status.textContent = ""; };
      document.addEventListener("calc3:seleccion", event => { target.value = event.detail; });
      svg.addEventListener("click", event => {
        const marker = event.target.closest(".marker");
        const id = marker?.dataset.id || target.value;
        const point = points.find(candidate => candidate.id === id);
        if (!point) return;
        target.value = id;
        // Al pulsar un marcador, el centro da su posición exacta.
        const screen = marker ? new DOMPoint(0, 0).matrixTransform(marker.getScreenCTM())
          : new DOMPoint(event.clientX, event.clientY);
        const local = screen.matrixTransform(svg.getScreenCTM().inverse());
        output.value = JSON.stringify({ ...point, x: +local.x.toFixed(2), y: +local.y.toFixed(2) }, null, 2);
        output.scrollTop = 0;
        copy.disabled = false;
        status.textContent = "x = " + local.x.toFixed(2) + ", y = " + local.y.toFixed(2);
      }, true);
      copy.onclick = async () => {
        try {
          await navigator.clipboard.writeText(output.value);
          status.textContent = "Objeto JSON copiado.";
        } catch {
          output.select();
          status.textContent = "Seleccionado. Usa la opción Copiar de tu dispositivo.";
        }
      };
    }

    // propósito: Habilita la captura sin propagar fallos iniciales a otros módulos.
    function connect(event) {
      try {
        setupCoordinates(event.detail);
      } catch (error) {
        console.warn("[calc3] coords:", error);
      }
    }

    if (calc.mapa) connect({ detail: calc.mapa });
    else document.addEventListener("calc3:mapa-listo", connect, { once: true });
  } catch (error) {
    console.warn("[calc3] coords:", error);
  }
})();
