/* Nikit Engineers site. Views are routed on the hash, as on the live site:
   #a-<application>, #m-<machine>, anything else is a section of the home page. */
{
const $ = id => document.getElementById(id), root = document.documentElement;
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
S.forEach(x => { x.n = x.n.replace(" — ", "\u00a0— "); }); /* keep the dash with the name when it wraps */
const SY = Object.fromEntries(S.map(x => [x.s, x])), AP = Object.fromEntries(A.map(a => [a.s, a]));
const pic = x => x.i || x.s;
const back = k => { const c = IMG[k] || ["#eceeef", "#d5d9db"]; return `--t:${c[0]};--b:${c[1]}`; };
const file = k => FILE[k] || k; /* several machines share one photograph */
const src = k => `img/${file(k)}.webp`;
/* thumbnails load a small copy; anything shown large, or on a sharp screen, gets the 4K one */
const set = (k, sizes) => `src="${src(k)}" srcset="img/s/${file(k)}.webp 800w, ${src(k)} ${WIDE[file(k)] || 3840}w" sizes="${sizes}"`;
const shot = (k, alt = "", lazy = true, sizes = "(max-width:900px) 45vw, 330px") => `<span class="shot" style="${back(k)}"><img ${set(k, sizes)} alt="${esc(alt)}"${lazy ? ' loading="lazy"' : ""} decoding="async"></span>`;
const inch = v => ({ 0.25: "¼", 0.5: "½", 0.75: "¾" }[v] || (v % 1 ? Math.floor(v) + { 0.25: "¼", 0.5: "½", 0.75: "¾" }[v % 1] : v)) + "″";
const dash = s => s.replace(" — ", ": ").replace(/(\d) (m|mm|Wh|W|days)\b/g, "$1\u00a0$2"), sent = s => dash(s).split(" · ").map(cap).join(". ");
const cap = s => s[0].toUpperCase() + s.slice(1);

/* play a drawing once, when it is first seen; everything is already visible without it */
const once = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { once.unobserve(e.target); e.target.classList.add("go"); } }), { threshold: .25 });

/* ---------- hero ---------- */
const hero = { run: null };
{
  const state = s => {
    root.classList.toggle("arc", s === "arc");
    $("rerun").disabled = s === "arc"; $("rerun").textContent = s === "arc" ? "Welding" : "Run the weld again";
    if (s === "lost") { $("weld").hidden = true; $("still").hidden = false; }
  };
  const scene = window.Weld && Weld.init({ canvas: $("weld"), anchor: $("anchor"), onState: state, onAngle: d => { $("deg").textContent = Math.round(d) + "°"; } });
  if (!scene) { $("weld").hidden = true; $("still").hidden = false; $("read").hidden = true; }
  else {
    window.nikitWeld = scene;
    $("rerun").addEventListener("click", () => scene.run());
    if (calm.matches) scene.finish();
    else hero.run = () => { hero.run = null; setTimeout(() => scene.run(), 1300); };
    calm.addEventListener("change", () => { if (calm.matches) scene.finish(); });
  }
}

/* ---------- applications ---------- */
$("appList").innerHTML = A.map(a => `<li><a href="#a-${a.s}" data-a="${a.s}">${esc(a.n)}<small>${a.x.length} systems</small></a></li>`).join("");
let appTurn = 0;
const showApp = s => {
  const a = AP[s], x = SY[a.h[0]], stage = $("appStage"), turn = ++appTurn, next = document.createElement("div");
  document.querySelectorAll("#appList a").forEach(el => el.classList.toggle("on", el.dataset.a === s));
  next.innerHTML = `${shot(pic(x), x.n, false, "700px")}<h3>${esc(a.t)}</h3><p>${esc(a.d)}</p>
    <div class="leads">${a.h.map(m => `<a href="#m-${m}" data-morph>${shot(pic(SY[m]), "", false)}${esc(SY[m].c)}</a>`).join("")}</div>
    <div class="btns" style="margin-top:22px"><a class="btn" href="#a-${s}">See all ${a.x.length} ${esc(a.n)} systems</a></div>`;
  const go = () => { if (turn === appTurn) stage.replaceChildren(...next.childNodes); };
  if (!stage.children.length) return go();
  /* keep the current preview until the next pictures are ready, so it never goes blank */
  Promise.race([Promise.all([...next.querySelectorAll("img")].map(im => im.decode().catch(() => {}))), new Promise(r => setTimeout(r, 1500))]).then(go);
};
{
  let cur = "data-centre", t; showApp(cur);
  const pick = e => { const el = e.target.closest("[data-a]"); if (!el || el.dataset.a === cur) return; clearTimeout(t); t = setTimeout(() => showApp(cur = el.dataset.a), e.type === "focusin" ? 0 : 70); };
  $("appList").addEventListener("pointerover", e => { if (e.pointerType === "mouse") pick(e); }); $("appList").addEventListener("focusin", pick);
}

