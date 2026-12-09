"use strict";

(() => {
// ===== Supuestos editables =====
const CFG = {
  personasPorPunto: 10,
  mPorUnidad: 0.7,               // escala aproximada del mapa, por calibrar
  parada: [250, 362],
  bus: { desde: [-60, 412], hasta: [236, 346], frecuencia: 10 / 60 },
  entradas: null,

  estacionamiento: { peatonal: [1050, 392], acceso: [1180, 430], origen: [1098, 318], u: [0.83, 0.557], v: [-0.876, 0.482], filas: [0, 26, 52], porFila: 11, paso: 20 },
  agua: [481, 348],
  cafeterias: [],
  contenedoresActuales: [],
  edificios: [[275,410],[300,300],[420,280],[490,225],[565,290],[620,225],[640,125],[700,275],[478,385],[565,345],[645,400],[745,365],[795,430],[860,390],[720,495],[860,500],[790,550],[965,545],[1060,520],[1150,560],[1060,610],[880,620],[990,690],[1085,730],[780,770],[530,810],[470,505]],
  campus: [[0,385],[232,330],[520,130],[765,30],[1447,545],[1447,605],[700,1008],[470,830],[0,525]],
  inicio: 6, fin: 22,
  clases: [7, 9, 11, 13, 15, 17, 19], pesos: [1, .85, .6, .75, .7, .5, .3], sigma: .33, anticipo: .25,
  tasas: { directo: 70, peaton: 30, auto: 13 },   // puntos (o cuadros) por hora en el pico
  estancia: [2, 5], pCafeteria: .55, pBotella: .5,
  lluvia: { centro: 15.5, sigma: .45, pico: 22, area: 400, drenaje: .8 },
  minutosPorSegundo: 12
};
const W = 1448, H = 1086, CS = 4, GW = Math.ceil(W / CS), GH = Math.ceil(H / CS);
const $ = id => document.getElementById(id);
const params = new URLSearchParams(location.search);
const DEBUG = params.has("debug"), SHOW_GRID = DEBUG && params.has("rejilla");
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

// ===== Modelos =====
function lambda(kind, t) {
  let s = 0;
  CFG.clases.forEach((c, j) => { const z = (t - (c - CFG.anticipo)) / CFG.sigma; s += CFG.pesos[j] * Math.exp(-z * z / 2); });
  return CFG.tasas[kind] * s;
}
function integral(f, a, b, n = 8) {            // Simpson
  const h = (b - a) / n; let s = f(a) + f(b);
  for (let i = 1; i < n; i++) s += (i % 2 ? 4 : 2) * f(a + i * h);
  return s * h / 3;
}
const rainRate = t => { const z = (t - CFG.lluvia.centro) / CFG.lluvia.sigma; return CFG.lluvia.pico * Math.exp(-z * z / 2); };
let seed = 2026;
function rand() { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
function poisson(m) {
  if (m <= 0) return 0;
  if (m > 40) return Math.max(0, Math.round(m + Math.sqrt(m) * Math.sqrt(-2 * Math.log(rand() || 1e-9)) * Math.cos(2 * Math.PI * rand())));
  const L = Math.exp(-m); let k = 0, p = 1;
  do { k++; p *= rand(); } while (p > L);
  return k - 1;
}
const pick = (arr, w) => { let r = rand() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < arr.length; i++) { r -= w[i]; if (r <= 0) return arr[i]; } return arr[arr.length - 1]; };
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
function centroids(gen, init) {                  // Lloyd: asignar y mover al centroide ponderado
  let c = init.map(p => p.slice());
  for (let it = 0; it < 30; it++) {
    const acc = c.map(() => [0, 0, 0]);
    gen.forEach(g => { let k = 0; c.forEach((p, i) => { if (dist(g.p, p) < dist(g.p, c[k])) k = i; }); acc[k][0] += g.w * g.p[0]; acc[k][1] += g.w * g.p[1]; acc[k][2] += g.w; });
    c = c.map((p, i) => acc[i][2] ? [acc[i][0] / acc[i][2], acc[i][1] / acc[i][2]] : p);
  }
  return c;
}
const meanDist = (gen, cs) => gen.reduce((s, g) => s + g.w * Math.min(...cs.map(c => dist(g.p, c))), 0) / gen.reduce((s, g) => s + g.w, 0) * CFG.mPorUnidad;

// ===== Rejilla caminable a partir de los colores del mapa =====
let cost;
function inside(x, y, poly) { let a = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) a = !a; } return a; }
function buildGrid(img) {
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(img, 0, 0, W, H);
  const d = x.getImageData(0, 0, W, H).data;
  const cls = (px, py) => { const i = (py * W + px) * 4, r = d[i], g = d[i + 1], b = d[i + 2];
    if (r >= 244 && g >= 244 && b >= 244) return 1;
    if (b >= 235 && r < 205 && g > 195) return 3;
    return 0; };
  cost = new Uint8Array(GW * GH);
  for (let gy = 0; gy < GH; gy++) for (let gx = 0; gx < GW; gx++) {
    const cx = gx * CS + 2, cy = gy * CS + 2;
    if (cx >= W || cy >= H || !inside(cx, cy, CFG.campus)) continue;
    const s = [cls(gx * CS + 1, gy * CS + 1), cls(Math.min(W - 1, gx * CS + 3), gy * CS + 1), cls(gx * CS + 1, Math.min(H - 1, gy * CS + 3)), cls(Math.min(W - 1, gx * CS + 3), Math.min(H - 1, gy * CS + 3))];
    const blocked = s.filter(v => !v).length;
    cost[gy * GW + gx] = blocked >= 2 ? 0 : s.every(v => v === 1) ? 1 : 3;
  }
}
const cellOf = p => Math.max(0, Math.min(GH - 1, Math.floor(p[1] / CS))) * GW + Math.max(0, Math.min(GW - 1, Math.floor(p[0] / CS)));
const posOf = c => [(c % GW) * CS + CS / 2, Math.floor(c / GW) * CS + CS / 2];
function snap(p) {
  const start = cellOf(p); if (cost[start] === 1) return start;
  let best = -1, bd = 1e9;
  const R = 40, sx = start % GW, sy = Math.floor(start / GW);
  for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
    const x = sx + dx, y = sy + dy; if (x < 0 || y < 0 || x >= GW || y >= GH) continue;
    const c = y * GW + x, d2 = dx * dx + dy * dy + (cost[c] === 1 ? 0 : 60);
    if (cost[c] && d2 < bd) { bd = d2; best = c; }
  }
  return best < 0 ? start : best;
}
// Conserva los senderos conectados, evitando atajos entre celdas aisladas.
function conectarRejilla(origen) {
  const alcanzable = new Uint8Array(cost.length);
  const cola = [origen];
  alcanzable[origen] = 1;
  for (let i = 0; i < cola.length; i++) {
    const c = cola[i], x = c % GW;
    const candidatos = [c - GW, c + GW, x > 0 ? c - 1 : -1, x < GW - 1 ? c + 1 : -1];
    for (const k of candidatos) if (cost[k] && !alcanzable[k]) {
      alcanzable[k] = 1;
      cola.push(k);
    }
  }
  for (let i = 0; i < cost.length; i++) if (!alcanzable[i]) cost[i] = 0;
}

