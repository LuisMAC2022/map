"use strict";

window.Calc3 = window.Calc3 || {};
window.Calc3.PROBLEMAS = [
  {"id": "fes_directo", "etiqueta": "Parada FES Directo", "color": "directo", "icono": "F", "punto": {"id": "F-01", "nombre": "Parada FES Directo", "categoria": "Parada FES Directo", "x": 249.99, "y": 358.84, "problema": "fes_directo", "demo": true}},
  {"id": "agua", "etiqueta": "Agua estancada", "color": "agua", "icono": "≈", "punto": {"id": "AG-01", "nombre": "Agua estancada", "categoria": "Agua estancada", "x": 480.95, "y": 347.84, "problema": "agua", "demo": true}},
  {"id": "basura", "etiqueta": "Contenedores de PET", "color": "propuesto", "icono": "P", "punto": {"id": "BP-01", "nombre": "Contenedores de PET", "categoria": "Contenedores de PET", "x": 386.37, "y": 526, "problema": "basura", "demo": true}},
  {"id": "estacionamiento", "etiqueta": "Estacionamiento", "color": "estacionamiento", "icono": "E", "punto": {"id": "E-01", "nombre": "Estacionamiento", "categoria": "Estacionamiento", "x": 766.89, "y": 257.66, "problema": "estacionamiento", "demo": true}}
];

// propósito: escapar texto que se insertará en HTML.
window.Calc3.escapeHTML = function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[character]));
};

// propósito: reconocer colores hexadecimales casi blancos del plano.
window.Calc3.isNearWhite = function isNearWhite(color) {
  const match = String(color).trim().match(/^#([0-9a-f]{6})$/i);
  if (!match) return false;
  const channels = match[1].match(/.{2}/g).map(value => parseInt(value, 16));
  return channels.every(channel => channel >= 248);
};

// propósito: crear un viewBox desde las dimensiones cuando el SVG no lo trae.
window.Calc3.ensureViewBox = function ensureViewBox(svgElement) {
  if (svgElement.hasAttribute("viewBox")) return;
  const width = parseFloat(svgElement.getAttribute("width"));
  const height = parseFloat(svgElement.getAttribute("height"));
  if (Number.isFinite(width) && Number.isFinite(height)) {
    svgElement.setAttribute("viewBox", `0 0 ${width} ${height}`);
  }
};