/* ---------- data centre: a live 3D model with a guided tour; a still picture stands in where WebGL is missing ---------- */
function plant(el) {
  const name = i => cap(MX[i][2]), size = i => MX[i][3] == null ? "Any section" : `${inch(MX[i][3])}–${MX[i][4] === 1.5 ? "1½″" : inch(MX[i][4])}`, STOP = 6200, STAGE = 6000;
  el.innerHTML = `<div class="plant">
      <div class="stage"><img src="img/dc-plant.webp" srcset="img/s/dc-plant.webp 800w, img/dc-plant.webp 3840w" sizes="100vw" width="3840" height="2160" loading="lazy" alt="Data centre cooling plant seen from above: chillers, heat exchangers, mechanical room and cooling towers along the back, server hall in front, pump skid at the front left">
        <canvas aria-hidden="true"></canvas>
        <div class="tags">${Plant.PLACES.map(p => `<span class="place"><i>${esc(p[0])}</i></span>`).join("")}${MX.map((r, i) => `<button class="spot" type="button" data-i="${i + 1}" aria-label="${esc(name(i))}"><b>${i + 1}</b><span>${esc(name(i))}<small>${size(i)}</small></span></button>`).join("")}</div>
      </div>
      <p class="key"><span>Cold supply</span><span>Warm return</span><em>Drag to turn</em></p>
      <div class="menu"><ol>${MX.map((r, i) => `<li><button type="button" data-i="${i + 1}" aria-pressed="false"><b>${i + 1}</b>${esc(name(i))}</button></li>`).join("")}</ol>
        <div class="ride"><button class="btn line" type="button" data-tour="work">How it works</button><button class="btn line" type="button" data-tour="parts">Tour the parts</button></div></div>
      <button class="btn line back" type="button" data-i="0" hidden>Whole plant</button>
      <div class="part"></div></div>`;
  const q = s => el.querySelector(s), box = q(".plant"), stage = q(".stage"), canvas = q("canvas"), menu = q(".menu"), list = q("ol"), part = q(".part"), rides = [...el.querySelectorAll("[data-tour]")], whole = q('[data-i="0"]'), spots = [...el.querySelectorAll(".spot")], places = [...el.querySelectorAll(".place")];
  let sel = 0, beat = 0, tour = "", timer = 0, engine = null, met = false, touched = false, inView = false;
  const put = (e, [x, y]) => { e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; };
  const off = () => matchMedia("(min-width:981px)").matches ? menu.getBoundingClientRect().right - stage.getBoundingClientRect().left + 12 : 0;
  const frame = f => { f.pins.forEach((p, i) => put(spots[i], p)); f.places.forEach((p, i) => put(places[i], p)); };
  /* the still picture keeps the same pins, measured from the same model */
  const flat = () => { box.classList.add("flat"); const o = off(), W = stage.clientWidth - o, H = stage.clientHeight, w = Math.min(W, H * 16 / 9), h = w * 9 / 16, x = o + (W - w) / 2, y = (H - h) / 2, at = p => [x + p[0] / 100 * w, y + p[1] / 100 * h]; stage.style.setProperty("--o", o + "px"); frame({ pins: STILL.pins.map(at), places: STILL.places.map(at) }); };
  const fitted = () => { stage.style.setProperty("--o", off() + "px"); engine.size(off()); };
  const show = i => {
    if (!i) { part.innerHTML = `<div><h3>One loop, ten welded parts</h3><p>Cold water leaves the chillers, crosses the server hall and comes back warm through the pump skid. Pick a part to fly to it.</p></div>`; return; }
    const [m, , , , , mat, d] = MX[i - 1], x = SY[m];
    part.innerHTML = `<div><h3>${esc(name(i - 1))}</h3><p>${esc(XPD[i - 1])}</p><dl><div><dt>Pipe size</dt><dd>${size(i - 1)}</dd></div><div><dt>Material</dt><dd>${mat === "SS" ? "Stainless steel" : "Mild steel"}</dd></div><div><dt>Delivery</dt><dd>${esc(d)}</dd></div></dl></div>
      <a href="#m-${m}" data-morph>${shot(pic(x))}<span>Welded on the ${esc(x.n)}</span></a>`;
  };
  const set = (i, scene = 0) => {
    sel = i; beat = 0; box.classList.remove("cycle"); box.classList.toggle("zoomed", !!i); whole.hidden = !i;
    el.querySelectorAll(".spot,ol button").forEach(b => { const on = +b.dataset.i === i; b.classList.toggle("on", on); if (!b.classList.contains("spot")) b.setAttribute("aria-pressed", on); });
    const b = i && list.children[i - 1]; if (b && list.scrollWidth > list.clientWidth + 4) list.scrollTo({ left: b.offsetLeft - list.offsetLeft - 16, behavior: calm.matches ? "auto" : "smooth" });
    show(i); engine && engine.select(i, false, scene);
  };
  /* the working cycle: five stops that follow the water once round the loop */
  const work = n => { set(0, n); beat = n; box.classList.add("cycle"); whole.hidden = false; part.innerHTML = `<div class="beat"><h3>${esc(CYCLE[n - 1][0])}</h3><p>${esc(CYCLE[n - 1][1])}</p><div role="img" aria-label="Step ${n} of ${CYCLE.length}">${CYCLE.map((c, i) => `<i class="${i < n - 1 ? "done" : i === n - 1 ? "now" : ""}"></i>`).join("")}</div></div>`; places.forEach((p, i) => p.classList.toggle("hot", Plant.BEATS[n - 1].names.includes(i))); };
  const ride = on => { tour = engine ? on : ""; clearTimeout(timer); box.classList.toggle("touring", !!tour); rides.forEach(b => { b.textContent = b.dataset.tour === tour ? "Pause" : b.dataset.tour === "work" ? "How it works" : "Tour the parts"; }); part.setAttribute("aria-live", tour ? "off" : "polite"); if (tour) step(); };
  const step = () => { clearTimeout(timer); if (!tour || !inView) return;
    if (tour === "work") { if (beat >= CYCLE.length) return ride("parts"); work(beat + 1); timer = setTimeout(step, STAGE); }
    else { if (sel >= MX.length) { set(0); return ride("work"); } set(sel + 1); timer = setTimeout(step, STOP); } };
  const begin = () => { /* first look: the plant builds itself from the ground, coolant starts to run, then the tour sets off */
    if (met || !engine) return; met = true; if (calm.matches) return; engine.intro(() => { box.classList.remove("building"); if (!touched) timer = setTimeout(() => { if (!touched && el.isConnected) ride("work"); }, 1200); }); };
  const load = () => { if (engine || box.classList.contains("flat")) return;
    engine = window.Plant && Plant.init({ canvas, calm, onFrame: frame }); if (!engine) { q(".ride").hidden = true; return flat(); }
    canvas.addEventListener("webglcontextlost", e => { e.preventDefault(); if (!el.isConnected) return; ride(""); set(0); engine.play(false); engine = null; q(".ride").hidden = true; flat(); });
    box.classList.add("live"); if (!calm.matches && !met) { box.classList.add("building"); engine.intro(); } fitted(); el.engine = engine; };
  show(0); part.setAttribute("aria-live", "polite"); if (calm.matches) q(".ride").hidden = true;
  new ResizeObserver(() => { if (engine) fitted(); else if (box.classList.contains("flat")) flat(); }).observe(stage);
  new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) load(); }, { rootMargin: "700px" }).observe(stage);
  new IntersectionObserver(es => { const e = es[es.length - 1], was = inView; inView = e.isIntersecting; if (!el.isConnected) return engine && engine.free(); if (inView) load(); if (engine) engine.play(inView && !calm.matches); if (inView && !was && tour) { clearTimeout(timer); timer = setTimeout(step, 1200); } if (!inView) clearTimeout(timer); }, { threshold: .02 }).observe(stage);
  new IntersectionObserver((es, o) => { if (es.some(e => e.isIntersecting)) { load(); begin(); if (met) o.disconnect(); } }, { threshold: .35 }).observe(stage);
  el.addEventListener("click", e => { const b = e.target.closest("[data-i],[data-tour]"); if (!b) return; touched = true; box.classList.remove("building"); const t = b.dataset.tour; if (t) { if (t === tour) return ride(""); if (t === "parts" ? sel >= MX.length : beat >= CYCLE.length) set(0); return ride(t); } ride(""); set(+b.dataset.i === sel ? 0 : +b.dataset.i); });
  canvas.addEventListener("pointerdown", () => { touched = true; if (tour) ride(""); });
}