function dijkstra(src) {                         // árbol de rutas más cortas desde un nodo
  const n = GW * GH, D = new Float64Array(n).fill(Infinity), P = new Int32Array(n).fill(-1);
  const heap = [], push = (c, d) => { heap.push([d, c]); let i = heap.length - 1; while (i) { const j = (i - 1) >> 1; if (heap[j][0] <= heap[i][0]) break; [heap[i], heap[j]] = [heap[j], heap[i]]; i = j; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[i], heap[m]] = [heap[m], heap[i]]; i = m; } } return top; };
  D[src] = 0; push(src, 0);
  while (heap.length) {
    const [d, c] = pop(); if (d > D[c]) continue;
    const x = c % GW, y = (c - x) / GW;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue;
      const nc = ny * GW + nx; if (!cost[nc]) continue;
      if (dx && dy && (!cost[y * GW + nx] || !cost[ny * GW + x])) continue;
      const nd = d + (dx && dy ? 1.4142 : 1) * cost[nc];
      if (nd < D[nc]) { D[nc] = nd; P[nc] = c; push(nc, nd); }
    }
  }
  return P;
}
function clearLine(a, b) {
  const [x0, y0] = [a % GW, Math.floor(a / GW)], [x1, y1] = [b % GW, Math.floor(b / GW)];
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
  for (let i = 0; i <= n; i++) { const x = Math.round(x0 + (x1 - x0) * i / (n || 1)), y = Math.round(y0 + (y1 - y0) * i / (n || 1)); if (cost[y * GW + x] !== 1) return false; }
  return true;
}
function smooth(cells) {
  const out = [cells[0]]; let a = 0;
  while (a < cells.length - 1) { let b = cells.length - 1; while (b > a + 1 && !clearLine(cells[a], cells[b])) b--; out.push(cells[b]); a = b; }
  return out.map(posOf);
}
const trees = new Map();
function treeFrom(cell) { if (!trees.has(cell)) trees.set(cell, dijkstra(cell)); return trees.get(cell); }
const pathCache = new Map();
function route(fromCell, toCell, hubIsFrom) {   // usa el árbol del nodo concentrador
  const key = fromCell + ">" + toCell; if (pathCache.has(key)) return pathCache.get(key);
  const hub = hubIsFrom ? fromCell : toCell, other = hubIsFrom ? toCell : fromCell, P = treeFrom(hub);
  const cells = []; let c = other, guard = 0;
  while (c !== -1 && c !== hub && guard++ < 1e5) { cells.push(c); c = P[c]; }
  if (c !== hub) cells.length = 0;
  cells.push(hub);
  if (hubIsFrom) cells.reverse();
  const p = cells.length > 1 ? smooth(cells) : [posOf(fromCell), posOf(toCell)];
  pathCache.set(key, p); return p;
}

