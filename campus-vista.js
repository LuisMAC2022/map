"use strict";

window.CampusVista = (() => {
  const $ = id => document.getElementById(id);
  const W = 1448, H = 1086;
  const map = $("map"), base = $("base"), markers = $("poi-markers");
  const params = new URLSearchParams(location.search);
  const coords = params.get("coords") === "1";
  const categories = {
    fes_directo: { name: "Parada FES Directo", color: "directo", icon: "F", hint: "Llegadas del autobús y caminatas hacia el interior del campus." },
    estacionamiento: { name: "Estacionamiento", color: "estacionamiento", icon: "E", hint: "Autos que entran y salen, ocupación y vehículos sin lugar." },
    basura: { name: "Contenedores de PET", color: "propuesto", icon: "P", hint: "Cafeterías, contenedores del escenario seleccionado y recorridos de las botellas." },
    agua: { name: "Agua estancada", color: "agua", icon: "≈", hint: "Formación y drenaje del charco junto al A4." }
  };
  const buttons = new Map(), pins = new Map(), points = new Map();
  let layer = "general", petSites, view;
  const camera = { zoom: 1, x: W / 2, y: H / 2 };
  const limit = (x, a, b) => Math.max(a, Math.min(b, x));

  // propósito: recalcula el encuadre sin cambiar el tiempo ni el estado de la jornada.
  function updateCamera() {
    const width = map.clientWidth, height = map.clientHeight;
    const sx = width / W * camera.zoom, sy = height / H * camera.zoom;
    camera.x = limit(camera.x, W / 2 / camera.zoom, W - W / 2 / camera.zoom);
    camera.y = limit(camera.y, H / 2 / camera.zoom, H - H / 2 / camera.zoom);
    const x = width / 2 - camera.x * sx, y = height / 2 - camera.y * sy;
    view = { width, height, sx, sy, x, y, zoom: camera.zoom };
    base.style.transform = `translate(${x}px,${y}px) scale(${camera.zoom})`;
    map.dataset.zoom = String(camera.zoom > 1);
    $("zoom-out").disabled = camera.zoom === 1;
    $("zoom-all").disabled = camera.zoom === 1;
    $("zoom-in").disabled = camera.zoom === 5;

    for (const [id, pin] of pins) {
      const p = points.get(id), px = p.x * sx + x, py = p.y * sy + y;
      pin.style.left = px + "px";
      pin.style.top = py + "px";
      pin.hidden = (layer !== "general" && p.problema !== layer) ||
        (!coords && layer !== "general" && camera.zoom >= 1.8) ||
        px < 0 || py < 0 || px > width || py > height;
    }
  }

  // propósito: acerca o aleja la cámara alrededor del centro o de un punto de pantalla.
  function zoom(factor, screenX = view.width / 2, screenY = view.height / 2) {
    if (!view.sx || !view.sy) return;
    const next = limit(camera.zoom * factor, 1, 5);
    const ratio = camera.zoom / next;
    camera.x += (screenX - view.width / 2) / view.sx * (1 - ratio);
    camera.y += (screenY - view.height / 2) / view.sy * (1 - ratio);
    camera.zoom = next;
    updateCamera();
  }

  // propósito: encuadra un lugar solo cuando la persona pide enfocar.
  function focus(x, y, magnification) {
    camera.x = x; camera.y = y; camera.zoom = magnification;
    updateCamera();
  }

  // propósito: crea nodos con texto literal sin interpretar datos como HTML.
  function element(tag, value) {
    const node = document.createElement(tag);
    node.textContent = value;
    return node;
  }

  // propósito: muestra la ficha y, para PET, las ubicaciones que pueden enfocarse.
  function renderInfo() {
    const info = $("info");
    info.replaceChildren();
    if (layer === "general") return;
    const category = categories[layer];
    const link = element("a", "Ver ficha y resultados →");
    link.href = `problema.html?id=${layer}`;
    info.append(element("h3", category.name), element("p", category.hint), link);
    if ([...points.values()].some(p => p.problema === layer && p.demo)) {
      info.append(element("p", "El marcador del problema es aproximado."));
    }
    if (layer === "basura" && petSites) {
      const locations = document.createElement("details");
      const list = document.createElement("ul");
      locations.append(element("summary", "Ubicaciones de PET"), list);
      for (const site of petSites) {
        const item = document.createElement("li");
        const button = element("button", site.label);
        button.type = "button";
        button.onclick = () => {
          focus(site.x, site.y, 3.6);
          map.scrollIntoView({ block: "nearest" });
          map.focus({ preventScroll: true });
        };
        item.append(button);
        list.append(item);
      }
      info.append(locations);
    }
  }

  // propósito: cambia la capa visible, sin mover la cámara ni reiniciar el modelo.
  function select(id, save = true) {
    layer = Object.hasOwn(categories, id) ? id : "general";
    for (const [key, button] of buttons) button.setAttribute("aria-pressed", String(key === layer));
    document.querySelectorAll(".campus [data-capa]").forEach(node => node.hidden = node.dataset.capa !== layer);
    $("focus-layer").hidden = layer === "general";
    document.querySelector(".campus .chart").hidden = layer === "basura" || layer === "agua";
    if (save) {
      const url = new URL(location.href);
      if (layer === "general") url.searchParams.delete("problema");
      else url.searchParams.set("problema", layer);
      history.replaceState(null, "", url);
    }
    renderInfo();
    updateCamera();
  }

  // propósito: conserva los puntos del proyecto y los extras válidos de las entregas.
  async function loadPins() {
    const [raw, deliveries] = await Promise.all([
      fetch("puntos.json").then(r => r.ok ? r.json() : []).catch(() => []),
      Promise.resolve().then(() => loadDeliveries()).catch(() => [])
    ]);
    const ids = new Map(Object.entries(categories).map(([id, c]) => [c.name, id]));
    const add = (p, owner) => {
      const id = ids.get(p?.categoria);
      if (!id || !p.id || (owner && owner !== id) || !Number.isFinite(p.x) || !Number.isFinite(p.y)) return;
      points.set(String(p.id), { ...p, problema: id });
    };
    if (Array.isArray(raw)) raw.forEach(p => add(p));
    for (const [id, data] of deliveries) if (Array.isArray(data?.puntos_mapa)) data.puntos_mapa.forEach(p => add(p, id));

    for (const [id, p] of points) {
      const category = categories[p.problema], pin = element("button", category.icon);
      pin.type = "button";
      pin.className = "campus-pin";
      pin.dataset.id = id;
      pin.style.setProperty("--pin", `var(--${category.color})`);
      pin.setAttribute("aria-label", p.nombre + (p.demo ? ", ubicación por confirmar" : ""));
      pin.onclick = () => select(p.problema);
      markers.append(pin);
      pins.set(id, pin);
    }
    renderInfo();
    updateCamera();
    if (coords) setupCoords();
  }

  // propósito: captura coordenadas originales incluso si el plano está ampliado.
  function setupCoords() {
    const target = $("target"), copy = $("copy"), output = $("position"), status = $("copy-status");
    $("coords").hidden = false;
    for (const [id, p] of points) target.add(new Option(p.nombre + " · " + id, id));
    target.onchange = () => { output.value = ""; copy.disabled = true; status.textContent = ""; };
    map.addEventListener("click", event => {
      if (skipClick || !view.sx || !view.sy) return;
      const pin = event.target.closest(".campus-pin");
      const id = pin?.dataset.id || target.value, point = points.get(id);
      if (!point) return;
      const rect = map.getBoundingClientRect();
      const x = pin ? point.x : +((event.clientX - rect.left - view.x) / view.sx).toFixed(2);
      const y = pin ? point.y : +((event.clientY - rect.top - view.y) / view.sy).toFixed(2);
      target.value = id;
      output.value = JSON.stringify({ ...point, x, y }, null, 2);
      output.scrollTop = 0;
      status.textContent = `x = ${x.toFixed(2)}, y = ${y.toFixed(2)}`;
      copy.disabled = false;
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

  for (const [id, name] of [["general", "Todas"], ...Object.entries(categories).map(([key, c]) => [key, c.name])]) {
    const button = element("button", name);
    button.type = "button";
    button.onclick = () => select(id);
    $("filters").append(button);
    buttons.set(id, button);
  }
  if (coords) $("entrega").hidden = true;
  $("zoom-out").onclick = () => zoom(1 / 1.45);
  $("zoom-in").onclick = () => zoom(1.45);
  $("zoom-all").onclick = () => focus(W / 2, H / 2, 1);
  $("focus-layer").onclick = () => {
    const model = window.CampusSimulacion?.enfoque(layer);
    const point = [...points.values()].find(p => p.problema === layer);
    if (model) focus(...model);
    else if (point) focus(point.x, point.y, 2.8);
  };
  map.addEventListener("wheel", event => {
    if (!event.ctrlKey && !event.metaKey) return;
    event.preventDefault();
    const rect = map.getBoundingClientRect();
    zoom(Math.exp(-limit(event.deltaY, -250, 250) / 500), event.clientX - rect.left, event.clientY - rect.top);
  }, { passive: false });
  map.addEventListener("keydown", event => {
    if (event.target !== map || !view.sx || !view.sy) return;
    const pan = { ArrowUp: [0,-1], ArrowDown: [0,1], ArrowLeft: [-1,0], ArrowRight: [1,0] }[event.key];
    if (pan && camera.zoom > 1) focus(camera.x + pan[0] * 40 / view.sx, camera.y + pan[1] * 40 / view.sy, camera.zoom);
    else if (event.key === "+" || event.key === "=") zoom(1.45);
    else if (event.key === "-") zoom(1 / 1.45);
    else if (event.key === "0") focus(W / 2, H / 2, 1);
    else return;
    event.preventDefault();
  });

  let drag, skipClick = false;
  map.addEventListener("pointerdown", event => {
    skipClick = false;
    if (camera.zoom === 1 || !event.isPrimary || event.button !== 0 || event.target.closest(".campus-pin")) return;
    drag = { id: event.pointerId, startX: event.clientX, startY: event.clientY, x: camera.x, y: camera.y };
  });
  map.addEventListener("pointermove", event => {
    if (drag?.id !== event.pointerId) return;
    const dx = event.clientX - drag.startX, dy = event.clientY - drag.startY;
    if (!skipClick && Math.hypot(dx, dy) < 5) return;
    if (!skipClick) map.setPointerCapture(event.pointerId);
    skipClick = true;
    map.classList.add("is-dragging");
    focus(drag.x - dx / view.sx, drag.y - dy / view.sy, camera.zoom);
  });
  for (const name of ["pointerup", "pointercancel", "pointerleave", "lostpointercapture"]) {
    map.addEventListener(name, event => {
      if (drag?.id !== event.pointerId) return;
      drag = null;
      map.classList.remove("is-dragging");
    });
  }
  map.addEventListener("click", () => { skipClick = false; });
  new ResizeObserver(updateCamera).observe(map);
  select(params.get("problema"), false);
  loadPins();

  return {
    select,
    camera: () => view,
    layer: () => layer,
    setPetSites(sites) { petSites = sites; if (layer === "basura") renderInfo(); }
  };
})();