/* ---------- BESS container: a live 3D model that comes apart, gets welded and closes up again ---------- */
function crate(el) {
  el.innerHTML = `<div class="crate">
      <div class="bay"><img src="img/bess-exploded.webp" srcset="img/s/bess-exploded.webp 800w, img/bess-exploded.webp 3840w" sizes="100vw" width="3840" height="2160" loading="lazy" alt="20 ft battery container taken apart: battery racks, base and roof frames, roof panel, side walls, doors and equipment mounting">
        <canvas aria-hidden="true"></canvas><svg aria-hidden="true">${CRATE.map(() => `<g><path class="halo"/><path/><circle r="5"/></g>`).join("")}</svg>
        ${CRATE.map((c, i) => `<button class="tag" type="button" data-i="${i + 1}"><b>${i + 1}</b><span>${esc(c[0])}${c[1] ? `<small>${esc(c[1])}</small>` : ""}</span></button>`).join("")}</div>
      <button class="btn line whole" type="button" data-i="0" hidden>Whole container</button>
      <ol class="picks">${CRATE.map((c, i) => `<li><button type="button" data-i="${i + 1}" aria-pressed="false"><b>${i + 1}</b>${esc(c[0])}</button></li>`).join("")}</ol>
      <div class="desk"><div class="tell" aria-live="polite"></div>
        <div class="work"><label class="slide"><span>Closed</span><input type="range" min="0" max="100" value="100" aria-label="Take the container apart"><span>Taken apart</span></label>
          <div class="btns"><button class="btn" type="button" data-build>Watch it being built</button><button class="btn line" type="button" data-zoom="img/bess-interior.webp" aria-label="Enlarge the finished container">See the finished interior</button></div></div></div></div>`;
  const q = s => el.querySelector(s), all = s => [...el.querySelectorAll(s)], box = q(".crate"), bay = q(".bay"), canvas = q("canvas"), svg = q("svg"), tell = q(".tell"), knob = q("input"), playBtn = q("[data-build]"), whole = q(".whole"), picks = q(".picks"), tags = all(".tag"), leads = [...svg.children];
  const wide = matchMedia("(min-width:981px)"), SHOW = { 101: [1], 102: [2, 4], 103: [6, 7, 8] };
  let engine = null, sel = 0, beat = 0, tour = false, timer = 0, met = false, touched = false, inView = false, sizes = null, held = false;
  /* each name hangs on its part by a leader line; phones show the number only */
  const lay = f => {
    const on = f.tags === 1 ? null : f.tags > 100 ? SHOW[f.tags] : f.tags > 10 ? [f.tags - 10] : [], big = wide.matches, u = Math.max(58, f.u); sizes = sizes || tags.map(t => [t.offsetWidth, t.offsetHeight]);
    f.pins.forEach(([x, y], i) => { const vis = !on || on.includes(i + 1), t = tags[i], g = leads[i]; t.classList.toggle("off", !vis); g.classList.toggle("off", !vis); if (!vis) return;
      if (!big) { t.style.transform = `translate(${Math.max(4, Math.min(f.W - 34, x - 15)).toFixed(1)}px,${(y - 15).toFixed(1)}px)`; return; }
      const tg = Crate.TAGS[i], { to, side } = f.tags > 100 && tg.b || tg, [w, h] = sizes[i], cx = x + to[0] * u, cy = y + to[1] * u, lx = Math.max(10, Math.min(f.W - w - 10, side === "r" ? cx : side === "l" ? cx - w : cx - w / 2)), ly = Math.max(8, Math.min(f.H - h - 8, side === "c" ? cy - h : cy - h / 2)), my = ly + h / 2;
      t.style.transform = `translate(${lx.toFixed(1)}px,${ly.toFixed(1)}px)`;
      const d = side === "c" ? `M${x.toFixed(1)} ${y.toFixed(1)}L${(lx + w / 2).toFixed(1)} ${(ly + h + 4).toFixed(1)}` : side === "r" ? `M${x.toFixed(1)} ${y.toFixed(1)}L${Math.max(lx - 34, Math.min(x, lx - 8)).toFixed(1)} ${my.toFixed(1)}H${(lx - 8).toFixed(1)}` : `M${x.toFixed(1)} ${y.toFixed(1)}L${Math.min(lx + w + 34, Math.max(x, lx + w + 8)).toFixed(1)} ${my.toFixed(1)}H${(lx + w + 8).toFixed(1)}`;
      g.children[0].setAttribute("d", d); g.children[1].setAttribute("d", d); g.children[2].setAttribute("cx", x.toFixed(1)); g.children[2].setAttribute("cy", y.toFixed(1)); });
    if (!held && engine) { const v = Math.round(f.open * 100); if (+knob.value !== v) knob.value = v; }
  };
  const flat = () => { if (!box.classList.contains("flat")) { box.classList.add("flat"); say(); } const W = bay.clientWidth, H = bay.clientHeight, w = Math.min(W, H * 16 / 9), h = w * 9 / 16, x = (W - w) / 2, y = (H - h) / 2; lay({ W, H, u: STILLB.u * w / 100, tags: sel ? sel + 10 : 1, pins: STILLB.pins.map(p => [x + p[0] / 100 * w, y + p[1] / 100 * h]) }); };
  const say = () => {
    if (beat) { const b = BUILD[beat - 1]; tell.innerHTML = `<h3>${esc(b[0])}</h3><p>${esc(b[1])}</p><div class="laps" role="img" aria-label="Step ${beat} of ${BUILD.length}" style="--t:${b[2]}ms">${BUILD.map((c, i) => `<i class="${i < beat - 1 ? "done" : i === beat - 1 ? "now" : ""}"></i>`).join("")}</div>`; return; }
    if (!sel) { tell.innerHTML = `<h3>Eight assemblies, one container</h3><p>Pick an assembly to ${box.classList.contains("flat") ? "read about it" : calm.matches ? "look closer, or move the slider to close the container" : "look closer, or move the slider to close the container and take it apart again"}.</p>`; return; }
    const [n, , p, m, t] = CRATE[sel - 1]; tell.innerHTML = `<h3>${esc(n)}</h3><p>${esc(p)}</p>${m ? `<dl><div><dt>Welded on</dt><dd>${esc(m)}</dd></div><div><dt>Weld time</dt><dd>${esc(t)}</dd></div></dl>` : ""}`; };
  const mark = () => { all("[data-i]").forEach(b => { const on = !!sel && +b.dataset.i === sel; b.classList.toggle("on", on); if (b.closest(".picks")) b.setAttribute("aria-pressed", on); }); whole.hidden = !sel && !beat; const b = sel && picks.children[sel - 1]; if (b && picks.scrollWidth > picks.clientWidth + 4) picks.scrollTo({ left: b.offsetLeft - picks.offsetLeft - 16, behavior: calm.matches ? "auto" : "smooth" }); };
  const pick = i => { sel = i; beat = 0; mark(); say(); if (engine) i ? engine.focus(i) : engine.home(); else if (box.classList.contains("flat")) flat(); };
  const ride = on => { tour = on && !!engine; clearTimeout(timer); box.classList.toggle("touring", tour); playBtn.textContent = tour ? "Pause" : "Watch it being built"; tell.setAttribute("aria-live", tour ? "off" : "polite"); if (tour) step(); };
  const step = () => { clearTimeout(timer); if (!tour || !inView) return; if (beat >= BUILD.length) { pick(0); timer = setTimeout(step, 9500); return; } sel = 0; beat++; mark(); say(); engine.beat(beat); timer = setTimeout(step, BUILD[beat - 1][2]); };
  const load = () => { if (engine || box.classList.contains("flat")) return;
    engine = window.Crate && Crate.init({ canvas, calm, onFrame: lay }); if (!engine) { playBtn.hidden = true; q(".slide").hidden = true; return flat(); }
    canvas.addEventListener("webglcontextlost", e => { e.preventDefault(); if (!el.isConnected) return; ride(false); engine.play(false); engine = null; playBtn.hidden = true; q(".slide").hidden = true; pick(0); flat(); });
    el.engine = engine; box.classList.add("live"); engine.size(); if (calm.matches) engine.home(); else { engine.home(true); engine.step(0); } };
  const begin = () => { if (met || !engine) return; met = true; if (calm.matches) return; engine.home(true); timer = setTimeout(() => { if (!touched && el.isConnected) ride(true); }, 9000); };
  say(); if (calm.matches) playBtn.hidden = true;
  new ResizeObserver(() => { sizes = null; if (engine) engine.size(); else if (box.classList.contains("flat")) flat(); }).observe(bay);
  document.fonts && document.fonts.ready.then(() => { sizes = null; });
  new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) load(); }, { rootMargin: "700px" }).observe(bay);
  new IntersectionObserver(es => { const was = inView; inView = es[es.length - 1].isIntersecting; if (!el.isConnected) return engine && engine.free(); if (inView) load(); if (engine) engine.play(inView && met && !calm.matches); if (inView && !was && tour) { clearTimeout(timer); timer = setTimeout(step, 1200); } if (!inView && tour) clearTimeout(timer); }, { threshold: .02 }).observe(bay);
  new IntersectionObserver((es, o) => { if (es.some(e => e.isIntersecting)) { load(); begin(); if (engine) engine.play(!calm.matches); if (met || !engine) o.disconnect(); } }, { threshold: .4 }).observe(bay);
  el.addEventListener("click", e => { const b = e.target.closest("[data-i],[data-build]"); if (!b) return; touched = true; clearTimeout(timer); if (b === playBtn) return ride(!tour); ride(false); pick(+b.dataset.i === sel ? 0 : +b.dataset.i); });
  knob.addEventListener("input", () => { touched = true; held = true; clearTimeout(timer); if (tour) ride(false); if (sel || beat) { sel = beat = 0; mark(); say(); } engine && engine.open(knob.value / 100); });
  ["change", "pointerup", "blur"].forEach(t => knob.addEventListener(t, () => { held = false; }));
  canvas.addEventListener("pointerdown", () => { touched = true; clearTimeout(timer); if (tour) ride(false); });
}

/* ---------- BESS: three cells run in parallel ---------- */
function bess(el) {
  el.innerHTML = `<ul class="run">${BESS.map(([k, , h, sub, min, time, note]) => `<li><div>${shot(k, h)}</div><div><h3>${esc(h)}</h3><p>${esc(sent(sub))}</p></div><div><div class="bar" style="--v:${min / 3}%"><i></i><b>${esc(time)}</b></div><small>${esc(cap(note).replace(/ · /g, ", "))}</small></div></li>`).join("")}</ul>
    <div class="hours"><p>Theoretical weld time per container. The cells run in parallel, so the longest bar sets the pace.</p><div>${[0, 1, 2, 3, 4, 5].map(h => `<span>${h} h</span>`).join("")}</div></div>
    <div class="day"><b>One container in one day, tentatively, with the proposed profile welders.</b><a class="btn" href="#contact" data-app="bess">Send us your drawings</a></div>`;
  once.observe(el.querySelector(".run"));
}