// ===== Estado =====
let S, nodes, slots, propuestos, active = "act", speed = 1;
function slotPositions() {
  const E = CFG.estacionamiento, out = [];
  E.filas.forEach(off => { for (let i = 0; i < E.porFila; i++) out.push([E.origen[0] + E.u[0] * E.paso * i + E.v[0] * off, E.origen[1] + E.u[1] * E.paso * i + E.v[1] * off]); });
  return out;
}
function reset() {
  seed = 2026;
  S = { t: CFG.inicio, people: [], cars: [], bottles: [], buses: [], busClock: 0, busCount: 0, lastBus: 0,
        directo: 0, peaton: 0, rech: 0, pet: 0, petDist: 0, V: 0, occ: [], caption: "", said: new Set(), done: false };
  slots.forEach(s => s.car = null);
  say("06:00 · El campus amanece vacío.");
}
let holdUntil = 0;
function say(text, minor) { const now = performance.now(); if (minor && now < holdUntil) return; if (!minor) holdUntil = now + 4500; if (S.caption !== text) { S.caption = text; $("caption").textContent = text; } }
function once(key, text) { if (!S.said.has(key)) { S.said.add(key); say(text); } }
const containers = () => active === "act" ? nodes.contAct : nodes.contProp;

function spawnPerson(kind, at, extra = {}) {
  const gate = kind === "peaton" ? chooseGate(nodes.peato) : null;
  const origin = kind === "directo" ? nodes.parada : gate ? gate.cell : nodes.lotPed;
  const start = gate ? gate.p : at;

  const building = nodes.edificios[Math.floor(rand() * nodes.edificios.length)];
  const legs = [];
  let cafe = null;
  if (rand() < CFG.pCafeteria) {
    cafe = pick(nodes.cafes, CFG.cafeterias.map(c => c.w));
    legs.push([...route(origin, cafe.cell, false), cafe.p], route(cafe.cell, building, true));
  } else legs.push(route(origin, building, true));
  const path = [...(start ? [start] : []), ...legs.flat()];
  const stay = CFG.estancia[0] + rand() * (CFG.estancia[1] - CFG.estancia[0]);
  S.people.push({ kind, path, i: 0, s: 0, pos: path[0].slice(), state: "in", cafe, cafeIdx: cafe ? (start ? 1 : 0) + legs[0].length - 1 : -1, building, origin, gate, leave: Math.min(CFG.fin, S.t + stay), jitter: [(rand() - .5) * 6, (rand() - .5) * 6], ...extra });
}
const chooseGate = list => list[Math.floor(rand() * list.length)];

