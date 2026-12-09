// Apertura cinematográfica: un día en el campus contado en escenas.
// La cámara, la luz y los personajes viven en el mismo sistema de coordenadas
// que mapa_vectorizado.svg (1448 × 1086), así que los puntos de puntos.json
// sirven aquí sin conversión.
(() => {
  const film = document.querySelector("#pelicula");
  if (!film) return;
  if (new URLSearchParams(location.search).get("coords") === "1") { film.hidden = true; return; }

  const W0 = 1448, H0 = 1086, FOG_SCALE = .5;
  const quiet = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const stage = film.querySelector(".stage");
  const world = film.querySelector(".world");
  const mapImg = film.querySelector(".map");
  const fog = film.querySelector(".fog");
  const fctx = fog.getContext("2d");
  const actors = film.querySelector(".actors");
  const layers = {
    puddle: actors.querySelector(".puddle"),
    links: actors.querySelector(".links"),
    beacons: actors.querySelector(".beacons"),
    agents: actors.querySelector(".agents")
  };
  const rain = film.querySelector(".rain");
  const rctx = rain.getContext("2d");
  const clock = film.querySelector(".clock time");
  const chapters = film.querySelector(".chapters");
  const status = film.querySelector(".loading-status");
  const progress = film.querySelector(".loading-bar i");
  const beatsBox = film.querySelector(".beats");
  const NS = "http://www.w3.org/2000/svg";

  // Ubicaciones de respaldo, idénticas a puntos.json, por si el archivo no carga.
  const places = {
    fes_directo: { x: 249.99, y: 358.84 },
    agua: { x: 480.95, y: 347.84 },
    estacionamiento: { x: 766.89, y: 257.66 },
    basura: { x: 386.37, y: 526 }
  };
  const ORDER = ["fes_directo", "estacionamiento", "basura", "agua"];
  const ENTRY = { x: -30, y: 440 };
  let entradasPeatonales = [ENTRY], entradasVehiculares = [{ x: 1030, y: 165 }];
  let cafeterias = [];
  const pick = puntos => puntos[Math.floor(Math.random() * puntos.length)];

  // Cada escena define encuadre, luz y hora. "zoom" es relativo a cubrir la pantalla.
  const shots = {
    titulo:          { at: () => ({ x: 724, y: 540 }), zoom: 1,   grade: "night", fog: .96, hour: "05:58" },
    llegada:         { at: () => ({ x: (ENTRY.x + places.fes_directo.x) / 2 + 40, y: (ENTRY.y + places.fes_directo.y) / 2 }), zoom: 3.2, grade: "predawn", fog: .93, hour: "06:31" },
    fes_directo:     { at: () => places.fes_directo, zoom: 2.5, grade: "dawn", fog: .9, hour: ESCENAS.fes_directo.hora },
    estacionamiento: { at: () => places.estacionamiento, zoom: 2.4, grade: "morning", fog: .88, hour: ESCENAS.estacionamiento.hora },
    basura:          { at: () => places.basura, zoom: 2.6, grade: "noon", fog: .86, hour: ESCENAS.basura.hora },
    agua:            { at: () => places.agua, zoom: 2.9, grade: "storm", fog: .86, hour: ESCENAS.agua.hora },
    todos:           { at: () => ({ x: 520, y: 400 }), zoom: 1.15, grade: "golden", fog: 0, hour: "18:10" },
    creditos:        { at: () => ({ x: 724, y: 540 }), zoom: 1, grade: "dusk", fog: 0, hour: "19:00" }
  };
  const grades = {
    night:   "brightness(.42) saturate(.5) sepia(.5) hue-rotate(185deg) contrast(1.15)",
    predawn: "brightness(.55) saturate(.55) sepia(.45) hue-rotate(195deg) contrast(1.12)",
    dawn:    "brightness(.72) saturate(.7) sepia(.4) hue-rotate(205deg) contrast(1.08)",
    morning: "brightness(.8) saturate(.85) sepia(.42) hue-rotate(-14deg) contrast(1.08)",
    noon:    "brightness(.92) saturate(.9) sepia(.12) hue-rotate(0deg) contrast(1.04)",
    storm:   "brightness(.6) saturate(.35) sepia(.3) hue-rotate(170deg) contrast(1.15)",
    golden:  "brightness(.92) saturate(.9) sepia(.42) hue-rotate(-18deg) contrast(1.06)",
    dusk:    "brightness(.34) saturate(.6) sepia(.4) hue-rotate(-30deg) contrast(1.1)"
  };

  let scene = "titulo";
  let cam = { tx: 0, ty: 0, s: 1 };
  let shownMinutes = 358;
  let running = false;
  let last = 0;
  let mapOK = true;
  const agents = [];
  const glows = [];
  const ripples = [];
  const lit = new Set();
  let puddle = null;
  let emitters = [];
  let raining = false;
  let drops = [];

  // ---------- Carga: los títulos cubren la espera ----------
  buildBeats();
  buildBeacons();
  resetFog();
  frame(true);

  const tasks = [
    mapImg.decode ? mapImg.decode().catch(() => waitImage(mapImg)) : waitImage(mapImg),
    fetch("puntos.json").then(r => r.ok ? r.json() : Promise.reject(r.status)),
    typeof loadDeliveries === "function" ? loadDeliveries() : Promise.reject("sin entregas.js"),
    window.CampusPuntos ? window.CampusPuntos.entradas().then(data => {
      entradasPeatonales = data.peatonales;
      entradasVehiculares = data.vehiculares;
      Object.assign(ENTRY, data.peatonales[0]);
      if (scene === "titulo" || scene === "llegada") {
        hero.x = ENTRY.x; hero.y = ENTRY.y;
        if (scene === "llegada") hero.path = curve(ENTRY, heroSpot(scene));
        if (quiet) settleInstantly();
      }
      frame(true);
    }) : Promise.resolve(),
    window.CampusPuntos ? window.CampusPuntos.cafeterias().then(data => { cafeterias = data; }) : Promise.resolve()
  ];
  let settled = 0;
  tasks.forEach(task => task.finally(() => {
    settled++;
    progress.style.transform = `scaleX(${settled / tasks.length})`;
  }).catch(() => {}));

  const timeout = new Promise(resolve => setTimeout(resolve, 7000, "timeout"));
  Promise.race([Promise.allSettled(tasks), timeout]).then(result => {
    const [img, pts, del] = Array.isArray(result) ? result : [{}, {}, {}];
    if (img.status === "rejected" || !mapImg.naturalWidth) {
      mapOK = false;
      stage.classList.add("no-map");
    }
    if (pts.status === "fulfilled" && Array.isArray(pts.value)) {
      for (const p of pts.value) {
        if (places[p.problema] && Number.isFinite(p.x) && Number.isFinite(p.y) && !places[p.problema].fromFile) {
          places[p.problema] = { x: p.x, y: p.y, fromFile: true };
        }
      }
      buildBeacons();
    }
    if (del.status === "fulfilled") enrichCards(del.value);
    film.classList.add("is-ready");
    status.textContent = mapOK
      ? "Desliza hacia abajo para empezar"
      : "El mapa no cargó, pero la historia sigue. Desliza hacia abajo.";
    frame(true);
  });

  function waitImage(img) {
    return new Promise((resolve, reject) => {
      if (img.complete && img.naturalWidth) return resolve();
      img.addEventListener("load", resolve, { once: true });
      img.addEventListener("error", reject, { once: true });
    });
  }

  // ---------- Escenas ----------
  function buildBeats() {
    const template = film.querySelector("#escena-problema");
    const anchor = film.querySelector('[data-escena="todos"]');
    ORDER.forEach((id, i) => {
      const data = ESCENAS[id];
      const beat = template.content.firstElementChild.cloneNode(true);
      beat.dataset.escena = id;
      beat.style.setProperty("--accent", data.color);
      beat.querySelector(".kicker").textContent = `Problema ${i + 1} de 4 · ${data.hora}`;
      beat.querySelector("h2").textContent = data.titulo;
      beat.querySelector(".linea").textContent = data.linea;
      beat.querySelector(".pregunta").textContent = data.pregunta;
      beat.querySelector(".formal").hidden = true;
      const link = beat.querySelector("a");
      link.href = `?problema=${id}#contenido`;
      link.addEventListener("click", event => {
        if (!window.CampusVista || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        window.CampusVista.select(id);
        if (location.hash !== "#contenido") location.hash = "contenido";
        const campus = document.querySelector("#contenido");
        campus.scrollIntoView();
        campus.focus({ preventScroll: true });
      });
      beatsBox.insertBefore(beat, anchor);
    });

    const beats = [...film.querySelectorAll(".beat")];
    chapters.replaceChildren(...beats.map(beat => {
      const b = document.createElement("button");
      b.type = "button";
      b.dataset.escena = beat.dataset.escena;
      b.setAttribute("aria-label", beat.dataset.nombre || ESCENAS[beat.dataset.escena]?.titulo || beat.dataset.escena);
      b.title = b.getAttribute("aria-label");
      b.addEventListener("click", () => goTo(beat));
      return b;
    }));

    const io = new IntersectionObserver(entries => {
      for (const e of entries) if (e.isIntersecting) enter(e.target.dataset.escena);
    }, { rootMargin: "-50% 0px -50% 0px" });
    beats.forEach(beat => io.observe(beat));
  }

  function enrichCards(deliveries) {
    for (const [id, delivery] of deliveries || []) {
      const card = film.querySelector(`.beat[data-escena="${id}"] .formal`);
      const title = delivery?.problema?.titulo;
      if (card && typeof title === "string" && title.trim()) {
        card.querySelector("span").textContent = title.trim();
        card.hidden = false;
      }
    }
  }

  function enter(name) {
    if (!shots[name] || name === scene) return;
    const previous = scene;
    scene = name;
    film.dataset.escena = name;
    film.querySelectorAll(".beat").forEach(b => b.classList.toggle("is-active", b.dataset.escena === name));
    chapters.querySelectorAll("button").forEach(b => b.setAttribute("aria-current", String(b.dataset.escena === name)));
    frame();
    tickClock(shots[name].hour);
    direct(name, previous);
  }

  function goTo(beat) {
    const top = beat.getBoundingClientRect().top + scrollY;
    scrollTo({ top, behavior: quiet ? "auto" : "smooth" });
  }

  // ---------- Cámara ----------
  function frame(instant) {
    const shot = shots[scene];
    const W = stage.clientWidth, H = stage.clientHeight;
    const narrow = W < 760;
    const cover = Math.max(W / W0, H / H0);
    let zoom = shot.zoom;
    if (narrow && (scene === "todos" || scene === "titulo" || scene === "creditos")) zoom *= 1.25;
    const s = cover * zoom;
    const p = shot.at();
    const centered = scene === "titulo" || scene === "creditos";
    const ax = centered ? .5 : narrow ? .5 : .66;
    const ay = centered ? .5 : narrow ? .32 : .5;
    let tx = W * ax - p.x * s;
    let ty = H * ay - p.y * s;
    cam = { tx, ty, s };
    world.classList.toggle("instant", !!instant || quiet);
    world.style.transform = `translate(${tx}px, ${ty}px) scale(${s})`;
    mapImg.style.filter = grades[shot.grade];
    fog.style.opacity = shot.fog;
    actors.style.setProperty("--label", `${Math.max(9, 15 / zoom)}px`);
  }

  addEventListener("resize", () => requestAnimationFrame(() => { frame(true); sizeRain(); }));

  function tickClock(target) {
    const [h, m] = target.split(":").map(Number);
    const to = h * 60 + m, from = shownMinutes;
    const t0 = performance.now(), dur = quiet ? 0 : 1600;
    const step = now => {
      const k = dur ? Math.min(1, (now - t0) / dur) : 1;
      const v = Math.round(from + (to - from) * ease(k));
      clock.textContent = `${String(Math.floor(v / 60)).padStart(2, "0")}:${String(v % 60).padStart(2, "0")}`;
      if (k < 1) requestAnimationFrame(step); else shownMinutes = to;
    };
    requestAnimationFrame(step);
  }

  // ---------- Dirección de escena ----------
  const hero = makeAgent({ x: ENTRY.x, y: ENTRY.y, r: 4.2, color: "#fff6dc", kind: "hero", reveal: 80, speed: 34 });
  hero.el.classList.add("hero");

  function heroSpot(name) {
    const F = places.fes_directo, P = places.basura, A = places.agua;
    return {
      titulo: ENTRY,
      llegada: { x: F.x + 6, y: F.y + 10 },
      fes_directo: { x: F.x + 14, y: F.y + 14 },
      estacionamiento: { x: F.x + 150, y: F.y - 40 },
      basura: { x: P.x - 18, y: P.y + 10 },
      agua: { x: A.x - 22, y: A.y + 30 },
      todos: { x: A.x - 22, y: A.y + 30 },
      creditos: { x: A.x - 22, y: A.y + 30 }
    }[name];
  }

  function direct(name, previous) {
    // Los figurantes de la escena anterior salen de cuadro; el protagonista sigue.
    for (const a of agents) if (a.kind !== "hero" && !a.keep) a.leaving = true;
    emitters = [];
    raining = name === "agua";
    rain.classList.toggle("on", raining && !quiet);

    const to = heroSpot(name);
    hero.path = curve(hero, to);
    hero.speed = name === "llegada" ? 34 : 38;

    if (ORDER.includes(name)) {
      lit.add(name);
      updateBeacons();
      const p = places[name];
      glows.push({ x: p.x, y: p.y, r: 170, t: 0, dur: 2.4 });
    }

    if (name === "fes_directo") emitters.push(arrivals());
    if (name === "estacionamiento") emitters.push(cars());
    if (name === "basura") emitters.push(bottles());
    if (name === "agua") growPuddle(72);
    if (name === "todos" || name === "creditos") {
      ORDER.forEach(id => lit.add(id));
      updateBeacons();
      emitters.push(arrivals(true), cars(true), bottles(true));
      growPuddle(44);
    }
    layers.links.classList.toggle("on", name === "todos" || name === "creditos");
    if (quiet) settleInstantly();
  }

  function curve(from, to) {
    // Un arco suave entre dos puntos se lee como un paseo y no como una línea recta.
    const mx = (from.x + to.x) / 2, my = (from.y + to.y) / 2;
    const dx = to.x - from.x, dy = to.y - from.y;
    const bend = .18;
    const c = { x: mx - dy * bend, y: my + dx * bend };
    const pts = [];
    for (let i = 1; i <= 12; i++) {
      const t = i / 12, u = 1 - t;
      pts.push({ x: u * u * from.x + 2 * u * t * c.x + t * t * to.x, y: u * u * from.y + 2 * u * t * c.y + t * t * to.y });
    }
    return pts;
  }

  // La parada: la tasa de llegadas crece como la curva de la mañana.
  function arrivals(loose) {
    const F = places.fes_directo;
    let t = 0, acc = 0, n = 0;
    return dt => {
      t += dt;
      const rate = loose ? 5 : .4 + 5 / (1 + Math.exp(-(t - 5) * .8));
      acc += rate * dt;
      while (acc >= 1 && n < (loose ? 999 : 46) && agents.length < 230) {
        acc--; n++;
        const start = loose ? pick(entradasPeatonales) : ENTRY;
        const spot = { x: F.x + gauss() * 16, y: F.y + 8 + gauss() * 10 };
        const a = makeAgent({ ...start, r: 2.6, color: "#d8ccff", speed: 30 + Math.random() * 20 });
        a.path = curve(start, spot);
        if (loose) {
          // En la simulación completa, cada quien sigue hacia su destino del día.
          const goals = [places.basura, places.agua, { x: 640, y: 420 }, { x: 900, y: 560 }, { x: 560, y: 300 }];
          const cafe = cafeterias.length && Math.random() < .55 ? pick(cafeterias) : null;
          const g = cafe || pick(goals);
          a.path.push(...curve(spot, cafe ? g : { x: g.x + gauss() * 30, y: g.y + gauss() * 22 }));
          a.fadeOnArrive = true;
        }
      }
    };
  }

  // Los lugares: se llenan en orden; cuando no hay, el coche da otra vuelta.
  function cars(loose) {
    const E = places.estacionamiento;
    const slots = [];
    for (let r = 0; r < 5; r++) for (let c = 0; c < 8; c++) {
      slots.push({ x: E.x - 40 + c * 10.4 + r * 7.5, y: E.y - 14 + c * 6 - r * 7 + 18, taken: false });
    }
    let t = 0, acc = 0;
    return dt => {
      t += dt;
      acc += (loose ? .9 : 1.5) * dt;
      while (acc >= 1 && agents.length < 230) {
        acc--;
        const start = pick(entradasVehiculares);
        const free = slots.find(s => !s.taken);
        const car = makeAgent({ ...start, r: 3.4, color: "#ffcf8a", speed: 70, reveal: loose ? 0 : 30, shape: "car" });
        if (free) {
          free.taken = true;
          car.path = curve(start, { x: E.x + 60, y: E.y - 10 }).concat(free);
        } else {
          const vuelta = { x: E.x + 70, y: E.y + 60 };
          car.path = curve(start, { x: E.x + 60, y: E.y - 10 })
            .concat([{ x: E.x - 30, y: E.y + 40 }, vuelta], curve(vuelta, start));
          car.fadeOnArrive = true;
          car.el.classList.add("searching");
        }
      }
    };
  }

  // La botella: casi todas llegan; algunas se quedan en el camino.
  function bottles(loose) {
    const P = places.basura;
    let acc = 0, dropped = 0;
    return dt => {
      acc += (loose ? .8 : 1.6) * dt;
      while (acc >= 1 && agents.length < 230) {
        acc--;
        const ang = Math.random() * Math.PI * 2, dist = 60 + Math.random() * 70;
        const from = cafeterias.length ? pick(cafeterias) : { x: P.x + Math.cos(ang) * dist, y: P.y + Math.sin(ang) * dist * .6 };
        const short = !loose && dropped < 9 && Math.random() < .28;
        const k = short ? .45 + Math.random() * .2 : 1;
        const to = { x: from.x + (P.x - from.x) * k, y: from.y + (P.y - from.y) * k };
        const b = makeAgent({ ...from, r: 2.2, color: "#9ff0c0", kind: "bottle" });
        b.arc = { from, to, t: 0, dur: .9 + Math.random() * .4, short };
        if (short) dropped++;
      }
    };
  }

  function growPuddle(target) {
    if (!puddle) {
      const el = document.createElementNS(NS, "ellipse");
      el.setAttribute("class", "water");
      layers.puddle.append(el);
      puddle = { el, r: 0, target };
    }
    puddle.target = target;
  }

  function settleInstantly() {
    if (hero.path.length) { const end = hero.path[hero.path.length - 1]; hero.x = end.x; hero.y = end.y; hero.path = []; }
    glows.forEach(g => g.t = g.dur);
    if (puddle) puddle.r = puddle.target;
    if (scene !== "titulo") reveal(hero.x, hero.y, 90, 1);
    for (const g of glows) reveal(g.x, g.y, g.r, 1);
  }

  // ---------- Personajes ----------
  function makeAgent(o) {
    const el = document.createElementNS(NS, o.shape === "car" ? "rect" : "circle");
    if (o.shape === "car") { el.setAttribute("width", o.r * 2.2); el.setAttribute("height", o.r * 1.4); el.setAttribute("rx", o.r * .5); }
    else el.setAttribute("r", o.r);
    el.setAttribute("fill", o.color);
    if (o.kind && o.kind !== "hero") el.classList.add(o.kind);
    layers.agents.append(el);
    const a = { kind: "extra", speed: 30, reveal: 0, path: [], op: 0, ...o, el };
    agents.push(a);
    return a;
  }

  function update(dt) {
    for (const e of emitters) e(dt);

    for (let i = agents.length - 1; i >= 0; i--) {
      const a = agents[i];
      if (a.arc) {
        const k = Math.min(1, (a.arc.t += dt) / a.arc.dur);
        a.x = a.arc.from.x + (a.arc.to.x - a.arc.from.x) * k;
        a.y = a.arc.from.y + (a.arc.to.y - a.arc.from.y) * k - Math.sin(Math.PI * k) * 26;
        if (k >= 1) {
          if (a.arc.short) { a.arc = null; a.keep = false; a.el.classList.add("litter"); }
          else { a.arc = null; a.fadeOnArrive = true; pulse(places.basura); }
        }
      } else if (a.path.length) {
        const target = a.path[0];
        const dx = target.x - a.x, dy = target.y - a.y, d = Math.hypot(dx, dy);
        const step = a.speed * dt;
        if (d <= step) { a.x = target.x; a.y = target.y; a.path.shift(); }
        else { a.x += dx / d * step; a.y += dy / d * step; }
      } else if (a.fadeOnArrive) a.leaving = true;
      else if (a.kind !== "hero" && a.el.tagName === "circle") {
        a.x += Math.sin(performance.now() / 700 + i) * .02; // respiración leve de la multitud
      }

      a.op = a.leaving ? a.op - dt * 1.6 : Math.min(1, a.op + dt * 2);
      if (a.op <= 0 && a.leaving) { a.el.remove(); agents.splice(i, 1); continue; }
      a.el.setAttribute("opacity", a.op.toFixed(2));
      if (a.el.tagName === "rect") { a.el.setAttribute("x", a.x - a.r * 1.1); a.el.setAttribute("y", a.y - a.r * .7); }
      else { a.el.setAttribute("cx", a.x.toFixed(1)); a.el.setAttribute("cy", a.y.toFixed(1)); }
      if (a.reveal && a.x > -10 && fog.style.opacity !== "0") reveal(a.x, a.y, a.reveal, a.kind === "hero" ? .16 : .08);
    }

    for (let i = glows.length - 1; i >= 0; i--) {
      const g = glows[i];
      g.t += dt;
      const k = Math.min(1, g.t / g.dur);
      reveal(g.x, g.y, g.r * ease(k), .07);
      if (k >= 1) glows.splice(i, 1);
    }

    if (puddle) {
      puddle.r += (puddle.target - puddle.r) * Math.min(1, dt * .5);
      const A = places.agua;
      puddle.el.setAttribute("cx", A.x); puddle.el.setAttribute("cy", A.y + 8);
      puddle.el.setAttribute("rx", puddle.r.toFixed(1)); puddle.el.setAttribute("ry", (puddle.r * .52).toFixed(1));
      if (raining && Math.random() < dt * 9 && puddle.r > 8) ripple(A, puddle.r);
    }
    for (let i = ripples.length - 1; i >= 0; i--) {
      const r = ripples[i];
      r.t += dt;
      const k = r.t / 1.3;
      if (k >= 1) { r.el.remove(); ripples.splice(i, 1); continue; }
      r.el.setAttribute("rx", (r.max * k).toFixed(1));
      r.el.setAttribute("ry", (r.max * k * .5).toFixed(1));
      r.el.setAttribute("opacity", (1 - k).toFixed(2));
    }
    if (raining) drawRain(dt);
  }

  function pulse(p) {
    const el = document.createElementNS(NS, "ellipse");
    el.setAttribute("class", "ring");
    el.setAttribute("cx", p.x); el.setAttribute("cy", p.y);
    layers.puddle.append(el);
    ripples.push({ el, t: 0, max: 22 });
  }

  function ripple(A, r) {
    const el = document.createElementNS(NS, "ellipse");
    el.setAttribute("class", "ring");
    el.setAttribute("cx", A.x + gauss() * r * .4);
    el.setAttribute("cy", A.y + 8 + gauss() * r * .2);
    layers.puddle.append(el);
    ripples.push({ el, t: 0, max: 6 + Math.random() * 8 });
  }

  // ---------- Faros ----------
  function buildBeacons() {
    layers.beacons.replaceChildren();
    layers.links.replaceChildren();
    const chain = ORDER.map(id => places[id]);
    const path = document.createElementNS(NS, "path");
    path.setAttribute("d", "M" + chain.map(p => `${p.x} ${p.y}`).join(" L"));
    path.setAttribute("pathLength", "1");
    layers.links.append(path);
    for (const id of ORDER) {
      const p = places[id], data = ESCENAS[id];
      const g = document.createElementNS(NS, "g");
      g.setAttribute("class", "beacon");
      g.dataset.id = id;
      g.setAttribute("transform", `translate(${p.x} ${p.y})`);
      g.style.setProperty("--c", data.color);
      g.innerHTML = `<circle class="halo" r="16"/><circle class="core" r="6.5"/><text y="-16">${data.titulo}</text>`;
      layers.beacons.append(g);
    }
    updateBeacons();
  }

  function updateBeacons() {
    layers.beacons.querySelectorAll(".beacon").forEach(g => {
      g.classList.toggle("lit", lit.has(g.dataset.id));
      g.classList.toggle("active", g.dataset.id === scene);
    });
  }

  // ---------- Niebla: la luz se queda donde alguien ya pasó ----------
  function resetFog() {
    fog.width = W0 * FOG_SCALE; fog.height = H0 * FOG_SCALE;
    fctx.globalCompositeOperation = "source-over";
    fctx.fillStyle = "#05070d";
    fctx.fillRect(0, 0, fog.width, fog.height);
  }

  function reveal(x, y, r, a) {
    const X = x * FOG_SCALE, Y = y * FOG_SCALE, R = r * FOG_SCALE;
    fctx.globalCompositeOperation = "destination-out";
    const g = fctx.createRadialGradient(X, Y, 0, X, Y, R);
    g.addColorStop(0, `rgba(0,0,0,${a})`);
    g.addColorStop(.55, `rgba(0,0,0,${a * .6})`);
    g.addColorStop(1, "rgba(0,0,0,0)");
    fctx.fillStyle = g;
    fctx.beginPath(); fctx.arc(X, Y, R, 0, Math.PI * 2); fctx.fill();
  }

  // ---------- Lluvia ----------
  function sizeRain() {
    rain.width = stage.clientWidth; rain.height = stage.clientHeight;
    drops = Array.from({ length: Math.round(rain.width * rain.height / 4200) }, () => newDrop(true));
  }
  function newDrop(anywhere) {
    return { x: Math.random() * (rain.width + 200) - 100, y: anywhere ? Math.random() * rain.height : -20, v: 700 + Math.random() * 500, l: 10 + Math.random() * 16 };
  }
  function drawRain(dt) {
    rctx.clearRect(0, 0, rain.width, rain.height);
    rctx.strokeStyle = "rgba(190,220,255,.35)";
    rctx.lineWidth = 1;
    rctx.beginPath();
    for (const d of drops) {
      d.y += d.v * dt; d.x -= d.v * dt * .18;
      if (d.y > rain.height) Object.assign(d, newDrop(false));
      rctx.moveTo(d.x, d.y); rctx.lineTo(d.x + d.l * .18, d.y - d.l);
    }
    rctx.stroke();
  }
  sizeRain();

  // ---------- Juego: en la escena final, tocar el mapa trae a alguien más ----------
  stage.addEventListener("click", event => {
    if (scene !== "todos" && scene !== "creditos") return;
    const rect = stage.getBoundingClientRect();
    const x = (event.clientX - rect.left - cam.tx) / cam.s;
    const y = (event.clientY - rect.top - cam.ty) / cam.s;
    const start = pick(entradasPeatonales);
    const a = makeAgent({ ...start, r: 4, color: "#fff6dc", speed: 90 });
    a.el.classList.add("guest");
    a.path = curve(start, { x, y });
    pulse({ x, y });
  });

  // ---------- Modo presentación: flechas, espacio y F ----------
  addEventListener("keydown", event => {
    if (event.defaultPrevented || event.target.closest?.("#contenido")) return;
    if (event.target.closest?.("input, textarea, select, button, a") && event.key !== "Escape") return;
    const rect = film.getBoundingClientRect();
    if (rect.bottom < innerHeight * .5 || rect.top > innerHeight * .5) return;
    const beats = [...film.querySelectorAll(".beat")];
    const i = beats.findIndex(b => b.dataset.escena === scene);
    const next = ["ArrowRight", "ArrowDown", "PageDown", " "].includes(event.key);
    const prev = ["ArrowLeft", "ArrowUp", "PageUp"].includes(event.key);
    if (next || prev) {
      event.preventDefault();
      const j = Math.max(0, Math.min(beats.length - 1, i + (next ? 1 : -1)));
      if (next && i === beats.length - 1) document.querySelector("#contenido")?.scrollIntoView({ behavior: "smooth" });
      else goTo(beats[j]);
    }
    if (event.key === "f" || event.key === "F") {
      if (document.fullscreenElement) document.exitFullscreen?.();
      else document.documentElement.requestFullscreen?.().catch(() => {});
    }
  });

  // ---------- Bucle: solo corre mientras la película está en pantalla ----------
  new IntersectionObserver(([e]) => {
    running = e.isIntersecting;
    if (running) { last = performance.now(); requestAnimationFrame(loop); }
  }).observe(film);

  function loop(now) {
    if (!running) return;
    const dt = Math.min(.05, (now - last) / 1000);
    last = now;
    update(quiet ? .05 : dt);
    requestAnimationFrame(loop);
  }

  function ease(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function gauss() { return (Math.random() + Math.random() + Math.random() - 1.5) / 1.5; }
})();