/* ---------- machine photographs ---------- */
$("reel").innerHTML = REEL.map(([f, h, p, s]) => `<figure><button class="zoom" type="button" data-zoom="img/${f}" aria-label="Enlarge ${esc(h)}"><img src="img/${f}" srcset="img/s/${f} 800w, img/${f} 3840w" sizes="(max-width:1280px) 84vw, 1080px" width="3840" height="1920" loading="lazy" alt="${esc(h)}"></button><figcaption><h3>${esc(h)}</h3><p>${esc(p.replace(" — ", ": "))}</p><a href="#m-${s}">See the ${esc(SY[s].c)}</a></figcaption></figure>`).join("");
{
  const r = $("reel"), step = d => { const w = r.children[1].offsetLeft - r.children[0].offsetLeft; r.scrollTo({ left: Math.round(r.scrollLeft / w + d) * w, behavior: calm.matches ? "auto" : "smooth" }); };
  $("reelPrev").addEventListener("click", () => step(-1)); $("reelNext").addEventListener("click", () => step(1));
  r.addEventListener("keydown", e => { if (e.target === r && (e.key === "ArrowRight" || e.key === "ArrowLeft")) { e.preventDefault(); step(e.key === "ArrowRight" ? 1 : -1); } });
}

/* ---------- systems: a ring that is both the light behind the machine and the pipe-size dial ---------- */
const SWEEP = 270, FROM = 135, MAXIN = 24, RAD = 262;
const deg = v => FROM + v / MAXIN * SWEEP, at = (v, r) => { const t = deg(v) * Math.PI / 180; return [+(r * Math.cos(t)).toFixed(2), +(r * Math.sin(t)).toFixed(2)]; };
const arc = (a, b, r = RAD) => `M${at(a, r)}A${r} ${r} 0 ${(b - a) / MAXIN * SWEEP > 180 ? 1 : 0} 1 ${at(b, r)}`;
const SIZES = [0, 0.5, 1, 2, 4, 6, 8, 12, 16, 24];
function catalogue(el, items, fits) {
  const st = { fam: "", fit: "", q: "", size: 0 }, id = el.id;
  const count = f => items.filter(x => x.f === f).length, listed = fits ? items.filter(x => fits[x.s] === "listed").length : 0;
  const btn = (k, v, t, n) => `<button type="button" data-k="${k}" data-v="${v}" aria-pressed="${!v}">${t}<small>${n}</small></button>`;
  const ticks = Array.from({ length: 49 }, (_, i) => { const v = i / 2, big = v % 4 === 0, [x, y] = at(v, 282), [X, Y] = at(v, big ? 300 : v % 1 ? 288 : 293); return `<path d="M${x} ${y}L${X} ${Y}"${big ? ' class="big"' : ""}/>`; }).join("");
  const labels = [0, 4, 8, 12, 16, 20, 24].map(v => { const [x, y] = at(v, 319); return `<text x="${x}" y="${y + 6}" text-anchor="middle">${v}″</text>`; }).join("");
  el.innerHTML = `<div class="tools"><div class="pick" role="group" aria-label="Engineering family">${btn("fam", "", "All", items.length)}${Object.keys(FAM).filter(count).map(f => btn("fam", f, FAM[f], count(f))).join("")}</div>
      ${fits ? `<div class="pick" role="group" aria-label="Match">${btn("fit", "", "All matches", items.length)}${btn("fit", "listed", "Catalogue-listed use", listed)}${btn("fit", "suggested", "Suggested fit", items.length - listed)}</div>` : ""}
      <input class="find" id="${id}Find" type="search" placeholder="Search machine or model code" aria-label="Search machine or model code"></div>
    <div class="gauge">
      <div class="about"></div>
      <div class="dial"><i class="disc"></i><i class="floor"></i><div class="mc"></div>
        <svg class="ring" viewBox="-336 -336 672 672" aria-hidden="true"><g class="ticks">${ticks}</g>${labels}<path class="base" d="${arc(0, 24)}"/><g class="lit"><path/><path/><path/><path/></g><g class="tip"><circle r="30"/><circle r="17"/><circle r="8"/></g></svg>
        <div class="span"><b></b><small></small></div>
        <input id="${id}Size" type="range" min="0" max="24" step="0.25" value="0" aria-label="Pipe size in inches">
        <svg class="grip" viewBox="-336 -336 672 672" aria-hidden="true"><path class="hit" d="${arc(0, 24)}"/><g class="knob"><circle class="ping" r="22"/><circle r="22"/><circle class="eye" r="7"/></g></svg></div>
      <div class="size"><div><output for="${id}Size">Any size</output><p aria-live="polite"></p></div>
        <div class="chips" role="group" aria-label="Pipe size">${SIZES.map(v => `<button type="button" data-in="${v}" aria-pressed="${!v}">${v ? inch(v) : "Any"}</button>`).join("")}</div></div>
      <div class="step"><button class="btn line" type="button" data-step="-1">Previous</button><button class="btn line" type="button" data-step="1">Next</button><span></span></div>
      <div class="rail" role="group" aria-label="Machines">${items.map(x => { const p = PIPE[x.s]; return `<button type="button" data-s="${x.s}" aria-pressed="false"><img src="img/m/s/${x.i || x.s}.webp" width="320" height="220" loading="lazy" alt=""><b>${esc(x.c)}</b><small>${esc(x.r)}</small>${p ? `<i style="--a:${p[0] / .24}%;--v:${(p[1] - p[0]) / .24}%"></i>` : ""}</button>`; }).join("")}<p class="none" hidden></p></div>
    </div>`;
  const q = s => el.querySelector(s), about = q(".about"), mc = q(".mc"), range = $(id + "Size"), out = q(".size output"), note = q(".size p"), rail = q(".rail"), none = q(".none"), knob = q(".knob"), lit = [...el.querySelectorAll(".lit path")], tip = q(".tip"), span = q(".span"), hit = q(".hit"), dial = q(".dial");
  const tiles = Object.fromEntries([...rail.querySelectorAll("[data-s]")].map(b => [b.dataset.s, b]));
  let cur = "", list = items, raf = 0, seen = calm.matches;
  /* the machine's range is welded onto the ring: a white-hot tip runs from its smallest to its largest pipe */
  const paint = (a, b, hot) => { const d = b > a ? arc(a, b) : ""; lit.forEach(p => p.setAttribute("d", d)); tip.style.opacity = hot; if (hot) tip.setAttribute("transform", `translate(${at(b, RAD)})`); };
  const weld = p => { cancelAnimationFrame(raf); if (!p) return paint(0, 0, 0); if (calm.matches || !seen) return paint(p[0], p[1], 0);
    const t0 = performance.now(), ms = 500 + 45 * (p[1] - p[0]); const f = t => { const k = Math.min(1, Math.max(0, (t - t0) / ms)), e = 1 - (1 - k) ** 3, over = Math.max(0, (t - t0 - ms) / 350);
      paint(p[0], p[0] + (p[1] - p[0]) * e, Math.max(0, 1 - over)); if (over < 1) raf = requestAnimationFrame(f); }; raf = requestAnimationFrame(f); };
  /* swap pictures only once the next one is ready, so the stage is never empty */
  const stand = (x, dir) => { const im = new Image(); im.alt = x.n; im.src = `img/m/${x.i || x.s}.webp`; const [l, t, w] = STAND[x.i || x.s]; im.style.cssText = `left:${l}%;top:${t}%;width:${w}%`; const go = () => { if (cur !== x.s) return; const old = [...mc.children]; mc.append(im);
      if (calm.matches || !old.length) return old.forEach(o => o.remove());
      im.animate([{ opacity: 0, transform: `translateX(${dir * 70}px)` }, { opacity: 1, transform: "none" }], { duration: 480, easing: "cubic-bezier(.2,.8,.2,1)" });
      old.forEach(o => { o.animate([{ opacity: 1 }, { opacity: 0, transform: `translateX(${dir * -50}px)` }], { duration: 200, fill: "forwards" }).finished.then(() => o.remove(), () => o.remove()); }); };
    im.decode().then(go, go); };
  const choose = (s, center = true) => { if (s !== cur) { const x = SY[s], p = PIPE[s], dir = items.indexOf(x) < items.findIndex(o => o.s === cur) ? -1 : 1; cur = s;
      Object.values(tiles).forEach(b => b.setAttribute("aria-pressed", b.dataset.s === s));
      about.innerHTML = `<p class="tag"><span class="code">${esc(x.c)}</span>${FAM[x.f]}${fits ? `<br>${fits[s] === "listed" ? "Catalogue-listed use" : "Suggested fit"}` : ""}</p><h3>${esc(x.n)}</h3><p>${esc(dash(x.l || x.d))}</p>${x.st ? `<dl class="keys">${x.st.map(([b, l]) => `<div><dt>${esc(l)}</dt><dd>${esc(b)}</dd></div>`).join("")}</dl>` : ""}<a class="btn" href="#m-${s}" data-morph>See the ${esc(x.c)}</a>`;
      span.classList.toggle("no", !p); span.firstChild.textContent = p ? x.r.replace(" ports", "") : x.r; span.lastChild.textContent = p ? (/ports/.test(x.r) ? "port range" : "pipe range") : "";
      stand(x, dir); weld(p); }
    const i = list.findIndex(x => x.s === s), t = tiles[s]; q(".step span").textContent = i < 0 ? "" : `${i + 1} of ${list.length}`;
    if (center && !t.hidden) rail.scrollTo({ left: t.offsetLeft - rail.offsetLeft - (rail.clientWidth - t.offsetWidth) / 2, behavior: calm.matches || !seen ? "auto" : "smooth" }); };
  const apply = () => { const v = st.size, w = st.q.trim().toLowerCase();
    const base = items.filter(x => (!st.fam || x.f === st.fam) && (!st.fit || fits[x.s] === st.fit) && (!w || `${x.c} ${x.n} ${x.d} ${x.r}`.toLowerCase().includes(w)));
    list = v ? base.filter(x => PIPE[x.s] && v >= PIPE[x.s][0] && v <= PIPE[x.s][1]) : base;
    items.forEach(x => { tiles[x.s].hidden = !list.includes(x); });
    const rated = base.filter(x => PIPE[x.s]).length;
    out.textContent = v ? inch(v) : "Any size"; out.classList.toggle("on", v > 0);
    note.textContent = v ? `${list.length} of ${rated} pipe-rated machine${rated === 1 ? "" : "s"} weld${list.length === 1 ? "s" : ""} it.` : "Drag the yellow marker round the ring, or pick a size.";
    range.value = v; range.setAttribute("aria-valuetext", v ? inch(v) : "Any size"); knob.setAttribute("transform", `translate(${at(v, RAD)})`); dial.classList.toggle("sized", v > 0);
    el.querySelectorAll("[data-in]").forEach(b => b.setAttribute("aria-pressed", +b.dataset.in === v));
    none.hidden = list.length > 0; if (!list.length) none.textContent = w ? `No machine matches “${st.q}”. Try a model code such as MPSW, POW or PW.` : `No ${st.fam ? FAM[st.fam] + " " : ""}machine here is rated for ${inch(v)} pipe. Pick another size or family.`;
    q(".step").classList.toggle("off", list.length < 2);
    if (list.length) choose(list.some(x => x.s === cur) ? cur : (list.find(x => x.st) || list[0]).s); else q(".step span").textContent = ""; };
  const size = v => { if (v !== st.size) { st.size = v; apply(); } };
  const drag = e => { const b = dial.getBoundingClientRect(), t = (Math.atan2(e.clientY - b.top - b.height / 2, e.clientX - b.left - b.width / 2) * 180 / Math.PI - FROM + 720) % 360;
    let v = t > SWEEP ? (t > (360 + SWEEP) / 2 ? 0 : MAXIN) : t / SWEEP * MAXIN; v = v < 6 ? Math.round(v * 4) / 4 : Math.round(v * 2) / 2;
    if (e.type === "pointermove" && Math.abs(v - st.size) > 14) return; size(v); };
  hit.addEventListener("pointerdown", e => { hit.setPointerCapture(e.pointerId); dial.classList.add("held"); range.focus({ preventScroll: true }); drag(e); });
  hit.addEventListener("mousedown", e => e.preventDefault()); /* keep the focus on the slider, so the arrow keys carry on from a drag */
  hit.addEventListener("pointermove", e => { if (hit.hasPointerCapture(e.pointerId)) drag(e); });
  hit.addEventListener("lostpointercapture", () => dial.classList.remove("held"));
  range.addEventListener("input", () => size(+range.value));
  $(id + "Find").addEventListener("input", e => { st.q = e.target.value; apply(); });
  q(".tools").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; [...b.parentNode.children].forEach(c => c.setAttribute("aria-pressed", c === b)); st[b.dataset.k] = b.dataset.v; apply(); });
  q(".chips").addEventListener("click", e => { const b = e.target.closest("[data-in]"); if (b) size(+b.dataset.in); });
  q(".step").addEventListener("click", e => { const b = e.target.closest("[data-step]"); if (b) choose(list[(list.findIndex(x => x.s === cur) + +b.dataset.step + list.length) % list.length].s); });
  rail.addEventListener("click", e => { const b = e.target.closest("[data-s]"); if (b) choose(b.dataset.s); });
  apply();
  const io = new IntersectionObserver(e => { if (e[0].isIntersecting) { io.disconnect(); seen = true; if (PIPE[cur]) weld(PIPE[cur]); } }, { threshold: .45 }); io.observe(dial);
}