function spawnBottle(cafe) {
  let best = null, bl = Infinity;
  containers().forEach(c => { const p = [cafe.p, ...route(cafe.cell, c, false)]; const l = pathLen(p); if (l < bl) { bl = l; best = p; } });
  S.bottles.push({ path: best, i: 0, s: 0, pos: best[0].slice(), len: bl });
}
const pathLen = p => p.reduce((s, q, i) => i ? s + dist(q, p[i - 1]) : 0, 0);
function advance(a, speed, dt) {
  let left = speed * dt;
  while (left > 0 && a.i < a.path.length - 1) {
    const A = a.path[a.i], B = a.path[a.i + 1], seg = dist(A, B) || 1e-6, rem = seg - a.s;
    if (left < rem) { a.s += left; left = 0; } else { left -= rem; a.i++; a.s = 0; }
  }
  const A = a.path[a.i], B = a.path[Math.min(a.i + 1, a.path.length - 1)], seg = dist(A, B) || 1;
  a.pos = [A[0] + (B[0] - A[0]) * a.s / seg, A[1] + (B[1] - A[1]) * a.s / seg];
  return a.i >= a.path.length - 1;
}

function step(dtReal) {
  const dtSim = dtReal * speed * CFG.minutosPorSegundo / 60, t = S.t, mv = Math.sqrt(speed);
  if (t < CFG.fin) {
    // Los peatones y los autos usan sus respectivas entradas del plano.
    for (let k = poisson(lambda("peaton", t) * dtSim); k--;) { S.peaton++; spawnPerson("peaton", null); }
    for (let k = poisson(lambda("auto", t) * dtSim); k--;) {
      const gate = chooseGate(nodes.coches);
      const slot = slots.find(s => !s.car);
      const p = [gate.p, ...route(gate.cell, slot ? slot.cell : nodes.lotIn, true)];
      if (slot) {
        const car = { path: [...p, slot.p], i: 0, s: 0, pos: p[0].slice(), state: "in", slot, gate };
        slot.car = car; S.cars.push(car);
      } else {
        S.rech++;
        S.cars.push({ path: [...p, ...p.slice().reverse()], i: 0, s: 0, pos: p[0].slice(), state: "rej", gate });
        once("full", fmt(t) + " · Estacionamiento lleno: los autos se regresan.");
      }
    }
    // FES Directo: cada autobús baja lo acumulado desde el anterior
    S.busClock += dtSim;
    if (S.busClock >= CFG.bus.frecuencia) {
      S.busClock -= CFG.bus.frecuencia;
      const m = integral(u => lambda("directo", u), t - CFG.bus.frecuencia, t), n = poisson(m);
      if (n > 0) { S.buses.push({ x: 0, n, phase: "in", wait: 0 }); S.busCount++; S.lastBus = n; }
    }
  }
  // Lluvia: dV/dt = A·r(t)/1000 − b·V
  const r = $("rain").checked ? rainRate(t) : 0;
  S.V = Math.max(0, S.V + (CFG.lluvia.area * r / 1000 - CFG.lluvia.drenaje * S.V) * dtSim);
  if (r > 4) once("rain", fmt(t) + " · Empieza a llover: el agua se acumula junto al A4.");
  S.t += dtSim;

  // Autobuses
  for (const b of S.buses) {
    if (b.phase === "in") { b.x = Math.min(1, b.x + dtReal * 0.9 * mv); if (b.x === 1) { b.phase = "stop"; for (let i = 0; i < b.n; i++) { S.directo++; spawnPerson("directo", null, { delay: i * .06 }); } if (b.n > 4) say(fmt(t) + " · Llega un FES Directo con " + b.n * CFG.personasPorPunto + " personas.", true); } }
    else if (b.phase === "stop") { b.wait += dtReal; if (b.wait > 1.2) b.phase = "out"; }
    else b.x -= dtReal * 0.9 * mv;
  }
  S.buses = S.buses.filter(b => b.x > 0 || b.phase !== "out");
  // Autos
  for (const c of S.cars) {
    if (c.state === "parked") continue;
    if (advance(c, 260 * mv, dtReal)) {
      if (c.state === "in") { c.state = "parked"; spawnPerson("auto", c.slot.p, { car: c }); }
      else c.state = "gone";
      if (c.state === "gone" && c.slot) c.slot.car = null;
    }
  }
  S.cars = S.cars.filter(c => c.state !== "gone");
  // Personas
  for (const p of S.people) {
    if (p.delay > 0) { p.delay -= dtReal; continue; }
    if (p.state === "inside") {
      if (S.t >= p.leave) {
        p.state = "out"; p.i = 0; p.s = 0;
        const back = route(p.origin, p.building, true).slice().reverse();
        p.path = p.kind === "auto" ? [...back, p.car.slot.p] : p.gate ? [...back, p.gate.p] : back;
      }
      continue;
    }
    const prev = p.i, done = advance(p, 190 * mv, dtReal);
    if (p.state === "in" && p.cafe && prev < p.cafeIdx && p.i >= p.cafeIdx) { if (rand() < CFG.pBotella) spawnBottle(p.cafe); p.cafe = null; }
    if (done) {
      if (p.state === "in") p.state = "inside";
      else { p.state = "gone"; if (p.kind === "auto") { const c = p.car, back = route(c.gate.cell, c.slot.cell, true).slice().reverse(); c.path = [c.slot.p, ...back, c.gate.p]; c.i = 0; c.s = 0; c.state = "out"; } }
    }
  }
  S.people = S.people.filter(p => p.state !== "gone");
  // Botellas
  for (const b of S.bottles) if (advance(b, 170 * mv, dtReal)) { b.done = true; S.pet++; S.petDist += b.len * CFG.mPorUnidad; }
  S.bottles = S.bottles.filter(b => !b.done);

  const occ = slots.filter(s => s.car).length / slots.length;
  if (!S.occ.length || S.t - S.occ[S.occ.length - 1][0] > .05) S.occ.push([S.t, occ]);
  if (occ > .85) once("occ", fmt(t) + " · El estacionamiento pasa del 85 %.");
  if (t >= 6.75 && t < 7) once("first", fmt(t) + " · Primera ola: faltan 15 minutos para las clases de las 7.");
  if (t >= CFG.fin) once("end", "22:00 · Termina el día. Todos salen por donde llegaron.");
  if (t >= CFG.fin && !S.people.length && !S.cars.length && !S.bottles.length) S.done = true;
}
const fmt = t => { const h = Math.floor(t), m = Math.floor((t - h) * 60); return String(h).padStart(2, "0") + ":" + String(m).padStart(2, "0"); };

