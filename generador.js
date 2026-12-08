"use strict";

const map = document.querySelector("#map");
const context = map.getContext("2d");
const base = new Image();
const editor = document.querySelector("#editor");
const nameInput = document.querySelector("#name");
const xInput = document.querySelector("#x");
const yInput = document.querySelector("#y");
const statusLine = document.querySelector("#status");
const list = document.querySelector("#list");
const download = document.querySelector("#download");
const points = [];
let ready = false;

base.onload = () => {
  map.width = base.naturalWidth;
  map.height = base.naturalHeight;
  xInput.max = map.width;
  yInput.max = map.height;
  document.querySelector("#fields").disabled = false;
  ready = true;
  statusLine.textContent = "";
  drawMap();
};
base.onerror = () => { statusLine.textContent = "No se pudo cargar el plano. Recarga la página para reintentar."; };
base.src = "mapa_vectorizado.svg";

function drawMap(showSelection = true) {
  context.clearRect(0, 0, map.width, map.height);
  context.drawImage(base, 0, 0);
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.font = "bold 22px sans-serif";
  points.forEach(({ x, y }, index) => {
    context.beginPath();
    context.arc(x, y, 19, 0, 2 * Math.PI);
    context.fillStyle = "#1f5b3a";
    context.fill();
    context.strokeStyle = "white";
    context.lineWidth = 3;
    context.stroke();
    context.fillStyle = "white";
    context.fillText(String(index + 1), x, y, 32);
  });
  if (showSelection && xInput.validity.valid && yInput.validity.valid) {
    context.beginPath();
    context.arc(xInput.valueAsNumber, yInput.valueAsNumber, 21, 0, 2 * Math.PI);
    context.strokeStyle = "#b95b14";
    context.lineWidth = 5;
    context.stroke();
  }
}

map.addEventListener("click", event => {
  if (!ready) return;
  const bounds = map.getBoundingClientRect();
  xInput.value = Math.round((event.clientX - bounds.left) * map.width / bounds.width);
  yInput.value = Math.round((event.clientY - bounds.top) * map.height / bounds.height);
  drawMap();
  statusLine.textContent = "Ubicación seleccionada. Agrega el punto para guardarlo en el mapa.";
});
editor.addEventListener("input", () => {
  nameInput.setCustomValidity("");
  drawMap();
});
editor.addEventListener("submit", event => {
  event.preventDefault();
  const name = nameInput.value.trim();
  if (!name) {
    nameInput.setCustomValidity("Escribe el nombre del punto.");
    nameInput.reportValidity();
    return;
  }
  points.push({ name, x: xInput.valueAsNumber, y: yInput.valueAsNumber });
  editor.reset();
  refresh();
  statusLine.textContent = "Punto agregado: " + name;
  nameInput.focus();
});

function refresh() {
  list.replaceChildren(...points.map((point, index) => {
    const item = document.createElement("li");
    const remove = document.createElement("button");
    remove.textContent = "Quitar";
    remove.setAttribute("aria-label", "Quitar " + point.name);
    remove.onclick = () => {
      points.splice(index, 1);
      refresh();
      statusLine.textContent = "Punto eliminado: " + point.name;
      (list.children[index]?.querySelector("button") || nameInput).focus();
    };
    item.append(point.name, remove);
    return item;
  }));
  download.disabled = points.length === 0;
  drawMap();
}

download.addEventListener("click", () => {
  const output = document.createElement("canvas");
  output.width = map.width;
  output.height = map.height + 84 + points.length * 34;
  const ctx = output.getContext("2d");
  if (!ctx) return;
  ctx.fillStyle = "#fffdf8";
  ctx.fillRect(0, 0, output.width, output.height);
  drawMap(false);
  ctx.drawImage(map, 0, 0);
  drawMap();
  ctx.fillStyle = "#183229";
  ctx.font = "bold 30px Georgia";
  ctx.fillText("FES Acatlán · Mapa de puntos", 28, map.height + 44);
  ctx.font = "23px sans-serif";
  points.forEach((point, index) => {
    ctx.fillText((index + 1) + ". " + point.name, 28, map.height + 87 + index * 34, output.width - 56);
  });
  output.toBlob(blob => {
    if (!blob) {
      statusLine.textContent = "No se pudo generar la imagen.";
      return;
    }
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "mapa-de-puntos.png";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 60000);
  }, "image/png");
});