/* ---------- world map ---------- */
{
  const px = lon => (lon + 168) * 3, py = lat => (72 - lat) * 3; let d = "";
  DOTS.split("|").forEach((row, r) => { let c = 0; (row.match(/[x.]\d+/g) || []).forEach(t => { const n = +t.slice(1); if (t[0] === "x") for (let i = 0; i < n; i++) d += `M${((c + i) * 7.2 + (r % 2 ? 3.6 : 0)).toFixed(1)} ${(r * 7.2).toFixed(1)}h0`; c += n; }); });
  const [hx, hy] = [px(PLACES[0][1]), py(PLACES[0][2])];
  $("map").innerHTML = `<svg viewBox="0 0 1044 386" role="img" aria-label="World map: Nikit works in Bengaluru, India, connected to ${PLACES.length - 1} other countries"><path d="${d}" stroke="#c6cbcd" stroke-width="4.4" stroke-linecap="round"/>
    ${PLACES.slice(1).map(([n, lo, la], i) => { const x = px(lo), y = py(la), k = Math.abs(x - hx); return `<path class="draw leg" style="--n:${i}" pathLength="1" d="M${hx} ${hy}Q${(x + hx) / 2} ${Math.min(y, hy) - k * .2} ${x} ${y}" fill="none" stroke="#000" stroke-width="1.6"/>`; }).join("")}
    ${PLACES.map(([n, lo, la, dx, dy, an], i) => `<g transform="translate(${px(lo)} ${py(la)})"><circle class="pin" style="--n:${i}" r="${i ? 6 : 11}" fill="#ffd21f" stroke="#000" stroke-width="${i ? 2.5 : 4}"/><text x="${dx}" y="${dy}" text-anchor="${an}" class="${i ? "" : "hq"}" stroke="#fff" stroke-width="5" stroke-linejoin="round" paint-order="stroke">${i ? n : "India (HQ)"}</text></g>`).join("")}</svg>
    <p>${COUNTRIES.map(c => esc(c.replace(" · ", ", "))).join("; ")}.</p>`;
  once.observe($("map"));
}

/* ---------- contact ---------- */
const copyBtn = (v, l) => `<button class="copy" type="button" data-copy="${esc(v)}" aria-label="Copy ${esc(l)}">Copy</button>`;
$("lines").innerHTML = LINES.map(([k, v], i) => `<div><dt>${k}</dt><dd>${esc(v.replace(/ – /g, "–").replace(" · ", ", "))}</dd>${i < 3 ? copyBtn(v, k.toLowerCase()) : ""}</div>`).join("");
$("centres").innerHTML = CENTRES.map(([n, , e], i) => `<li><div><b>${esc(n)} experience centre${i ? "" : ", HQ"}</b><span>${esc(e)}</span></div>${copyBtn(e, n + " email")}</li>`).join("");
$("fApp").innerHTML = `<option value="">Not sure yet</option>` + A.map(a => `<option value="${a.s}">${esc(a.n)}</option>`).join("");
$("fMach").innerHTML = `<option value="">Not sure yet</option>` + S.map(x => `<option value="${x.s}">${esc(x.c)}: ${esc(x.n)}</option>`).join("");
document.addEventListener("click", e => { const b = e.target.closest("[data-copy]"); if (!b) return;
  const say = t => { b.textContent = t; setTimeout(() => { b.textContent = "Copy"; }, 1600); };
  try { navigator.clipboard.writeText(b.dataset.copy).then(() => say("Copied"), () => say("Select to copy")); } catch (_) { say("Select to copy"); } });