// ===== Dibujo =====
const scene = $("scene"), ctx = scene.getContext("2d"), chart = $("chart"), cctx = chart.getContext("2d");
let scale = 1, dpr = 1;
function resize() {
  dpr = Math.min(2, devicePixelRatio || 1);
  const r = scene.getBoundingClientRect(); scale = r.width / W;
  scene.width = Math.round(r.width * dpr); scene.height = Math.round(r.height * dpr);
  const c = chart.getBoundingClientRect(); chart.width = Math.round(c.width * dpr); chart.height = Math.round(c.height * dpr);
}
const probe = document.createElement("i"); probe.hidden = true; document.body.append(probe);
const col = name => { probe.style.color = `var(${name})`; return getComputedStyle(probe).color; };
let C = {};
function colors() { C = { directo: col("--directo"), peaton: col("--peaton"), auto: col("--auto"), ochre: col("--ochre"), agua: col("--agua"), clay: col("--clay"), forest: col("--forest"), ink: col("--ink"), muted: col("--muted"), line: col("--line") }; }
function dot(p, r, fill) { ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, 7); ctx.fillStyle = fill; ctx.fill(); }
function label(text, p, color) { ctx.font = `600 ${13 / scale}px system-ui,sans-serif`; ctx.lineWidth = 4 / scale; ctx.strokeStyle = "rgba(255,255,255,.9)"; ctx.strokeText(text, p[0], p[1]); ctx.fillStyle = color; ctx.fillText(text, p[0], p[1]); }
function draw() {
  ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);
  ctx.clearRect(0, 0, W, H);
  const u = 1 / scale;                           // un pixel CSS en unidades del mapa
  if (SHOW_GRID) { for (let c = 0; c < cost.length; c++) if (cost[c] !== 1) { const [x, y] = posOf(c); ctx.fillStyle = cost[c] ? "rgba(0,120,255,.18)" : "rgba(255,0,0,.25)"; ctx.fillRect(x - 2, y - 2, 4, 4); } }
  // agua
  if (S.V > .05) { const r = Math.sqrt(S.V) * 14; ctx.save(); ctx.translate(...nodes.aguaP); ctx.scale(1, .55); dot([0, 0], r, "rgba(17,99,140,.45)"); ctx.restore(); }
  // estacionamiento
  ctx.lineWidth = 1.2 * u;
  for (const s of slots) { ctx.save(); ctx.translate(...s.p); ctx.rotate(Math.atan2(CFG.estacionamiento.u[1], CFG.estacionamiento.u[0])); ctx.strokeStyle = "rgba(56,68,80,.35)"; ctx.strokeRect(-8, -5, 16, 10); if (s.car && s.car.state === "parked") { ctx.fillStyle = C.auto; ctx.fillRect(-7, -4, 14, 8); } ctx.restore(); }
  // contenedores
  [["act", nodes.contActP], ["prop", nodes.contPropP]].forEach(([k, list]) => list.forEach(p => {
    const on = k === active, s = Math.max(9, 7 * u);
    ctx.lineWidth = 2 * u; ctx.strokeStyle = on ? C.forest : "rgba(24,50,41,.35)"; ctx.fillStyle = on ? C.forest : "rgba(255,255,255,.7)";
    ctx.fillRect(p[0] - s / 2, p[1] - s / 2, s, s); ctx.strokeRect(p[0] - s / 2, p[1] - s / 2, s, s);
  }));
  // cafeterías
  nodes.cafes.forEach(c => { dot(c.p, Math.max(8, 6 * u), C.ochre); ctx.fillStyle = "#fff"; ctx.font = `700 ${Math.max(10, 9 * u)}px system-ui`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("C", c.p[0], c.p[1] + .5); });
  ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
  // autobús
  for (const b of S.buses) {
    const puerta = nodes.peato[0].p;
    const [a, z, k] = b.x < .85
      ? [CFG.bus.desde, puerta, b.x / .85]
      : [puerta, CFG.bus.hasta, (b.x - .85) / .15];
    const p = [a[0] + (z[0] - a[0]) * k, a[1] + (z[1] - a[1]) * k];
    ctx.save(); ctx.translate(...p); ctx.rotate(Math.atan2(z[1] - a[1], z[0] - a[0])); ctx.fillStyle = C.directo; ctx.beginPath(); ctx.roundRect(-20, -7, 40, 14, 4); ctx.fill(); ctx.fillStyle = "rgba(255,255,255,.7)"; ctx.fillRect(-14, -4, 26, 3); ctx.restore();
  }
  // autos en movimiento
  for (const c of S.cars) if (c.state !== "parked") { ctx.fillStyle = c.state === "rej" ? C.clay : C.auto; ctx.fillRect(c.pos[0] - 7, c.pos[1] - 4, 14, 8); }
  // personas
  const r = Math.max(2.4 * u, 3.2);
  for (const p of S.people) if (p.state !== "inside" && !(p.delay > 0)) dot([p.pos[0] + p.jitter[0], p.pos[1] + p.jitter[1]], r, C[p.kind]);
  for (const b of S.bottles) dot(b.pos, r * .7, C.ochre);
  // rótulos
  label("Parada FES Directo", [CFG.parada[0] - 30, CFG.parada[1] - 18], C.directo);
  label("Estacionamiento", [slots[0].p[0] - 95, slots[0].p[1] - 18], C.auto);
}
function drawChart() {
  const w = chart.width / dpr, h = chart.height / dpr, L = 34, R = 42, T = 8, B = 20;
  cctx.setTransform(dpr, 0, 0, dpr, 0, 0); cctx.clearRect(0, 0, w, h);
  const X = t => L + (t - CFG.inicio) / (CFG.fin - CFG.inicio) * (w - L - R);
  const series = [["directo", C.directo, 1], ["peaton", C.peaton, 1], ["auto", C.auto, 1.3]];
  let max = 0; for (let t = CFG.inicio; t <= CFG.fin; t += .05) series.forEach(([k, , f]) => max = Math.max(max, lambda(k, t) * CFG.personasPorPunto * f));
  max = Math.ceil(max / 200) * 200;
  const Y = v => T + (1 - v / max) * (h - T - B);
  cctx.font = "12px system-ui,sans-serif"; cctx.fillStyle = C.muted; cctx.strokeStyle = C.line; cctx.lineWidth = 1;
  for (let v = 0; v <= max; v += max / 2) { cctx.beginPath(); cctx.moveTo(L, Y(v)); cctx.lineTo(w - R, Y(v)); cctx.stroke(); cctx.fillText(String(v), 2, Y(v) + 4); }
  const step = w < 520 ? 4 : 2;
  for (let t = CFG.inicio; t <= CFG.fin; t += step) cctx.fillText(t + " h", X(t) - 10, h - 4);
  series.forEach(([k, c, f]) => { cctx.beginPath(); for (let t = CFG.inicio; t <= CFG.fin; t += .05) cctx[t === CFG.inicio ? "moveTo" : "lineTo"](X(t), Y(lambda(k, t) * CFG.personasPorPunto * f)); cctx.strokeStyle = c; cctx.lineWidth = 2; cctx.stroke(); });
  if (S.occ.length > 1) { cctx.beginPath(); S.occ.forEach(([t, o], i) => cctx[i ? "lineTo" : "moveTo"](X(Math.min(t, CFG.fin)), T + (1 - o) * (h - T - B))); cctx.strokeStyle = C.clay; cctx.setLineDash([4, 3]); cctx.lineWidth = 1.6; cctx.stroke(); cctx.setLineDash([]); }
  cctx.fillStyle = C.clay; cctx.fillText("100 %", w - R + 2, T + 8);
  const xt = X(Math.min(S.t, CFG.fin)); cctx.strokeStyle = C.ink; cctx.lineWidth = 1; cctx.beginPath(); cctx.moveTo(xt, T); cctx.lineTo(xt, h - B); cctx.stroke();
}
const fmtN = n => n.toLocaleString("es-MX");
function hud() {
  const t = Math.min(S.t, CFG.fin), P = CFG.personasPorPunto;
  $("clock").firstChild.nodeValue = fmt(t);
  const next = CFG.clases.find(c => c > t);
  $("phase").textContent = t >= CFG.fin ? "Fin de la jornada" : next ? "Próximas clases a las " + next + ":00" : "Últimas clases";
  $("s-campus").textContent = fmtN(S.people.length * P);
  $("s-directo").textContent = fmtN(S.directo * P);
  $("s-bus").textContent = S.busCount ? S.busCount + " autobuses · el último bajó " + S.lastBus * P : "Sin autobuses todavía";
  $("s-peaton").textContent = fmtN(S.peaton * P);
  const occ = slots.filter(s => s.car).length / slots.length;
  $("s-park").textContent = Math.round(occ * 100) + " %"; $("s-meter").style.width = occ * 100 + "%";
  $("s-rech").textContent = S.rech ? fmtN(S.rech * P) + " autos sin lugar" : "Ningún auto sin lugar";
  $("s-pet").textContent = fmtN(S.pet * P);
  $("s-dist").textContent = `Distancia media cafetería→contenedor: ${Math.round(nodes.dAct)} m de referencia · ${Math.round(nodes.dProp)} m propuestos`;
  $("s-agua").textContent = S.V.toFixed(1) + " m³";
}

