/* The 20 ft battery container as a live 3D model: eight welded assemblies that come apart, get built and close up again.
   Crate.init({canvas, calm, onFrame}) -> {home(), open(v), focus(i), beat(n), ...} or null when WebGL is missing.
   Assembly numbers 1-8 follow CRATE in data.js. Units are metres, y is up, the long side faces +z. */
window.Crate = (() => {
  const PI = Math.PI, TAU = PI * 2, HX = 3.03, HZ = 1.22, H = 2.59, LIFT = 1.05, WELD = 2.5;
  /* label anchors: part, point on that part, and where the text sits from there (in metres on screen) */
  const TAGS = [
    { p: "racks", at: [-1.89, .52, .33], to: [-1.25, 2.4], side: "l" }, { p: "base", at: [1.5, .1, HZ], to: [.75, .85], side: "r", b: { at: [-2.2, .18, -HZ + .06], to: [-.9, -1.1], side: "l" } },
    { p: "roof", at: [1.7, H + .05, .1], to: [.8, -.85], side: "r" }, { p: "top", at: [HX, H - .06, .5], to: [1.05, -.5], side: "r" },
    { p: "wallL", at: [.3, 1.14, .04], to: [-.95, -1.4], side: "c" }, { p: "rearB", at: [.5, 1.12, .03], to: [-.75, -.72], side: "c" },
    { p: "frontA", at: [.55, 1.12, .03], to: [.42, -.42], side: "r" }, { p: "floor", at: [2.75, .2, 1.02], to: [1.3, .5], side: "r" }
  ];
  const GROUP = [["racks", "mods"], ["base"], ["roof"], ["top"], ["wallL", "wallR", "back"], ["rearA", "rearB"], ["frontA", "frontB"], ["floor"]];
  let kit = null; /* geometry is built once and shared */

  const build = T => {
    if (kit) return kit;
    const col = new T.Color(), v = new T.Vector3(), M = new T.Matrix4(), NM = new T.Matrix3(), Q = new T.Quaternion(), UP = new T.Vector3(0, 1, 0), ONE = new T.Vector3(1, 1, 1);
    const PAINT = [.05, .42], STEEL = [.55, .38], SATIN = [.15, .5], RAW = [.9, .32], WHITE = 0xf3f5f6, FRAME = 0x59646a, DARK = 0x20262a, PALE = 0xc6cdd1, ORANGE = 0xff5a1f;
    let b; const out = {};
    const start = () => { b = { P: [], N: [], C: [], A: [], D: [], U: [], I: [], j: [] }; };
    /* k: 0 plain, 1 weld bead, 2 battery front, 3 lamp, 4 screen. o: place in the build order. d: where the piece flies in from */
    const push = (g, m, c, { l = SATIN, k = 0, o = 0, d = [0, 0, 0] } = {}) => {
      const s = b.P.length / 3, p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv; NM.getNormalMatrix(m); col.set(c);
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); b.P.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(NM).normalize(); b.N.push(v.x, v.y, v.z); b.C.push(col.r, col.g, col.b); b.A.push(l[0], l[1], k, o); b.D.push(...d); b.U.push(u ? u.getX(i) : 0, u ? u.getY(i) : 0); }
      if (g.index) for (let i = 0; i < g.index.count; i++) b.I.push(g.index.getX(i) + s); else for (let i = 0; i < p.count; i++) b.I.push(i + s);
    };
    const soft = (w, h, d, e) => { /* a box with softened edges */
      const g = new T.BoxGeometry(1, 1, 1, 3, 3, 3), a = g.attributes.position, n = g.attributes.normal, S = [w / 2, h / 2, d / 2], place = (t, f) => Math.abs(t) > .4 ? Math.sign(t) * f : Math.sign(t) * (f - e);
      for (let i = 0; i < a.count; i++) { const q = [a.getX(i), a.getY(i), a.getZ(i)].map((t, j) => place(t, S[j])), c = q.map((t, j) => Math.max(e - S[j], Math.min(S[j] - e, t))); v.set(q[0] - c[0], q[1] - c[1], q[2] - c[2]).normalize(); n.setXYZ(i, v.x, v.y, v.z); a.setXYZ(i, c[0] + v.x * e, c[1] + v.y * e, c[2] + v.z * e); }
      return g; };
    const box = (x, y, z, w, h, d, c, o = {}) => push(Math.min(w, h, d) < .012 ? new T.BoxGeometry(w, h, d) : soft(w, h, d, Math.min(.014, Math.min(w, h, d) * .28)), M.makeTranslation(x, y, z), c, o);
    const rod = (p, q, r, c, o = {}, seg = 14) => { const s = new T.Vector3(...p), e = new T.Vector3(...q), d = e.clone().sub(s), L = d.length(); Q.setFromUnitVectors(UP, d.normalize()); push(new T.CylinderGeometry(r, r, L, seg), M.compose(s.add(e).multiplyScalar(.5), Q, ONE), c, o); };
    const weld = (p, q, o, r = .017) => { rod(p, q, r, 0xaab2b6, { l: RAW, k: 1, o }, 8); b.j.push([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2, o]); };
    /* trapezoid sheet: ribs repeat along u, run along v, stand out along w */
    const sheet = (u0, u1, v0, v1, n, dep, place, c, o = {}) => {
      const st = (u1 - u0) / n, pts = []; for (let i = 0; i < n; i++) { const a = u0 + i * st; pts.push([a, 0], [a + st * .36, 0], [a + st * .5, dep], [a + st * .86, dep]); } pts.push([u1, 0]);
      const g = new T.BufferGeometry(), P = [], N = [], I = [], z = place(0, 0, 0), t = new T.Vector3(), f = new T.Vector3();
      for (let i = 1; i < pts.length; i++) { const [a, wa] = pts[i - 1], [e, we] = pts[i], q = [place(a, v0, wa), place(e, v0, we), place(e, v1, we), place(a, v1, wa)], nn = place(wa - we, 0, e - a).map((x, j) => x - z[j]), s = P.length / 3; f.set(...nn).normalize(); q.forEach(p => { P.push(...p); N.push(f.x, f.y, f.z); });
        t.set(q[1][0] - q[0][0], q[1][1] - q[0][1], q[1][2] - q[0][2]).cross(v.set(q[2][0] - q[0][0], q[2][1] - q[0][1], q[2][2] - q[0][2])); t.dot(f) > 0 ? I.push(s, s + 1, s + 2, s, s + 2, s + 3) : I.push(s, s + 2, s + 1, s, s + 3, s + 2); }
      g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(N, 3)); g.setIndex(I); push(g, M.identity(), c, { l: PAINT, ...o });
    };
    const casting = (x, y, z, c, o = {}) => { box(x, y, z, .2, .17, .19, c, { l: STEEL, ...o }); const sx = Math.sign(x), sz = Math.sign(z); rod([x, y, z + sz * .09], [x, y, z + sz * .0975], .042, 0x0c0f11, o, 20); rod([x + sx * .095, y, z], [x + sx * .1025, y, z], .042, 0x0c0f11, o, 20); };
    const louvre = (x, y, w, h, z) => { box(x, y, z, w + .1, h + .1, .05, PALE, { l: PAINT }); box(x, y, z + .024, w, h, .012, 0x14181a); const n = Math.round(h / .075); for (let i = 0; i < n; i++) box(x, y - h / 2 + (i + .5) * h / n, z + .036, w, .03, .03, 0xdfe4e6, { l: PAINT }); };
    const done = name => { const g = new T.BufferGeometry(), at = (n, a, s) => g.setAttribute(n, new T.Float32BufferAttribute(a, s)); at("position", b.P, 3); at("normal", b.N, 3); at("color", b.C, 3); at("aA", b.A, 4); at("aD", b.D, 3); at("aU", b.U, 2); g.setIndex(b.I); g.computeBoundingBox(); out[name] = { g, j: b.j }; };

    /* ---- 2 base frame and 4 roof frame ---- */
    const frame = (name, y, n, tall, c) => { start(); const o = i => i / (n - 1) * .7 + .15, w = .13;
      for (const s of [-1, 1]) { box(0, y, s * (HZ - w / 2), HX * 2 - .3, tall, w, c, { l: STEEL, o: 0, d: [0, 0, s * 1.5] }); box(s * (HX - w / 2), y, 0, w, tall, HZ * 2 - .3, c, { l: STEEL, o: .08, d: [s * 1.6, 0, 0] }); for (const t of [-1, 1]) casting(s * (HX - .1), y, t * (HZ - .095), 0x49535a, { o: .1, d: [s * .8, 0, t * .8] }); }
      for (let i = 0; i < n; i++) { const x = -2.62 + 5.24 * i / (n - 1); box(x, y - .01, 0, .09, tall * .74, HZ * 2 - w * 2, c, { l: STEEL, o: o(i), d: [0, 1.5, 0] }); for (const s of [-1, 1]) weld([x - .075, y + tall * .37, s * (HZ - w)], [x + .075, y + tall * .37, s * (HZ - w)], (x + HX) / (HX * 2)); }
      for (const s of [-1, 1]) for (const t of [-1, 1]) weld([s * (HX - .21), y + tall / 2, t * (HZ - w)], [s * (HX - .21), y + tall / 2, t * (HZ - .01)], s < 0 ? .02 : .98); };
    frame("base", .09, 9, .17, FRAME); for (const x of [-.95, .95]) for (const s of [-1, 1]) box(x, .075, s * (HZ - .001), .34, .09, .012, 0x15191b, { o: 0, d: [0, 0, s * 1.5] }); done("base");
    frame("top", H - .08, 8, .13, FRAME); done("top");

    /* ---- 8 equipment mounting: floor plate, brackets and supports ---- */
    start(); box(0, .2, 0, 5.74, .03, 2.12, 0x69757b, { l: STEEL, d: [0, -.5, 0] }); for (let i = 0; i < 28; i++) box(-2.78 + i * .206, .219, .02, .05, .012, 1.98, 0x4d585e, { l: STEEL, d: [0, -.5, 0] });
    for (const s of [-1, 1]) box(0, .205, s * 1.075, 5.8, .06, .05, PALE, { l: STEEL, d: [0, 0, s * .9] });
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) for (const z of [-.6, .44]) { const x = -2.55 + i * .66 + s * .25, o = .15 + i * .1; box(x, .235, z, .1, .025, .12, ORANGE, { l: SATIN, o, d: [0, 1.1, 0] }); box(x, .285, z - .045, .1, .1, .022, ORANGE, { l: SATIN, o, d: [0, 1.1, 0] }); weld([x - .05, .245, z + .02], [x + .05, .245, z + .02], (i + (s + 1) / 4) / 8.4, .013); }
    [[1.4, .5], [1.92, .5], [2.58, .62]].forEach(([x, w], i) => { const o = .72 + i * .09; for (const z of [-.52, .36]) { box(x, .26, z, w, .07, .07, ORANGE, { l: SATIN, o, d: [0, 1.1, 0] }); weld([x - w / 2, .232, z + .04], [x + w / 2, .232, z + .04], .76 + i * .11, .013); } for (const s of [-1, 1]) box(x + s * w * .42, .26, -.08, .06, .06, .84, ORANGE, { l: SATIN, o, d: [0, 1.1, 0] }); }); done("floor");

    /* ---- 1 battery racks: uprights and nine rows of shelf rails ---- */
    const RX = i => -2.55 + i * .66, y0 = .25, dy = .232;
    start(); for (let i = 0; i < 6; i++) { const x = RX(i); for (const s of [-1, 1]) for (const z of [-.62, .3]) box(x + s * .29, 1.2, z, .045, 1.94, .045, 0x39434a, { l: STEEL, o: i * .06, d: [0, 1.5, 0] });
      for (let r = 0; r < 9; r++) { const y = y0 + r * dy, o = .35 + r * .05 + i * .02; for (const s of [-1, 1]) box(x + s * .262, y, -.16, .03, .035, .9, 0x808b91, { l: STEEL, o, d: [0, 0, 1.3] }); for (const z of [-.62, .3]) box(x, y, z, .54, .035, .03, 0x808b91, { l: STEEL, o, d: [0, 0, 1.3] }); for (const s of [-1, 1]) weld([x + s * .262, y - .022, .326], [x + s * .262, y + .03, .326], (i + r / 9) / 6, .013); } }
    done("racks");
    start(); for (let i = 0; i < 6; i++) for (let r = 0; r < 8; r++) { const x = RX(i), y = y0 + r * dy + .118, o = (i * .5 + r) / 10.5, d = [0, 0, 1.5]; box(x, y, -.15, .5, .185, .88, 0x1b2024, { l: SATIN, o, d }); push(new T.PlaneGeometry(.4, .15), M.makeTranslation(x, y, .2925), 0x0c0f11, { k: 2 + (i * 8 + r) / 100, o, d }); for (const s of [-1, 1]) box(x + s * .222, y, .3, .036, .15, .03, ORANGE, { l: SATIN, o, d }); }
    done("mods");

    /* ---- posts, and the equipment that is fitted after welding ---- */
    start(); for (const s of [-1, 1]) for (const t of [-1, 1]) box(s * (HX - .075), H / 2 + .01, t * (HZ - .075), .13, 2.24, .13, 0x8b969c, { l: STEEL }); done("cage");
    start(); [1.4, 1.92].forEach((x, i) => { box(x, 1.25, -.1, .5, 1.86, .92, WHITE, { l: PAINT }); box(x, 1.25, .366, .44, 1.74, .012, 0xe6eaec, { l: PAINT }); box(x + .17, 1.2, .385, .025, .22, .03, DARK); box(x - .04, 1.86, .378, .22, .15, .012, 0x1466ff, { k: 4 }); for (let r = 0; r < 6; r++) box(x, .5 + r * .045, .376, .3, .016, .01, 0x3a4348); });
    box(2.58, 1.83, -.1, .62, .74, .8, WHITE, { l: PAINT }); [-.15, .15].forEach(d => { rod([2.58 + d, 1.88, .3], [2.58 + d, 1.88, .312], .125, 0x14181a, {}, 28); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; box(2.58 + d + Math.cos(a) * .06, 1.88 + Math.sin(a) * .06, .318, .05, .05, .01, 0x6d787e); } push(new T.TorusGeometry(.128, .012, 8, 32), M.makeTranslation(2.58 + d, 1.88, .314), PALE, { l: STEEL }); });
    [2.45, 2.71].forEach(x => { rod([x, .3, .16], [x, 1.14, .16], .105, 0xe02a1d, { l: PAINT }, 28); push(new T.SphereGeometry(.105, 24, 10, 0, TAU, 0, PI / 2), M.makeTranslation(x, 1.14, .16), 0xe02a1d, { l: PAINT }); rod([x, 1.22, .16], [x, 1.32, .16], .03, 0xb9c1c5, { l: RAW }); box(x, .74, .262, .11, .2, .012, 0xffffff); }); rod([2.45, 1.31, .16], [2.71, 1.31, .16], .014, 0xb9c1c5, { l: RAW });
    box(-.9, 2.33, .12, 3.95, .02, .26, PALE, { l: STEEL }); for (const s of [-1, 1]) box(-.9, 2.35, .12 + s * .13, 3.95, .06, .015, PALE, { l: STEEL }); [.05, .12, .19].forEach(z => rod([-2.8, 2.365, z], [1.4, 2.365, z], .02, ORANGE, { l: SATIN })); [.05, .12, .19].forEach((z, i) => rod([1.33 + i * .07, 2.365, z], [1.33 + i * .07, 2.17, z], .02, ORANGE, { l: SATIN }));
    for (let i = 0; i < 6; i++) rod([RX(i) + .2, 2.33, .22], [RX(i) + .2, 2.2, .22], .016, ORANGE, { l: SATIN }); [-1.75, .3].forEach(x => { box(x, 2.4, .62, 1.3, .035, .1, PALE); box(x, 2.378, .62, 1.24, .02, .07, 0xffffff, { k: 3 }); });
    rod([2.2, 2.05, -.3], [1.92, 2.3, -.3], .035, 0xb9c1c5, { l: RAW }); done("eq");

    /* ---- 3 roof panel, 5 side walls ---- */
    start(); sheet(-HX + .14, HX - .14, -HZ + .1, HZ - .1, 22, .06, (u, w, d) => [u, H - .005 + d, w], 0xd3dade); for (const s of [-1, 1]) { box(0, H + .012, s * (HZ - .05), HX * 2 - .02, .06, .1, WHITE, { l: PAINT }); box(s * (HX - .07), H + .012, 0, .14, .06, HZ * 2 - .02, WHITE, { l: PAINT }); } done("roof");
    const HW = 1.44, HH = 1.135, rim = () => { for (const s of [-1, 1]) { box(0, s * (HH - .035), 0, HW * 2, .07, .08, WHITE, { l: PAINT }); box(s * (HW - .035), 0, 0, .07, HH * 2, .08, WHITE, { l: PAINT }); } };
    start(); rim(); sheet(-HW + .07, HW - .07, -HH + .06, HH - .06, 13, .035, (u, w, d) => [u, w, d - .015], WHITE); louvre(-.7, .5, .62, .62, .03); louvre(-.7, -.55, .62, .74, .03); done("wallL");
    start(); rim(); sheet(-HW + .07, HW - .07, -HH + .06, HH - .06, 13, .035, (u, w, d) => [u, w, d - .015], WHITE); louvre(1, -.72, .5, .5, .03); done("wallR");
    start(); sheet(-HX + .14, HX - .14, .18, H - .15, 26, .04, (u, w, d) => [u, w, -HZ + .06 - d], WHITE); done("back");

    /* ---- 6 and 7 doors: one leaf and its mirror image ---- */
    [1, -1].forEach(s => { start(); const W = 1.08, F = .07, y = 1.13, o = { l: PAINT };
      for (const t of [-1, 1]) { box(s * W / 2, t * (y - F / 2), 0, W, F, .07, WHITE, { ...o, o: .1, d: [0, t * .9, 0] }); box(s * (W / 2 + t * (W - F) / 2), 0, 0, F, y * 2, .07, WHITE, { ...o, o: .02, d: [s * t * .8, 0, 0] }); }
      sheet(F, W - F, -y + F, y - F, 5, .025, (u, w, d) => [s * u, w, d], 0xe9edef, { o: .3, d: [0, 0, .9] }); louvreAt(s * .54, -.72, .5, .46);
      for (const x of [.34, .8]) { rod([s * x, -y, .075], [s * x, y, .075], .018, 0x7d888e, { l: STEEL, o: .62, d: [0, 0, .8] }); for (const yy of [-.95, -.2, .35, .95]) { box(s * x, yy, .06, .1, .05, .05, 0x59646a, { l: STEEL, o: .7, d: [0, 0, .8] }); weld([s * x - .06, yy - .032, .045], [s * x + .06, yy - .032, .045], .35 + (yy + .95) / 1.9 * .3 + (x > .5 ? .3 : 0), .012); } box(s * (x + .09), -.12, .085, .2, .035, .025, DARK, { l: STEEL, o: .8, d: [0, 0, .8] }); }
      for (const yy of [-.9, -.3, .3, .9]) { rod([0, yy - .06, .035], [0, yy + .06, .035], .028, 0x59646a, { l: STEEL, o: .55, d: [-s * .5, 0, 0] }); box(s * .07, yy, .038, .13, .07, .014, 0x59646a, { l: STEEL, o: .55, d: [-s * .5, 0, 0] }); weld([s * .135, yy - .035, .046], [s * .135, yy + .035, .046], (yy + .9) / 1.8 * .3, .012); }
      done(s > 0 ? "leaf" : "leafM"); });
    function louvreAt(x, y, w, h) { const n = 7, o = { o: .45, d: [0, 0, .8] }; box(x, y, .03, w + .06, h + .06, .03, PALE, { l: PAINT, ...o }); box(x, y, .043, w, h, .012, 0x14181a, o); for (let i = 0; i < n; i++) box(x, y - h / 2 + (i + .5) * h / n, .054, w, .03, .025, 0xdfe4e6, { l: PAINT, ...o }); }

    /* ---- the gantry welder that runs over both frames ---- */
    start(); const G0 = -1.75, G1 = 4.75; [G0, G1].forEach(z => { box(0, .06, z, .7, .1, .22, DARK); box(0, .82, z, .24, 1.44, .2, 0x3a444a, { l: PAINT }); for (const x of [-.22, .22]) rod([x, .05, z - .09], [x, .05, z + .09], .06, 0x9aa4a9, { l: RAW }); });
    box(0, 1.6, (G0 + G1) / 2, .3, .26, G1 - G0 + .3, 0x3a444a, { l: PAINT }); box(.156, 1.6, (G0 + G1) / 2, .012, .05, G1 - G0, 0xffd21f); box(-.156, 1.6, (G0 + G1) / 2, .012, .05, G1 - G0, 0xffd21f);
    [-1.09, 1.09, 1.86, 4.04].forEach(z => { box(0, 1.5, z, .4, .5, .26, WHITE, { l: PAINT }); box(0, 1.16, z, .16, .3, .16, 0xffd21f, { l: PAINT }); rod([0, 1.02, z], [0, .42, z], .035, 0x9aa4a9, { l: RAW }); rod([0, .42, z], [0, .3, z], .02, 0xc77b3a, { l: RAW }); }); done("gantry");
    return kit = out;
  };

  const init = ({ canvas, calm, onFrame }) => {
    const T = window.THREE; if (!T) return null;
    let gl; try { gl = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" }); } catch (e) { return null; }
    if (!gl.capabilities.isWebGL2) { gl.dispose(); return null; }
    gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = .98; gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap;
    const K = build(T), scene = new T.Scene(), cam = new T.PerspectiveCamera(20, 1, 3, 260), trash = [];

    { const s = new T.Scene(); s.background = new T.Color(0x9aa3a8); const l = (w, h, x, y, z, k) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(k, k, k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
      l(18, 9, 0, 11, 3, 3.4); l(6, 12, -11, 3, 5, 1.7); l(16, 3, 2, 4, 12, 2); l(7, 9, 11, 2, -3, .8); l(24, 24, 0, -9, 0, .35);
      const pm = new T.PMREMGenerator(gl); scene.environment = pm.fromScene(s, .03).texture; pm.dispose(); }
    const sun = new T.DirectionalLight(0xffffff, 2.1); sun.position.set(-7, 15, 10); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .02; sun.shadow.radius = 4; Object.assign(sun.shadow.camera, { left: -9.5, right: 9.5, top: 8, bottom: -8, near: 2, far: 40 }); scene.add(sun, sun.target);
    const floor = new T.Mesh(new T.PlaneGeometry(60, 60), new T.ShadowMaterial({ opacity: .2, color: 0x1d2a32 })); floor.rotation.x = -PI / 2; floor.position.y = -.005; floor.receiveShadow = true; scene.add(floor); trash.push(floor.material, floor.geometry);

    /* ---- one patched material per part, all on the same program ---- */
    const time = { value: 0 }, power = { value: 1 };
    const head = "\nattribute vec4 aA;attribute vec3 aD;attribute vec2 aU;uniform float uB;varying vec4 vA;varying vec2 vU;varying vec3 vL;varying float vG;\n", body = "\nvA=aA;vU=aU;vL=transformed;float gp=clamp((uB*1.4-aA.w)/.4,0.,1.);if(floor(aA.z+.001)==1.)gp=1.;vG=gp;transformed+=aD*pow(1.-gp,3.);\n";
    const fhead = "\nuniform float uShow,uW,uFade,uT,uPow;uniform vec2 uX;varying vec4 vA;varying vec2 vU;varying vec3 vL;varying float vG;\n", cut = "\nfloat kd=floor(vA.z+.001);float edge=mix(uX.x-.05,uX.y+.05,uShow);if(vG<=0.||vL.x>edge)discard;float wt=uW-vA.w*" + WELD.toFixed(1) + ";if(kd==1.&&wt<0.)discard;\n";
    const patch = (m, u) => { m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>" + head).replace("#include <begin_vertex>", "#include <begin_vertex>" + body);
      s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>" + fhead).replace("#include <clipping_planes_fragment>", "#include <clipping_planes_fragment>" + cut)
        .replace("#include <roughnessmap_fragment>", "float roughnessFactor=vA.y;").replace("#include <metalnessmap_fragment>", "float metalnessFactor=vA.x;")
        .replace("#include <emissivemap_fragment>", `
          if(kd==1.)totalEmissiveRadiance+=vec3(5.,4.6,4.)*exp(-wt*6.)+vec3(3.4,.8,.1)*exp(-wt*1.1);
          else if(kd==2.){ float id=fract(vA.z)*100.,row=mod(id+.5,8.);             /* charge level rises through the modules */
            vec2 q=vec2(vU.x*8.,vU.y*3.);float bar=step(1.,q.y)*step(q.y,2.)*step(.12,fract(q.x))*step(fract(q.x),.88)*step(.25,fract(q.y))*step(fract(q.y),.75);
            float level=.35+.65*fract(uT*.12+floor(id/8.)*.07),on=step(vU.x,level);
            totalEmissiveRadiance+=bar*mix(vec3(.02,.05,.04),vec3(.1,1.5,.62),on)*uPow; }
          else if(kd==3.)totalEmissiveRadiance+=vec3(2.6,2.5,2.3)*uPow;
          else if(kd==4.)totalEmissiveRadiance+=vec3(.05,.3,1.1)*uPow;
          if(uShow<.995)totalEmissiveRadiance+=vec3(4.,1.3,.15)*exp(-max(edge-vL.x,0.)*26.);`)
        .replace("#include <dithering_fragment>", "#include <dithering_fragment>\ngl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.91,.925,.935),uFade*.86);"); }; m.customProgramCacheKey = () => "crate" + m.type; trash.push(m); return m; };

    const parts = {}, sparkVS = "uniform float uW,uPx,uShow;attribute vec4 a;attribute vec3 b;varying vec4 vC;void main(){float t=uW-a.x*" + WELD.toFixed(1) + "-a.y*.22;float life=a.z;float on=step(0.,t)*step(t,life)*step(.5,uShow);vec3 p=position+b*t+vec3(0.,-3.2,0.)*t*t*a.w;float f=1.-t/life;vC=a.w>.5?vec4(mix(vec3(1.,.36,.02),vec3(1.,.72,.2),f),f):vec4(1.,.66,.22,f*f*.75);vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=on*uPx*(a.w>.5?3.+3.4*f:46.)*(26./-m.z);}";
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, PX = { value: 1 };
    const add = (name, src, k, path) => { const { g, j } = K[src], bb = g.boundingBox, u = { uB: { value: 1 }, uShow: { value: 1 }, uW: { value: 99 }, uFade: { value: 0 }, uX: { value: new T.Vector2(bb.min.x, bb.max.x) }, uT: time, uPow: power };
      const m = new T.Mesh(g, patch(new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, envMapIntensity: .74 }), u)); m.customDepthMaterial = patch(new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide }), u); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m);
      if (j.length) { const N = 13, pg = new T.BufferGeometry(), p = [], a = [], b = []; j.forEach(q => { for (let i = 0; i < N; i++) { p.push(q[0], q[1], q[2]); const hal = i === 0, f = rnd() * TAU, s = .5 + rnd() * 1.5; a.push(q[3], hal ? 0 : rnd(), hal ? .34 : .25 + rnd() * .4, hal ? 0 : 1); b.push(...(hal ? [0, 0, 0] : [Math.cos(f) * s, .7 + rnd() * 2, Math.sin(f) * s])); } }); pg.setAttribute("position", new T.Float32BufferAttribute(p, 3)); pg.setAttribute("a", new T.Float32BufferAttribute(a, 4)); pg.setAttribute("b", new T.Float32BufferAttribute(b, 3));
        const sm = new T.ShaderMaterial({ uniforms: { uW: u.uW, uShow: u.uShow, uPx: PX }, vertexShader: sparkVS, fragmentShader: "varying vec4 vC;void main(){float d=length(gl_PointCoord-.5)*2.;float a=vC.a*pow(max(0.,1.-d*d),1.5);gl_FragColor=vec4(vC.rgb,a);}", transparent: true, depthWrite: false }), pts = new T.Points(pg, sm); pts.frustumCulled = false; m.add(pts); trash.push(sm, pg); }
      return parts[name] = { m, u, k, path, d: { x: 0, y: 0, z: 0 }, s: { b: 1, show: 1, fade: 0, w: 99 }, bb }; };
    /* ---- how each part travels: e = 0 closed, 1 taken apart ---- */
    const sm = t => (t = Math.max(0, Math.min(1, t))) * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t, G = { E: 0, rear: 0, front: 0, gx: -4.2 };
    const wall = (x0, x1) => e => { const t = sm((e - .18) / .82); return [mix(x0, x1, sm((e - .1) / .9)), mix(H / 2 + .01, H / 2 + .95, e), mix(HZ - .04, -.1, t) + Math.sin(PI * sm(e * 1.15)) * 1.5, -PI / 2 * t]; };
    const leaf = (x0, x1, z, base, dir) => e => [mix(x0, x1, sm(e)), H / 2 + .01 + e * .95, z, base + dir * (x0 < 0 ? G.rear : G.front + e * 1.05)];
    add("base", "base", 1, () => [0, 0, 0, 0]); add("floor", "floor", .9, e => [0, e * .52, 0, 0]);
    ["racks", "mods", "cage", "eq", "back"].forEach(n => add(n, n, .75, e => [0, e * LIFT, 0, 0])); add("top", "top", .28, e => [0, e * (LIFT + .72), 0, 0]); add("roof", "roof", 0, e => [0, e * (LIFT + 1.5), 0, 0]);
    add("wallL", "wallL", .4, wall(-1.445, -4.7)); add("wallR", "wallR", .4, wall(1.445, 5.2));
    add("rearB", "leaf", .5, leaf(-HX + .06, -6.35, -1.09, -PI / 2, -1)); add("rearA", "leafM", .5, leaf(-HX + .06, -6.35, 1.09, -PI / 2, 1)); add("frontA", "leaf", .5, leaf(HX - .06, 6.65, 1.09, PI / 2, -1)); add("frontB", "leafM", .5, leaf(HX - .06, 6.65, -1.09, PI / 2, 1));
    add("gantry", "gantry", 0, () => [G.gx, 0, 0, 0]).s.show = 0;

    /* printed graphics */
    const decal = (part, w, h, x, y, z, draw) => { const c = document.createElement("canvas"); c.width = 1024; c.height = Math.round(1024 * h / w); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; const u = parts[part].u, m = new T.MeshStandardMaterial({ map: t, transparent: true, roughness: .5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), q = new T.Mesh(new T.PlaneGeometry(w, h), m); q.position.set(x, y, z); parts[part].m.add(q); parts[part].decal = m;
      const go = () => { const g = c.getContext("2d"); g.clearRect(0, 0, c.width, c.height); draw(g, c.width, c.height); t.needsUpdate = true; if (!live) draw_(); }; go(); document.fonts && document.fonts.ready.then(() => alive && go()); trash.push(t, m, q.geometry); };
    const bolt = (g, x, y, s, c) => { g.fillStyle = c; g.beginPath(); [[.62, 0], [.08, .56], [.45, .56], [.3, 1], [.92, .38], [.54, .38]].forEach(([a, b], i) => g[i ? "lineTo" : "moveTo"](x + a * s * .72, y + b * s)); g.closePath(); g.fill(); };

    /* ---- camera ---- */
    const now = { at: new T.Vector3(0, 2, 0), d: 30, az: -.58, el: .3 }, goal = { at: new T.Vector3(), d: 30, az: 0, el: 0 }; let from = null, k = 1, dur = 1.6, W = 1, Hh = 1, turn = { az: 0, el: 0, v: 0 }, swing = 0, alive = true, live = false, raf = 0, last = 0, slow = 16, ratio = Math.min(devicePixelRatio || 1, 2), view = null, drag = null, tags = 0;
    const eye = new T.Vector3(), q = new T.Vector3(), r1 = new T.Vector3(), u1 = new T.Vector3(), mx = new T.Matrix4();
    const aim = (s, free) => { const az = s.az + (free ? turn.az + swing : 0), el = Math.max(.05, Math.min(1.2, s.el + (free ? turn.el : 0))); eye.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(s.d).add(s.at); cam.position.copy(eye); cam.lookAt(s.at); cam.updateMatrixWorld(); };
    const stag = (E, k) => sm(E * 1.45 - .45 * k), poseOf = (p, E, d) => { const [x, y, z, r] = p.path(stag(E, p.k)); return [x + d.x, y + d.y, z + d.z, r]; };
    /* frame whatever a view shows, at any screen shape */
    const frame = V => { const c = [], gs = { ...G }; Object.assign(G, V.G || {}); V.show.forEach(n => { const p = parts[n], [x, y, z, r] = poseOf(p, V.E, (V.d && V.d[n]) || { x: 0, y: 0, z: 0 }); mx.makeRotationY(r).setPosition(x, y, z); for (let i = 0; i < 8; i++) c.push(new T.Vector3(i & 1 ? p.bb.max.x : p.bb.min.x, i & 2 ? p.bb.max.y : p.bb.min.y, i & 4 ? p.bb.max.z : p.bb.min.z).applyMatrix4(mx)); }); Object.assign(G, gs);
      const tall = W / Hh < 1.25, s = { at: new T.Vector3(0, 1.5, 0), d: 30, az: tall && V.azT != null ? V.azT : V.az, el: tall && V.elT != null ? V.elT : V.el }, tan = Math.tan(cam.fov * PI / 360), [px, py, sy = 0] = tall ? V.padT || [.93, .84, 0] : V.pad || [.86, .84, 0];
      for (let n = 0; n < 12; n++) { aim(s); let x0 = 9, x1 = -9, y0 = 9, y1 = -9; c.forEach(p => { q.copy(p).project(cam); x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); }); r1.setFromMatrixColumn(cam.matrixWorld, 0); u1.setFromMatrixColumn(cam.matrixWorld, 1); s.at.addScaledVector(r1, (x0 + x1) / 2 * s.d * tan * cam.aspect).addScaledVector(u1, ((y0 + y1) / 2 - sy) * s.d * tan); s.d *= Math.max((x1 - x0) / 2 / px, (y1 - y0) / 2 / py); s.d = Math.max(V.near || 6, s.d); }
      return s; };
    const fly = (V, time_) => { view = V; const s = frame(V); goal.at.copy(s.at); goal.d = s.d; goal.az = s.az; goal.el = s.el; if (!time_) { now.at.copy(s.at); now.d = s.d; now.az = s.az; now.el = s.el; turn.az = turn.el = turn.v = 0; k = 1; } else { from = { at: now.at.clone(), d: now.d, az: now.az + turn.az, el: now.el + turn.el }; turn.az = turn.el = turn.v = 0; k = 0; dur = time_; } };

    /* ---- moves: small tweens with a delay; a new view clears the old ones ---- */
    let tw = []; const io = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, lin = t => t;
    const to = (o, key, v, time_, wait = 0, ease = io, start) => tw.push({ o, key, v, d: time_, t: -wait, ease, a: start }), at = (wait, fn) => tw.push({ t: -wait, d: 0, fn });
    const run = dt => { const list = tw; tw = []; const keep = list.filter(x => { x.t += dt; if (x.t < 0) return true; if (x.fn) { x.fn(); return false; } if (x.a0 === undefined) x.a0 = x.a === undefined ? x.o[x.key] : x.a; const p = x.d ? Math.min(1, x.t / x.d) : 1; x.o[x.key] = x.a0 + (x.v - x.a0) * x.ease(p); return p < 1; }); tw = keep.concat(tw); };
    const ALL = Object.keys(parts).filter(n => n !== "gantry"), rest = () => ALL.forEach(n => { const p = parts[n]; p.s.w = 99; });
    const FULL = { show: ALL, E: 1, az: -.58, el: .32, azT: -.86, elT: .42, pad: [.8, .8, .01], padT: [.9, .86, 0] }, SHUT = { show: ALL, E: 0, az: -.5, el: .24, azT: -.72, elT: .3, pad: [.62, .66, 0], padT: [.86, .7, 0] };
    const still = () => { tw = []; ALL.forEach(n => Object.assign(parts[n].s, { b: 1, show: 1, fade: 0, w: 99 })); ALL.forEach(n => Object.assign(parts[n].d, { x: 0, y: 0, z: 0 })); parts.gantry.s.show = 0; G.rear = G.front = 0; };
    const calmNow = () => calm.matches;
    const settle = (t = .8) => { ALL.forEach(n => { const p = parts[n]; to(p.s, "show", 1, t); to(p.s, "fade", 0, t); if (p.s.b < 1) to(p.s, "b", 1, t); ["x", "y", "z"].forEach(c => to(p.d, c, 0, t)); }); to(parts.gantry.s, "show", 0, .4); to(G, "rear", 0, t); to(G, "front", 0, t); };

    const api = {
      /* everything taken apart, names on */
      home(first) { if (calmNow()) { still(); G.E = 1; tags = 1; fly(FULL, 0); return draw_(); } tw = []; tags = 0; if (first) { still(); G.E = 0; fly(SHUT, 0); at(.7, () => { fly(FULL, 2.8); }); to(G, "E", 1, 3, .7); at(3.1, () => { tags = 1; }); } else { rest(); settle(1); to(G, "E", 1, G.E < .5 ? 2.8 : 1, .1); fly(FULL, G.E < .5 ? 2.6 : 1.6); at(G.E < .5 ? 2.4 : 1, () => { tags = 1; }); } },
      /* the slider: 0 closed, 1 apart */
      open(v) { if (view !== FULL && view !== SHUT || parts.gantry.s.show > 0 || tw.length) { still(); fly(FULL, calmNow() ? 0 : .9); } G.E = v; tags = v > .82 ? 1 : 0; if (!live) draw_(); },
      get opened() { return G.E; },
      focus(i) { const mine = GROUP[i - 1], V = { show: mine, E: 1, az: [-.3, -.62, -.62, -.62, -.95, -1.05, .92, -.55][i - 1], el: [.2, .5, .55, .5, .2, .16, .18, .5][i - 1], pad: [.7, .62, 0], padT: [.84, .7, 0], near: 11 }; if (calmNow()) { still(); G.E = 1; } else { tw = []; rest(); settle(.7); to(G, "E", 1, .9); } tags = i + 10;
        if (calmNow()) { ALL.forEach(n => { parts[n].s.fade = mine.includes(n) ? 0 : 1; }); fly(V, 0); return draw_(); } tw = tw.filter(x => x.key !== "fade"); ALL.forEach(n => to(parts[n].s, "fade", mine.includes(n) ? 0 : 1, .6)); fly(V, 1.6); mine.forEach(n => { const p = parts[n]; if (p.m.children.some(c => c.isPoints)) at(1.3, () => { p.s.w = 0; }); }); },
      /* the build: 1 racks, 2 frames, 3 doors and child parts, 4 closing up */
      beat(n) { tw = []; tags = 0; const only = list => ALL.concat("gantry").forEach(m => { if (!list.includes(m)) to(parts[m].s, "show", 0, .55); to(parts[m].s, "fade", 0, .3); }), fresh = (name, d, t, spd = 1.7) => { const p = parts[name]; to(p.s, "show", 0, .4); at(.6, () => { p.s.b = 0; p.s.show = 1; p.s.w = -99; Object.assign(p.d, { x: 0, y: 0, z: 0 }, d); }); to(p.s, "b", 1, spd, t, lin, 0); }, arc = (name, t) => at(t, () => { parts[name].s.w = 0; });
        to(G, "E", 1, .5); to(G, "rear", 0, .4); to(G, "front", 0, .4);
        if (n === 1) { const d = { y: -LIFT - .22 }; only(["racks", "mods"]); fresh("racks", d, .7); fresh("mods", d, 5, 1.5); arc("racks", 2.35); fly({ show: ["racks"], E: 1, d: { racks: { x: 0, y: d.y, z: 0 } }, az: -.5, el: .26, azT: -.6, elT: .3, pad: [.62, .7, 0], padT: [.86, .7, 0] }, 1.6); at(2, () => { tags = 101; }); }
        if (n === 2) { const d = { y: -(LIFT + .72) - H + .17, z: 2.95 }; only(["base", "top"]); fresh("base", {}, .7); fresh("top", d, .85); G.gx = -4; to(parts.gantry.s, "show", 1, .7, 1.2); const x0 = -HX, x1 = HX; to(G, "gx", x0, .8, 2); ["base", "top"].forEach(p => arc(p, 2.8)); to(G, "gx", x1, WELD, 2.8, lin); to(G, "gx", 3.9, .8, 2.8 + WELD); fly({ show: ["base", "top", "gantry"], E: 1, d: { top: { x: 0, y: d.y, z: d.z } }, G: { gx: 0 }, az: -.62, el: .5, azT: -.8, elT: .55, pad: [.6, .68, 0], padT: [.8, .7, 0] }, 1.6); at(2, () => { tags = 102; }); }
        if (n === 3) { const L = { x: 1.95, y: -.95, z: 0 }, R = { x: -1.7, y: -.95, z: 0 }, F = { x: 0, y: -.3, z: 0 }; only(["rearA", "rearB", "frontA", "frontB", "floor"]); ["rearA", "rearB"].forEach(p => fresh(p, L, .7)); ["frontA", "frontB"].forEach(p => fresh(p, R, .9)); fresh("floor", F, .8); ["rearA", "rearB", "frontA", "frontB"].forEach(p => arc(p, 2.5)); arc("floor", 2.9); fly({ show: ["rearA", "rearB", "frontA", "frontB", "floor"], E: 1, d: { rearA: L, rearB: L, frontA: R, frontB: R, floor: F }, az: -.74, el: .3, azT: -.95, elT: .36, pad: [.72, .76, 0], padT: [.9, .76, 0] }, 1.6); at(2, () => { tags = 103; }); }
        if (n === 4) { rest(); ALL.forEach(m => { const p = parts[m]; to(p.s, "b", 1, .3); to(p.s, "show", 1, 1.5, ["back", "cage", "eq"].includes(m) ? .1 : ["wallL", "wallR", "roof"].includes(m) ? .7 : .2); ["x", "y", "z"].forEach(c => to(p.d, c, 0, 1.3)); }); to(parts.gantry.s, "show", 0, .4); to(G, "rear", 1.9, .9, 1.9); to(G, "front", .85, .9, 1.9); to(G, "E", 0, 3.2, 2.2); to(G, "front", 1.9, 1, 3.4); to(G, "rear", 0, 1.2, 5.3); to(G, "front", 0, 1.2, 5.5); fly(FULL, 1.4); at(2.4, () => fly(SHUT, 3)); } },
      size, play, step, draw: () => draw_(), free, get tags() { return tags; }
    };

    /* ---- drawing ---- */
    const place = () => { for (const n in parts) { const p = parts[n], [x, y, z, r] = poseOf(p, G.E, p.d); p.m.position.set(x, y, z); p.m.rotation.y = r; p.m.visible = p.s.show > .002 && p.s.b > .001; p.u.uB.value = p.s.b; p.u.uShow.value = p.s.show; p.u.uFade.value = p.s.fade; p.u.uW.value = p.s.w; p.m.castShadow = p.s.fade < .5; if (p.decal) p.decal.opacity = Math.max(0, Math.min(1, p.s.show * 3 - 2)) * (1 - p.s.fade * .9) * (p.s.b > .98 ? 1 : 0); p.m.updateMatrixWorld(); } };
    const spot = a => { q.copy(a).project(cam); return [(q.x * .5 + .5) * W, (-q.y * .5 + .5) * Hh]; };
    function draw_() { if (!alive) return; aim(now, true); place(); gl.render(scene, cam); if (onFrame) { const u = Hh / (2 * now.d * Math.tan(cam.fov * PI / 360)); onFrame({ W, H: Hh, u, tags, open: G.E, pins: TAGS.map(t => { q.set(...(tags > 100 && t.b || t).at); return spot(parts[t.p].m.localToWorld(q)); }) }); } }
    function size() { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; W = w; Hh = h; gl.setPixelRatio(ratio); gl.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); PX.value = ratio * h / 560; if (view) { const s = frame(view); goal.at.copy(s.at); goal.d = s.d; goal.az = s.az; goal.el = s.el; if (k >= 1) { now.at.copy(s.at); now.d = s.d; now.az = s.az; now.el = s.el; } } if (!live) draw_(); }
    const advance = dt => { time.value += dt; run(dt); for (const n in parts) if (parts[n].s.w > -50 && parts[n].s.w < 50) parts[n].s.w += dt;
      if (k < 1) { k = Math.min(1, k + dt / dur); const e = k * k * k * (k * (6 * k - 15) + 10); now.at.lerpVectors(from.at, goal.at, e); now.d = (from.d + (goal.d - from.d) * e) * (1 + Math.sin(k * PI) * .05); now.az = from.az + (goal.az - from.az) * e; now.el = from.el + (goal.el - from.el) * e; }
      if (!drag) { turn.az += turn.v * dt; turn.v *= Math.exp(-dt * 3); } swing = Math.sin(time.value * .3) * .055; };
    const tick = ms => { raf = 0; if (!canvas.isConnected) return free(); if (!live) return; const dt = Math.min(.1, (ms - last) / 1000 || .016);
      if (last && ms - last < 400) { slow = slow * .95 + (ms - last) * .05; if (slow > 34 && ratio > .8) { ratio = Math.max(.8, ratio * .8); slow = 16; gl.setPixelRatio(ratio); gl.setSize(W, Hh, false); PX.value = ratio * Hh / 560; } } last = ms; advance(dt); draw_(); raf = requestAnimationFrame(tick); };
    function play(on) { if (!alive || on === live) return; live = on; last = 0; if (on) raf = requestAnimationFrame(tick); else cancelAnimationFrame(raf); }
    function step(s) { for (let i = 0; i < s * 30; i++) advance(1 / 30); draw_(); }
    canvas.addEventListener("pointerdown", e => { if (e.button) return; drag = { x: e.clientX, y: e.clientY, t: e.timeStamp }; canvas.setPointerCapture(e.pointerId); canvas.classList.add("held"); });
    canvas.addEventListener("pointermove", e => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y, dt = Math.max(8, e.timeStamp - drag.t) / 1000, a = Math.max(-1.2, Math.min(1.5, turn.az - dx * .006)); turn.v = (a - turn.az) / dt * .5; turn.az = a; if (e.pointerType === "mouse") turn.el = Math.max(-.25, Math.min(.7, turn.el + dy * .004)); drag = { x: e.clientX, y: e.clientY, t: e.timeStamp }; if (!live) draw_(); });
    ["pointerup", "pointercancel"].forEach(t => canvas.addEventListener(t, () => { drag = null; canvas.classList.remove("held"); }));
    function free() { if (!alive) return; alive = live = false; cancelAnimationFrame(raf); trash.forEach(t => t.dispose()); scene.environment.dispose(); gl.dispose(); gl.forceContextLoss(); }
    const face = getComputedStyle(document.documentElement).getPropertyValue("--wide") || "sans-serif";
    decal("wallR", 2, 1.5, -.12, .1, .032, (g, w, h) => { g.fillStyle = "#101315"; g.textBaseline = "alphabetic"; g.font = `760 ${h * .29}px ${face}`; g.fillText("BESS", w * .03, h * .5); g.font = `640 ${h * .083}px ${face}`; g.fillText("Battery Energy", w * .035, h * .63); g.fillText("Storage System", w * .035, h * .735); bolt(g, w * .62, h * .03, h * .94, "#ffb300"); });
    decal("rearB", .34, .34, .56, .62, .036, (g, w) => { g.fillStyle = "#101315"; g.beginPath(); g.moveTo(w / 2, w * .04); g.lineTo(w * .98, w * .92); g.lineTo(w * .02, w * .92); g.closePath(); g.fill(); g.fillStyle = "#ffc400"; g.beginPath(); g.moveTo(w / 2, w * .17); g.lineTo(w * .87, w * .85); g.lineTo(w * .13, w * .85); g.closePath(); g.fill(); bolt(g, w * .36, w * .36, w * .44, "#101315"); });
    place();
    return api;
  };
  return { init, TAGS };
})();