/* one routine for both forms: check, send straight to the inbox, or fall back to the visitor's email app */
function desk({ form, send, note, ready, err, key, label, noun, check, write }) {
  const save = () => { try { sessionStorage.setItem(key, JSON.stringify(Object.fromEntries(new FormData(form)))); } catch (_) {} }; /* keeps an unfinished form through a reload */
  try { const d = JSON.parse(sessionStorage.getItem(key) || "{}"); for (const k in d) if (form.elements[k] && form.elements[k].type !== "checkbox") form.elements[k].value = d[k]; } catch (_) {}
  form.addEventListener("input", save);
  const live = !!SENDER.key && SENDER.hosts.includes(location.hostname), LABEL = live ? label[0] : label[1]; let busy = false;
  send.textContent = LABEL; if (live) note.textContent = `Goes straight to ${INBOX}. Delivered by Web3Forms.`;
  const tell = (cls, html) => { ready.className = "ready wide " + cls; ready.hidden = false; ready.innerHTML = html; };
  form.addEventListener("submit", async e => { e.preventDefault(); if (busy) return; const d = Object.fromEntries(new FormData(form));
    const bad = check(d); err.hidden = !bad; if (bad) { err.textContent = bad[1]; $(bad[0]).focus(); return; }
    const { name, subject, fields, body, more } = write(d);
    const txt = `To: ${INBOX}\nSubject: ${subject}\n\n${body}`, mail = `mailto:${INBOX}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    if (!live) { tell("", `<b>Your ${noun} is ready.</b> If your email app didn't open, copy this and send it to ${INBOX}.<pre>${esc(txt)}</pre>${copyBtn(txt, noun)}`); location.href = mail; return; }
    /* only a clear yes from the service counts as sent */
    busy = true; send.disabled = true; send.textContent = "Sending"; ready.hidden = true;
    const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 20000); let ok = false;
    try { const r = await fetch(SENDER.url, { method: "POST", signal: stop.signal, headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify({ access_key: SENDER.key, subject, from_name: "Nikit website", ...fields, botcheck: !!d.botcheck }) });
      ok = r.ok && (await r.json()).success === true; } catch (_) {}
    clearTimeout(timer); busy = false; send.disabled = false; send.textContent = LABEL;
    if (ok) { form.reset(); try { sessionStorage.removeItem(key); localStorage.setItem("nikit-sent", Date.now()); } catch (_) {} tell("sent", `<b>Thank you, ${esc(name)}. Your ${noun} has been sent.</b> We'll reply to ${esc(d.email.trim())}.${more || ""}`); }
    else tell("", `<b>We couldn't send your ${noun}.</b> Nothing you typed is lost. Press the button to try again, or send it by email.<p class="btns"><a class="btn line" href="${esc(mail)}">Send by email</a></p><pre>${esc(txt)}</pre>${copyBtn(txt, noun)}`);
    ready.focus({ preventScroll: true }); ready.scrollIntoView({ block: "nearest" }); });
  return save;
}
const line = k => (LINES.find(l => l[0] === k) || [])[1], dial = n => `<a href="tel:${n.replace(/\s/g, "")}">${esc(n)}</a>`, callUs = () => { const a = line("India"), b = line("International"); return a && b ? `${dial(a)} (India) or ${dial(b)} (international)` : ""; }, mailOk = m => /^\S+@\S+\.\S+$/.test(m.trim());
{
  const save = desk({ form: $("form"), send: $("send"), note: $("sendNote"), ready: $("ready"), err: $("err"), key: "nikit-enquiry", label: ["Send enquiry", "Prepare enquiry email"], noun: "enquiry",
    check: d => !d.name.trim() ? ["fName", "Add your name so we know who to reply to."] : !mailOk(d.email) ? ["fMail", "Enter a full email address, such as name@company.com."] : null,
    write: d => { const app = d.app ? AP[d.app].n : "Not sure yet", mach = d.machine ? SY[d.machine].n : "Not sure yet", call = callUs();
      return { name: d.name.trim(), subject: `Enquiry: ${d.app ? app : "application"}${d.machine ? " / " + SY[d.machine].c : ""}`,
        fields: { name: d.name.trim(), email: d.email.trim(), company: d.company || "-", country: d.country || "-", application: app, machine: mach, message: d.msg || "-" },
        body: `Name: ${d.name}\nCompany: ${d.company || "-"}\nEmail: ${d.email}\nCountry: ${d.country || "-"}\nApplication: ${app}\nMachine: ${mach}\n\n${d.msg || ""}`,
        more: call ? ` In a hurry? Call ${call}.` : "" }; } });
  document.addEventListener("click", e => { const m = e.target.closest("[data-mach]"), a = e.target.closest("[data-app]"); if (m) $("fMach").value = m.dataset.mach; if (a) $("fApp").value = a.dataset.app; if (m || a) save(); });
}
{ /* free weld: the same questions as the "Book Weld Services" form on nikitengineers.in */
  const call = callUs(); if (call) $("trialLine").innerHTML = `Rather talk it through? Call ${call}.`;
  $("demoJoint").innerHTML = joint([["Root", ""], ["Fill", ""], ["Cap", ""], ["Purge gas", ""]]).svg; once.observe($("demoJoint"));
  desk({ form: $("weldForm"), send: $("wSend"), note: $("wNote"), ready: $("wReady"), err: $("wErr"), key: "nikit-free-weld", label: ["Book my free weld", "Prepare booking email"], noun: "booking",
    check: d => !d.first.trim() ? ["wFirst", "Add your first name."] : !d.last.trim() ? ["wLast", "Add your last name."] : (d.phone.match(/\d/g) || []).length < 7 ? ["wPhone", "Enter a full phone number, with the country code if you're outside India."]
      : !mailOk(d.email) ? ["wMail", "Enter a full email address, such as name@company.com."] : !d.company.trim() ? ["wCo", "Add your company name."] : !d.need.trim() ? ["wReq", "Tell us what you need welded."] : !d.terms ? ["wOk", "Tick the box to accept the terms and conditions."] : null,
    write: d => { const name = `${d.first.trim()} ${d.last.trim()}`, v = k => (d[k] || "").trim() || "Not given", subject = `Free weld: ${d.company.trim()}`;
      const rows = [["Phone Number", v("phone")], ["Company", v("company")], ["Requirements", v("need")], ["Production Rate Per Hour", v("rate")], ["Weld Bead Required", v("bead")], ["Delivery Schedule", v("when")], ["Company Address", v("address")], ["Website", v("website")], ["Terms and Conditions", "Accepted"]];
      return { name, subject, fields: { name, email: d.email.trim(), ...Object.fromEntries(rows) }, body: [["Name", name], ["Email", d.email.trim()], ...rows].map(([k, t]) => `${k}: ${t}`).join("\n"),
        more: `<p class="btns"><a class="btn" href="${esc(`mailto:${INBOX}?subject=${encodeURIComponent("Drawings for " + subject)}`)}">Email your drawings</a></p>Or send them to ${INBOX}.` }; } });
}

/* ---------- the free weld form as a pop-up ---------- */
{ /* the one form moves into the pop-up and back, so nothing typed is ever lost */
  const pop = $("pop"), form = $("weldForm"), gap = document.createElement("div");
  const read = (s, k) => { try { return window[s].getItem(k); } catch (_) { return null; } };
  const home = () => { if (gap.isConnected) gap.replaceWith(form); };
  const open = () => { gap.style.height = form.offsetHeight + "px"; form.replaceWith(gap); $("popBody").append(form); pop.showModal(); pop.scrollTop = 0; try { sessionStorage.setItem("nikit-pop", "1"); } catch (_) {} };
  pop.addEventListener("close", home); $("popClose").addEventListener("click", () => pop.close()); addEventListener("hashchange", () => { if (pop.open) pop.close(); });
  const quiet = () => read("sessionStorage", "nikit-pop") || Date.now() - (+read("localStorage", "nikit-sent") || 0) < POPUP.quietDays * 864e5;
  const near = el => { const r = el.getBoundingClientRect(); return r.height > 0 && r.top < innerHeight * .8 && r.bottom > innerHeight * .2; };
  /* never over the opening weld, an open picture or menu, or someone already at a form */
  const busy = () => document.hidden || root.classList.contains("arc") || document.querySelector("dialog[open]") || $("top").classList.contains("open") || document.activeElement.matches("input,textarea,select") || near(form) || near($("form"));
  const due = () => { if (quiet()) return; if (busy()) return setTimeout(due, 2000); open(); };
  if (POPUP.seconds > 0 && !quiet()) setTimeout(due, POPUP.seconds * 1000);
}