// ===== Ciclo =====
let running = !reduced, last = 0;
function frame(ts) {
  const dt = Math.min(.05, (ts - (last || ts)) / 1000); last = ts;
  if (running && !S.done) step(dt);
  if (S.done && running) setRunning(false);
  draw(); drawChart(); hud();
  requestAnimationFrame(frame);
}
function setRunning(v) { running = v; $("play").textContent = running ? "Pausar" : S.done ? "Ver otra vez" : "Reproducir"; }
$("play").onclick = () => { if (!S) return; if (S.done) reset(); setRunning(!running || S.done); };
$("reset").onclick = () => { if (!S) return; reset(); setRunning(true); };
$("speed").onchange = e => speed = +e.target.value;
[["c-act", "act"], ["c-prop", "prop"]].forEach(([id, k]) => $(id).onclick = () => { active = k; $("c-act").setAttribute("aria-pressed", k === "act"); $("c-prop").setAttribute("aria-pressed", k === "prop"); if (S) say(k === "prop" ? "Contenedores propuestos: centroide ponderado de las cafeterías que atiende cada uno." : "Contenedores de referencia del proyecto PET."); });
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", colors);
new MutationObserver(colors).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
const ro = new ResizeObserver(resize); ro.observe($("map")); ro.observe(chart);

