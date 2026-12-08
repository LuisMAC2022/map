"use strict";

const SVG_NS = "http://www.w3.org/2000/svg";
const statusLine = document.querySelector("#status");
const filters = document.querySelector("#filters");
const pins = document.querySelector("#pins");
const directory = document.querySelector("#points");
const mapScroll = document.querySelector("#map-scroll");
const zoom = document.querySelector("#zoom");
const plan = document.querySelector("#plano");

function centerSelection() {
  if (selection && zoom.getAttribute("aria-pressed") === "true") {
    const scale = plan.getBoundingClientRect().width / plan.viewBox.baseVal.width;
    mapScroll.scrollLeft = selection.x * scale - mapScroll.clientWidth / 2;
  }
}
const allPoints = [];
const groups = new Map();
let selection = null;
let layer = "todos";

function html(tag, text) {
  const element = document.createElement(tag);
  if (text !== undefined) element.textContent = text;
  return element;
}

function svg(tag, attributes) {
  const element = document.createElementNS(SVG_NS, tag);
  Object.entries(attributes).forEach(([key, value]) => element.setAttribute(key, value));
  return element;
}

function coordinates(point) {
  return "X " + point.x + " · Y " + point.y;
}

function selectPoint(point) {
  const next = point === selection ? null : point;
  if (selection) {
    selection.marker.classList.remove("is-selected");
    selection.button.setAttribute("aria-pressed", "false");
  }
  selection = next;
  if (selection) {
    selection.marker.classList.add("is-selected");
    selection.button.setAttribute("aria-pressed", "true");
    pins.append(selection.marker);
    centerSelection();
  }
  updateStatus();
}

function updateStatus() {
  const count = allPoints.filter(point => layer === "todos" || point.kind === layer).length;
  statusLine.textContent = selection
    ? selection.code + " · " + selection.nombre + " · " + coordinates(selection)
    : count + (count === 1 ? " ubicación visible." : " ubicaciones visibles.");
}

function addGroup(kind, heading, points) {
  const group = html("div");
  group.className = "point-group";
  group.append(html("h3", heading + " (" + points.length + ")"));
  const list = html("ul");
  group.append(list);
  directory.append(group);
  groups.set(kind, group);

  for (const point of points) {
    point.kind = kind;
    const marker = svg("g", { class: "point " + kind, transform: "translate(" + point.x + " " + point.y + ")" });
    const shape = kind === "cafe"
      ? svg("circle", { r: 14, class: "pin" })
      : svg("rect", { x: -14, y: -14, width: 28, height: 28, rx: 3, class: "pin" });
    const label = svg("text", {});
    label.textContent = point.number;
    marker.append(shape, label);
    marker.addEventListener("click", () => selectPoint(point));
    pins.append(marker);

    const item = html("li");
    const button = html("button");
    button.type = "button";
    button.className = "point-list";
    button.setAttribute("aria-pressed", "false");
    button.setAttribute("aria-label", point.code + ", " + point.nombre + ", " + coordinates(point));
    const badge = html("span", point.code);
    badge.className = "badge " + kind;
    const description = html("span", point.nombre);
    const coords = html("span", coordinates(point));
    coords.className = "point-coords";
    description.append(coords);
    button.append(badge, description);
    button.addEventListener("click", () => selectPoint(point));
    item.append(button);
    list.append(item);
    allPoints.push(Object.assign(point, { marker, button }));
  }
}

function updateLayer() {
  for (const [kind, group] of groups) group.hidden = layer !== "todos" && layer !== kind;
  for (const point of allPoints) {
    const visible = layer === "todos" || layer === point.kind;
    point.marker.style.display = visible ? "" : "none";
  }
  if (selection && selection.marker.style.display === "none") selectPoint(null);
  else updateStatus();
}

async function getJson(path) {
  const response = await fetch(path);
  if (!response.ok) throw new Error(path);
  return response.json();
}

async function start() {
  const [cafe, archived] = await Promise.all([
    getJson("data/basura/cafeterias.json"),
    getJson("legacy/puntos.json")
  ]);
  addGroup("cafe", "Cafeterías", cafe.puntos.map((point, i) => ({
    ...point, nombre: point.nombre.replace(/^cafeteria ([mcg])$/, (_, letter) => "Cafetería " + letter.toUpperCase()),
    code: "CAF-" + (i + 1), number: i + 1
  })));
  addGroup("pet", "Contenedores de PET", archived
    .filter(point => point.categoria === "Contenedor de PET")
    .map(point => ({ ...point, code: point.id, number: point.id.replace(/^C-/, "") })));
  filters.addEventListener("change", event => {
    layer = event.target.value;
    updateLayer();
  });
  filters.disabled = false;
  updateLayer();
}

zoom.addEventListener("click", () => {
  const active = zoom.getAttribute("aria-pressed") === "false";
  zoom.setAttribute("aria-pressed", String(active));
  mapScroll.classList.toggle("is-zoomed", active);
  if (active) centerSelection();
  else mapScroll.scrollLeft = 0;
});

start().catch(() => { statusLine.textContent = "No se pudieron cargar las ubicaciones. Recarga la página para reintentar."; });