/* ---------- application page ---------- */
function appPage(s) {
  const a = AP[s], fits = Object.fromEntries(a.x);
  $("page").innerHTML = `<section class="yellow pg" style="padding-bottom:clamp(40px,5vw,72px)"><div class="in"><p class="crumb" style="color:#000"><a href="#home">Home</a> / <a href="#applications">Applications</a> / ${esc(a.n)}</p>
      <div class="apphead"><div><h1 tabindex="-1">${esc(a.title)}</h1><div class="btns"><a class="btn" href="#contact" data-app="${s}">Discuss an application</a></div></div>
      <div><h3 style="font-size:26px">${esc(a.t)}</h3><p class="lead" style="margin-top:10px">${esc(a.d.replace(" — ", ": "))}</p><ul class="parts">${a.c.map(c => `<li>${esc(c)}</li>`).join("")}</ul></div></div>
      <div class="four">${a.h.map(m => `<a href="#m-${m}" data-morph>${shot(pic(SY[m]), "", false)}${esc(SY[m].n)}<small>${esc(SY[m].r)}</small></a>`).join("")}</div></div></section>
    <section class="band ink night"><div class="in"><h2 style="margin-bottom:36px">${a.x.length} systems for ${esc(a.n === "Hose" ? "hose" : a.n)}</h2><div id="appCat"></div><p class="small">* Where earlier catalogue ranges differ from later revisions, confirm the current welding range with Nikit before specifying a machine. Catalogue images and figures are from the 2026–27 editions.</p></div></section>
    ${s === "data-centre" ? `<section class="band ink"><div class="in"><h2 style="margin-bottom:36px">Where each joint runs</h2><div data-plant></div></div></section>` : ""}${s === "bess" ? `<section class="band steel"><div class="in"><h2>One container, three cells</h2><div data-crate></div><div data-bess></div></div></section>` : ""}
    <section class="band" style="padding-top:${s === "data-centre" || s === "bess" ? "" : "0"}"><div class="in"><h3 style="margin-bottom:18px">More applications</h3><div class="links">${A.filter(o => o !== a).map(o => `<a href="#a-${o.s}">${esc(o.n)}</a>`).join("")}</div></div></section>`;
  catalogue($("appCat"), a.x.map(([m]) => SY[m]), fits); blocks($("page"));
}