async function boot() {
  const img = $("base");
  try {
    const [entradas, cafes, contenedores] = await Promise.all([
      window.CampusPuntos.entradas(), window.CampusPuntos.cafeterias(),
      fetch("legacy/puntos.json").then(r => { if (!r.ok) throw new Error("Sin contenedores."); return r.json(); })
    ]);
    CFG.entradas = entradas;
    CFG.cafeterias = cafes.map(c => ({ n: c.nombre, p: [c.x, c.y], w: 1 }));
    CFG.contenedoresActuales = contenedores.filter(p => p.categoria === "Contenedor de PET" && Number.isFinite(p.x) && Number.isFinite(p.y))
      .map(p => [p.x, p.y]);
    if (!CFG.contenedoresActuales.length) throw new Error("Sin contenedores.");
    buildGrid(img);
    conectarRejilla(snap(CFG.parada));
  } catch (e) {
    $("loading").textContent = "No se pudo cargar el plano o sus ubicaciones. Recarga la página.";
    return;
  }
  const cell = p => snap(p);
  slots = slotPositions().map(p => ({ p, cell: cell(p), car: null }));
  propuestos = centroids(CFG.cafeterias, CFG.contenedoresActuales);
  const puerta = ({ nombre, x, y }) => ({ nombre, p: [x, y], cell: cell([x, y]) });
  nodes = {
    peato: CFG.entradas.peatonales.map(puerta), coches: CFG.entradas.vehiculares.map(puerta),
    parada: cell(CFG.parada), lotPed: cell(CFG.estacionamiento.peatonal), lotIn: cell(CFG.estacionamiento.acceso),
    edificios: CFG.edificios.map(cell), aguaP: CFG.agua,
    cafes: CFG.cafeterias.map(c => ({ ...c, cell: cell(c.p) })),
    contAct: CFG.contenedoresActuales.map(cell), contProp: propuestos.map(cell),
    dAct: meanDist(CFG.cafeterias, CFG.contenedoresActuales), dProp: meanDist(CFG.cafeterias, propuestos)
  };
  nodes.contActP = nodes.contAct.map(posOf); nodes.contPropP = nodes.contProp.map(posOf);
  [nodes.parada, nodes.lotPed, ...nodes.peato.map(p => p.cell), ...nodes.coches.map(p => p.cell)].forEach(treeFrom);
  $("loading").remove();
  colors(); resize(); reset(); setRunning(running);
  if (DEBUG) window.__sim = { S: () => S, nodes, slots, cost, step };
  requestAnimationFrame(frame);
}
const img = $("base");
function errorMapa() { $("loading").textContent = "No se pudo cargar el plano. Recarga la página."; }
if (img.complete) { if (img.naturalWidth) boot(); else errorMapa(); }
else {
  img.addEventListener("load", boot, { once: true });
  img.addEventListener("error", errorMapa, { once: true });
}
})();