/* ---------- machine page ---------- */
function joint(steps) { /* the weld in section, built from the passes this machine lays */
  const names = steps.map(s => s[0]).join("|"), tee = /Outside|Fillet/.test(names) || /port|branch/i.test(steps.map(s => s[1]).join(" ")), has = r => r.test(names);
  const keys = n => /pass A/.test(n) ? ["root", "fill", "cap"] : /pass B|Inside weld/.test(n) ? ["far"] : /root/i.test(n) ? ["root"] : /fill(?!et)/i.test(n) ? ["fill"] : /cap/i.test(n) ? ["cap"] : /gas/i.test(n) ? ["gas"] : [];
  const both = has(/pass B|Inside weld/), fill = has(/fill(?!et)/i), all = has(/pass A/), gas = has(/gas/i);
  const P = (k, n, d) => `<path class="pass" data-k="${k}" style="--n:${n}" d="${d}" fill="${{ root: "#8d7a3a", fill: "#c99d1c", cap: "#ffd21f", far: "#ffd21f" }[k]}" stroke="#000" stroke-width="3" stroke-linejoin="round"/>`;
  const T = (k, x, y, t, an = "start") => `<text data-k="${k}" x="${x}" y="${y}" text-anchor="${an}">${t}</text>`, L = (k, d) => `<path data-k="${k}" d="${d}" stroke="#000" stroke-width="2" fill="none"/>`;
  const plate = 'fill="#c6cbcd" stroke="#000" stroke-width="3" stroke-linejoin="round"';
  const flow = (k, ys) => ys.map(y => `<path data-k="${k}" class="gasline" d="M${tee ? 236 : 170} ${y}H410" stroke="#5b8fd0" stroke-width="4" stroke-linecap="round" stroke-dasharray="2 14"/>`).join("");
  const svg = tee ? `<path d="M0 214h560v44H0z" ${plate}/><path d="M258 20h44v194h-44z" ${plate}/>
      ${P("root", 0, "M258 172v42h-42z")}${fill ? P("fill", 1, "M258 136q-22 56-78 78h36l42-42z") : ""}${P("cap", 2, fill ? "M258 98q-28 86-116 116h38q56-22 78-78z" : "M258 118q-26 72-96 96h54l42-42z")}${both ? P("far", 3, "M302 128q24 66 86 86h-86z") : ""}
      ${all ? "" : L("root", "M242 206 204 278") + T("root", 198, 294, "Root", "end")}${fill ? L("fill", "M224 180 112 96") + T("fill", 104, 98, "Fill", "end") : ""}${L("cap", fill ? "M192 184 112 124" : "M212 180 112 105")}${T("cap", 104, fill ? 130 : 108, all ? "Pass A" : "Cap", "end")}${both ? L("far", "M336 184 424 118") + T("far", 432, 121, all ? "Pass B" : "Inside weld") : ""}${gas && !all ? flow("gas", [282, 300]) + T("gas", 424, 297, "Purge gas") : ""}`
    : `<path d="M0 104h232l36 82v14H0zM560 104H328l-36 82v14h268z" ${plate}/>
      ${P("root", 0, "M260 166h40l-8 34q-12 14-24 0z")}${fill ? P("fill", 1, "M246 134q34 12 68 0l-14 32h-40z") : ""}${P("cap", 2, fill ? "M222 106q58-44 116 0l-24 28q-34 12-68 0z" : "M222 106q58-44 116 0l-38 60h-40z")}
      ${L("cap", "M318 92 400 46")}${T("cap", 408, 50, "Cap")}${fill ? L("fill", "M268 152 176 232") + T("fill", 168, 242, "Fill", "end") : ""}${L("root", "M286 196 372 236")}${T("root", 380, 242, "Root")}${gas ? flow("gas", [262, 280]) + T("gas", 424, 284, "Purge gas") : ""}`;
  return { svg: `<svg viewBox="0 0 560 310" role="img" aria-label="Weld joint in section">${svg}</svg>`, keys };
}
function machinePage(s) {
  const x = SY[s], k = pic(x), i = S.indexOf(x), prev = S[(i - 1 + S.length) % S.length], next = S[(i + 1) % S.length];
  const gal = [[file(k) + ".webp", RENDER.has(s) ? "Render" : CAD[s] ? "Photo" : "Machine", k]];
  if (PHOTO[s]) gal.push([PHOTO[s], RENDER.has(s) ? "Photo" : "In production", "x"]);
  if (CAD[s]) gal.push([CAD[s] + ".webp", "3D model", CAD[s]]);
  if (SHEET.has(k)) gal.push([`app-${k}.webp`, "Application sheet", "x"]);
  const used = A.filter(a => a.x.some(([m]) => m === s)), near = S.filter(o => o.f === x.f && o !== x).slice(0, 4), J = x.j && joint(x.j[2]);
  $("page").innerHTML = `<section class="pg"><div class="in"><p class="crumb"><a href="#home">Home</a> / <a href="#systems">Systems</a> / ${esc(x.n)}</p>
    <div class="mach"><div><button class="shot" type="button" id="stage" style="${back(k)}" aria-label="Enlarge image"><img src="${src(k)}" alt="${esc(x.n)}"></button>
      ${gal.length > 1 ? `<div class="gal" id="gal">${gal.map(([f, l, g], j) => `<button type="button" aria-pressed="${!j}" data-j="${j}"><span class="shot" style="${back(g)}"><img src="${/^app-/.test(f) ? "img/" + f : "img/s/" + f}" alt="" loading="lazy"></span>${l}</button>`).join("")}</div>` : ""}</div>
      <div><span class="code">${esc(x.c)}</span><span class="fam">${FAM[x.f]}</span><h1 tabindex="-1">${esc(x.n)}</h1><p class="rng">${esc(x.r)}${x.m ? `<small>${esc(x.m.replace(/ · /g, ", ").replace(/, ([A-Z])(?=[a-z])/g, (m, c) => ", " + c.toLowerCase()))}</small>` : ""}</p><p class="lead">${esc((x.l || x.d).replace(" — ", ": "))}</p>
      ${x.st ? `<dl class="keys">${x.st.map(([b, l]) => `<div><dt>${esc(l)}</dt><dd>${esc(b)}</dd></div>`).join("")}</dl>` : ""}
      <div class="btns"><a class="btn" href="#contact" data-mach="${s}">Request a quote</a>${x.sp ? `<a class="btn line" href="https://nikit.tech/catalogues/Nikit-Data-Centre-Catalogue-2026-27.pdf" target="_blank" rel="noopener">Open the catalogue (PDF)</a>` : `<a class="btn line" href="#contact" data-mach="${s}">Request datasheet</a>`}</div>
      ${used.length ? `<div class="used">Used in<div class="links">${used.map(a => `<a href="#a-${a.s}">${esc(a.n)}</a>`).join("")}</div></div>` : ""}</div></div></div></section>
    ${x.sp ? `<section class="band steel"><div class="in"><h2>Specifications</h2><dl class="spec">${x.sp.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b.replace(/ · /g, ", "))}</dd></div>`).join("")}</dl></div></section>
    <section class="band"><div class="in"><h2>${esc(x.j[0])}</h2><p class="lead" style="margin-top:14px">${esc(x.j[1].replace(/ · /g, ", "))}</p><div class="joint" id="joint">${J.svg}<ul>${x.j[2].map(([b, d]) => `<li data-hit="${J.keys(b).join(" ")}"><b>${esc(b)}</b>${esc(cap(d))}</li>`).join("")}</ul></div>
      <div class="uses">${x.u.map(([b, d]) => `<div><b>${esc(b)}</b>${esc(d)}</div>`).join("")}</div></div></section>`
      : `<section class="band yellow" style="padding-block:clamp(40px,5vw,72px)"><div class="in ask"><div><h2 style="font-size:clamp(28px,3vw,44px)">Full datasheet on request</h2><p>Send your component drawing and target cycle time. We'll confirm the current welding range for the ${esc(x.c)}, share the datasheet and propose a proof weld.</p></div><a class="btn" href="#contact" data-mach="${s}">Request datasheet</a></div></section>`}
    <section class="band" style="${x.sp ? "padding-top:0" : ""}"><div class="in"><h3 style="font-size:28px">Related systems in ${FAM[x.f]}</h3><div class="four" style="margin-top:22px">${near.map(o => `<a href="#m-${o.s}" data-morph>${shot(pic(o))}${esc(o.n)}<small>${esc(o.r)}</small></a>`).join("")}</div>
      <div class="near"><a href="#m-${prev.s}"><small>Previous</small>${esc(prev.n)}</a><a href="#m-${next.s}"><small>Next</small>${esc(next.n)}</a></div></div></section>`;
  const stage = $("stage"), im = stage.querySelector("img");
  stage.addEventListener("click", () => enlarge(im.src, x.n));
  if ($("gal")) $("gal").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; const [f, , g] = gal[+b.dataset.j]; [...$("gal").children].forEach(c => c.setAttribute("aria-pressed", c === b)); im.src = "img/" + f; stage.setAttribute("style", back(g)); });
  if (J) { const j = $("joint"); once.observe(j);
    j.querySelector("ul").addEventListener("pointerover", e => { const li = e.target.closest("li"), ks = li && li.dataset.hit ? li.dataset.hit.split(" ") : []; j.classList.toggle("pickd", ks.length > 0); j.querySelectorAll("[data-k]").forEach(p => p.classList.toggle("hit", ks.includes(p.dataset.k))); });
    j.querySelector("ul").addEventListener("pointerleave", () => j.classList.remove("pickd")); }
}

/* ---------- shared ---------- */
function blocks(el) { el.querySelectorAll("[data-plant]").forEach(plant); el.querySelectorAll("[data-crate]").forEach(crate); el.querySelectorAll("[data-bess]").forEach(bess); }
function enlarge(src, alt) { $("boxImg").src = src; $("boxImg").alt = alt || ""; $("box").showModal(); }
$("box").addEventListener("click", e => { if (e.target === $("box")) $("box").close(); });
document.addEventListener("click", e => { const z = e.target.closest("[data-zoom]"); if (z) enlarge(z.dataset.zoom, z.getAttribute("aria-label").replace("Enlarge ", "")); });

/* ---------- routing ---------- */
let homeY = 0, clicked = false, morph = null;
document.addEventListener("click", e => { const a = e.target.closest('a[href^="#"]'); if (!a) return; clicked = true; closeMenu(); if (!$("home").hidden) homeY = scrollY; const im = a.hasAttribute("data-morph") && (a.querySelector("img") || a.closest(".gauge")?.querySelector(".mc img:last-child")); morph = im || null; if (a.hash === location.hash) route(); });
function draw() {
  const h = decodeURIComponent(location.hash.slice(1)), kind = h.slice(0, 2), key = h.slice(2), jump = y => window.scrollTo({ top: y, behavior: "instant" });
  const page = kind === "a-" && AP[key] ? appPage : kind === "m-" && SY[key] ? machinePage : null;
  if (page) { if (root.classList.contains("arc")) window.nikitWeld.finish(); page(key); $("home").hidden = true; $("page").hidden = false; jump(0); if (clicked) $("page").querySelector("h1").focus({ preventScroll: true }); }
  else {
    const was = $("home").hidden; $("home").hidden = false; $("page").hidden = true; $("page").innerHTML = "";
    const t = h && h !== "home" && $(h);
    if (was && !clicked) jump(homeY); else if (t && $("home").contains(t)) t.scrollIntoView({ behavior: was ? "instant" : undefined }); else if (h === "home" || was) jump(0);
    if (hero.run) hero.run();
  }
  document.querySelectorAll("#nav>a").forEach(a => a.classList.toggle("on", a.hash === "#" + h || (page === appPage && a.hash === "#applications") || (page === machinePage && a.hash === "#systems")));
  document.title = page === machinePage ? `${SY[key].n} | Nikit Engineers` : page ? `${AP[key].title} | Nikit Engineers` : "Nikit Engineers";
  clicked = false; onScroll();
}
function route() {
  const pageChange = /^#[am]-/.test(location.hash) || $("home").hidden;
  if (!pageChange || calm.matches || !document.startViewTransition) return draw();
  if (morph) morph.style.viewTransitionName = "machine";
  const from = morph; morph = null;
  const vt = document.startViewTransition(() => { if (from) from.style.viewTransitionName = ""; draw(); const im = $("stage") && $("stage").querySelector("img"); if (from && im) { im.style.viewTransitionName = "machine"; vtEnd = () => { im.style.viewTransitionName = ""; }; } });
  let vtEnd = null; vt.finished.finally(() => vtEnd && vtEnd()); vt.ready.catch(() => {});
}
addEventListener("hashchange", route);

/* ---------- header ---------- */
const bead = $("seam").firstElementChild;
function onScroll() { const onHome = !$("home").hidden; $("top").classList.toggle("solid", scrollY > 24 || /^#m-/.test(location.hash)); if (onHome) bead.style.transform = `translateX(${-100 + 100 * scrollY / Math.max(1, root.scrollHeight - innerHeight)}%)`; $("seam").hidden = !onHome; }
addEventListener("scroll", onScroll, { passive: true });
function closeMenu() { $("top").classList.remove("open"); $("burger").setAttribute("aria-expanded", "false"); $("divisions").open = false; }
$("burger").addEventListener("click", () => { const o = $("top").classList.toggle("open"); $("burger").setAttribute("aria-expanded", o); });
document.addEventListener("click", e => { if (!e.target.closest("#divisions")) $("divisions").open = false; });
document.addEventListener("keydown", e => { if (e.key === "Escape") closeMenu(); });

blocks(document); catalogue($("allCat"), S); once.observe($("whyGrid")); draw();
}
